// Administrator's user panel (/admin/users). Loads accounts from GET /api/users with fetch()
// and deletes them with DELETE /api/users/{id}. A row leaves the DOM only after the server
// answers 204, so the database stays the source of truth.
(() => {
    'use strict';

    const panel = document.querySelector('[data-users-panel]');

    if (!panel) {
        return;
    }

    const t = window.AniVibeI18n?.t ?? ((key) => key);
    const locale = window.AniVibeI18n?.locale ?? document.documentElement.lang ?? 'pl';
    const endpoint = panel.dataset.endpoint;
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content ?? '';
    const list = panel.querySelector('[data-users-list]');
    const status = panel.querySelector('[data-users-status]');
    const refreshButton = panel.querySelector('[data-users-refresh]');
    const pagination = panel.querySelector('[data-users-pagination]');
    const previousButton = pagination.querySelector('[data-users-page="previous"]');
    const nextButton = pagination.querySelector('[data-users-page="next"]');
    const pageLabel = pagination.querySelector('[data-users-page-label]');
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    const svgNamespace = 'http://www.w3.org/2000/svg';

    let currentPage = 1;
    let totalPages = 1;
    let loadController = null;

    // A message for the user: the API's own text, or a translated description of the failure.
    class ApiError extends Error {}

    const setStatus = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle('admin-notice-error', isError);
    };

    const errorMessage = (error) => (error instanceof ApiError ? error.message : t('js.users.unexpected'));

    const readError = async (response) => {
        try {
            const payload = await response.json();

            if (typeof payload.error === 'string' && payload.error !== '') {
                return payload.error;
            }
        } catch {
            // The body is not JSON, e.g. an HTML error page from the proxy.
        }

        return t('js.users.http_error', { status: response.status });
    };

    // fetch() rejects only when the request never got an answer (network error). An HTTP error
    // such as 403, 404 or 500 still resolves, so response.ok has to be checked separately.
    const request = async (url, options = {}) => {
        let response;

        try {
            response = await fetch(url, {
                ...options,
                credentials: 'same-origin',
                headers: { Accept: 'application/json', ...options.headers },
            });
        } catch (error) {
            if (error.name === 'AbortError') {
                throw error;
            }

            throw new ApiError(t('js.users.network_error'));
        }

        if (!response.ok) {
            throw new ApiError(await readError(response));
        }

        return response;
    };

    const createTrashIcon = () => {
        const svg = document.createElementNS(svgNamespace, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');

        for (const shape of ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5']) {
            const path = document.createElementNS(svgNamespace, 'path');
            path.setAttribute('d', shape);
            svg.append(path);
        }

        return svg;
    };

    const createDeleteButton = (user) => {
        const label = t('js.users.delete', { name: user.name });
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'user-action user-action--delete';
        button.dataset.action = 'delete';
        button.setAttribute('aria-label', label);
        button.title = label;
        button.append(createTrashIcon());

        return button;
    };

    const formatDate = (value) => {
        const date = new Date(value);

        return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
    };

    // textContent everywhere: a name such as <img onerror=…> stays plain text.
    const createUserRow = (user) => {
        const item = document.createElement('li');
        item.dataset.userId = String(user.id);
        item.dataset.userName = user.name;

        const card = document.createElement('article');
        card.className = 'admin-card user-row';

        const identity = document.createElement('div');
        identity.className = 'user-row__identity';

        const heading = document.createElement('h2');
        const profileLink = document.createElement('a');
        profileLink.href = `/users/${encodeURIComponent(user.id)}`;
        profileLink.textContent = user.name;
        const userId = document.createElement('span');
        userId.className = 'admin-muted';
        userId.textContent = `#${user.id}`;
        heading.append(profileLink, ' ', userId);

        const email = document.createElement('p');
        email.className = 'admin-user-email';
        email.textContent = user.email;

        const role = document.createElement('span');
        role.className = 'admin-badge';
        role.textContent = t(`js.users.role.${user.role}`);

        identity.append(heading, email, role);

        if (user.bannedUntil) {
            const ban = document.createElement('p');
            ban.className = 'admin-muted';
            ban.textContent = t('js.users.banned_until', { date: formatDate(user.bannedUntil) });
            identity.append(ban);
        }

        card.append(identity);

        // The server decides again on DELETE; the button only follows its hint.
        if (user.canDelete) {
            const actions = document.createElement('div');
            actions.className = 'user-row__actions';
            actions.append(createDeleteButton(user));
            card.append(actions);
        }

        item.append(card);

        return item;
    };

    const renderUsers = (users, page) => {
        currentPage = page.page;
        totalPages = page.totalPages;
        list.replaceChildren(...users.map(createUserRow));
        pagination.hidden = totalPages <= 1;
        pageLabel.textContent = t('js.users.page', { page: currentPage, total: totalPages });
        setStatus(users.length === 0 ? t('js.users.empty') : t('js.users.count', { count: page.total }));
    };

    const setBusy = (busy) => {
        list.setAttribute('aria-busy', String(busy));
        refreshButton.disabled = busy;
        previousButton.disabled = busy || currentPage <= 1;
        nextButton.disabled = busy || currentPage >= totalPages;
    };

    const loadUsers = async (page) => {
        // A newer load (another click on refresh or paging) replaces an unfinished one.
        loadController?.abort();
        const controller = new AbortController();
        loadController = controller;

        setBusy(true);
        setStatus(t('js.users.loading'));

        try {
            const response = await request(`${endpoint}?page=${encodeURIComponent(page)}`, {
                signal: controller.signal,
            });
            const payload = await response.json();
            renderUsers(payload.data, payload.pagination);
        } catch (error) {
            if (controller.signal.aborted) {
                return;
            }

            // The current list stays on screen; nothing is removed because of an error.
            setStatus(errorMessage(error), true);
        } finally {
            if (loadController === controller) {
                loadController = null;
                setBusy(false);
            }
        }
    };

    const deleteUser = async (row, button) => {
        const name = row.dataset.userName;

        if (!window.confirm(t('js.users.confirm_delete', { name }))) {
            return;
        }

        button.disabled = true;
        setStatus(t('js.users.deleting'));

        try {
            // 204 No Content has no body, so response.json() is not called here.
            await request(`${endpoint}/${encodeURIComponent(row.dataset.userId)}`, {
                method: 'DELETE',
                headers: { 'X-CSRF-Token': csrfToken },
            });

            const nextFocus = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector('a, button')
                ?? refreshButton;
            row.remove();
            setStatus(t('js.users.deleted', { name }));
            nextFocus.focus();
        } catch (error) {
            // On 403, 404, 422 or a network error the row stays and the deletion can be retried.
            button.disabled = false;
            setStatus(errorMessage(error), true);
        }
    };

    list.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-action="delete"]');
        const row = button?.closest('[data-user-id]');

        if (button && row && !button.disabled) {
            deleteUser(row, button);
        }
    });

    refreshButton.addEventListener('click', () => loadUsers(currentPage));
    previousButton.addEventListener('click', () => loadUsers(currentPage - 1));
    nextButton.addEventListener('click', () => loadUsers(currentPage + 1));

    loadUsers(1);
})();
