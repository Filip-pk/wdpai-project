// JSON API of the administrator's user panel: GET /api/users and DELETE /api/users/{id}.
const assert = require('node:assert/strict');
const test = require('node:test');
const { browser, csrf, login } = require('./helpers/quiz-fixtures.cjs');
const { createUsersFixture, accountState, cleanupUsersFixture, api } = require('./helpers/users-api-fixtures.cjs');

const roles = ['admin', 'admin2', 'moderator', 'member', 'victim'];

test('the user API lists accounts as JSON and deletes only ordinary accounts', { timeout: 180000 }, async t => {
    const fixture = createUsersFixture(roles);
    try {
        const guest = browser();
        const admin = await login(fixture.admin, fixture.password);
        const moderator = await login(fixture.moderator, fixture.password);
        const member = await login(fixture.member, fixture.password);
        let adminToken;

        await t.test('guests get 401 from the API and are sent to the login page by the panel', async () => {
            for (const [method, route] of [['GET', '/api/users'], ['DELETE', '/api/users/' + fixture.victim.id]]) {
                const response = await api(null, method, route);
                assert.equal(response.status, 401);
                assert.equal(typeof response.json.error, 'string');
            }
            const page = await guest.request('/admin/users');
            assert.equal(page.status, 303);
            assert.equal(page.headers.get('location'), '/login');
        });

        await t.test('members and moderators get 403 and cannot delete', async () => {
            for (const client of [member, moderator]) {
                assert.equal((await client.request('/admin/users')).status, 403);
                assert.equal((await api(client, 'GET', '/api/users')).status, 403);
                const token = csrf(await client.request('/projects'));
                const response = await api(client, 'DELETE', '/api/users/' + fixture.victim.id, { 'X-CSRF-Token': token });
                assert.equal(response.status, 403);
            }
            assert.equal(accountState(fixture).victim, true);
        });

        await t.test('the panel is an empty shell that loads users.js with defer', async () => {
            const page = await admin.request('/admin/users');
            assert.equal(page.status, 200);
            assert.match(page.html, /data-users-panel/);
            assert.match(page.html, /<script src="\/js\/users\.js\?v=[a-f0-9]{12}" defer><\/script>/);
            assert.match(page.html, /<link rel="stylesheet" href="\/css\/users\.css\?v=[a-f0-9]{12}">/);
            assert.match(page.html, /<ul class="admin-list users-list" data-users-list[^>]*><\/ul>/);
            assert.doesNotMatch(page.html, new RegExp(fixture.victim.email.replaceAll('.', '\\.')));
            adminToken = csrf(page);
            // Other pages do not load the panel script.
            assert.doesNotMatch((await admin.request('/admin')).html, /\/js\/users\.js/);
        });

        await t.test('GET /api/users returns JSON without password hashes', async () => {
            const response = await api(admin, 'GET', '/api/users');
            assert.equal(response.status, 200);
            assert.match(response.headers.get('content-type'), /^application\/json/);
            assert.doesNotMatch(response.body, /password|\$2y\$/);
            assert.deepEqual(Object.keys(response.json), ['data', 'pagination']);
            const byId = new Map(response.json.data.map(user => [user.id, user]));
            for (const user of response.json.data) {
                assert.deepEqual(Object.keys(user), ['id', 'name', 'email', 'role', 'bannedUntil', 'canDelete']);
            }
            // The newest accounts come first, so the fixture is on page 1.
            assert.deepEqual(byId.get(fixture.admin.id), {
                id: fixture.admin.id, name: 'Users API admin <img src=x onerror=alert(1)>', email: fixture.admin.email,
                role: 'admin', bannedUntil: null, canDelete: false,
            });
            assert.equal(byId.get(fixture.admin2.id).canDelete, false);
            assert.equal(byId.get(fixture.moderator.id).role, 'moderator');
            assert.equal(byId.get(fixture.moderator.id).canDelete, false);
            assert.equal(byId.get(fixture.member.id).role, 'user');
            assert.equal(byId.get(fixture.victim.id).canDelete, true);
            assert.equal(response.json.pagination.page, 1);
            assert.ok(response.json.pagination.total >= roles.length);
        });

        await t.test('DELETE without a valid X-CSRF-Token header is rejected', async () => {
            assert.equal((await api(admin, 'DELETE', '/api/users/' + fixture.victim.id)).status, 403);
            const wrong = await api(admin, 'DELETE', '/api/users/' + fixture.victim.id, { 'X-CSRF-Token': 'a'.repeat(64) });
            assert.equal(wrong.status, 403);
            assert.equal(accountState(fixture).victim, true);
        });

        await t.test('own, administrator and moderator accounts are protected with 422', async () => {
            for (const role of ['admin', 'admin2', 'moderator']) {
                const response = await api(admin, 'DELETE', '/api/users/' + fixture[role].id, { 'X-CSRF-Token': adminToken });
                assert.equal(response.status, 422, role);
                assert.equal(typeof response.json.error, 'string');
            }
            const state = accountState(fixture);
            assert.equal(state.admin && state.admin2 && state.moderator, true);
        });

        await t.test('an ordinary account is deleted with 204 and is then 404', async () => {
            const deleted = await api(admin, 'DELETE', '/api/users/' + fixture.victim.id, { 'X-CSRF-Token': adminToken });
            assert.equal(deleted.status, 204);
            assert.equal(deleted.body, '');
            const state = accountState(fixture);
            assert.equal(state.victim, false);
            assert.equal(state.member, true);
            assert.deepEqual(state.actions.at(-1), {
                action: 'user_deleted', target_id: null, target_name: 'Users API victim <img src=x onerror=alert(1)>',
            });
            const again = await api(admin, 'DELETE', '/api/users/' + fixture.victim.id, { 'X-CSRF-Token': adminToken });
            assert.equal(again.status, 404);
            const list = await api(admin, 'GET', '/api/users');
            assert.equal(list.json.data.some(user => user.id === fixture.victim.id), false);
        });

        await t.test('unknown methods and identifiers do not reach the controller', async () => {
            const get = await api(admin, 'GET', '/api/users/' + fixture.member.id);
            assert.equal(get.status, 405);
            assert.equal(get.headers.get('allow'), 'DELETE');
            assert.equal((await api(admin, 'DELETE', '/api/users/abc', { 'X-CSRF-Token': adminToken })).status, 404);
            assert.equal(accountState(fixture).member, true);
        });
    } finally {
        cleanupUsersFixture(fixture);
    }
});
