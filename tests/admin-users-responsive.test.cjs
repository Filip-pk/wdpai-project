// The user panel in a real browser: fetch() builds the list, DELETE removes a row only after 204,
// and API and network errors leave the list untouched. Needs Chrome or Edge (see ANIVIBE_BROWSER).
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { baseUrl, login } = require('./helpers/quiz-fixtures.cjs');
const { createUsersFixture, accountState, removeAccount, cleanupUsersFixture } = require('./helpers/users-api-fixtures.cjs');

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

class Cdp {
    constructor(socket) {
        this.socket = socket;
        this.sequence = 0;
        this.pending = new Map();
        this.errors = [];
        socket.addEventListener('message', event => {
            const message = JSON.parse(event.data);
            if (message.id) {
                const pending = this.pending.get(message.id);
                if (!pending) return;
                this.pending.delete(message.id);
                clearTimeout(pending.timer);
                if (message.error) pending.reject(new Error(message.error.message));
                else pending.resolve(message.result);
            } else if (message.method === 'Runtime.exceptionThrown') {
                this.errors.push(message.params.exceptionDetails.text);
            }
        });
    }

    send(method, params = {}) {
        const id = ++this.sequence;
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.pending.delete(id);
                reject(new Error('CDP timeout: ' + method));
            }, 15000);
            this.pending.set(id, { resolve, reject, timer });
            this.socket.send(JSON.stringify({ id, method, params }));
        });
    }

    async evaluate(expression) {
        const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        assert.equal(result.exceptionDetails, undefined, expression.slice(0, 100));
        return result.result.value;
    }
}

async function launchBrowser() {
    const executable = [process.env.ANIVIBE_BROWSER,
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    ].find(candidate => candidate && fs.existsSync(candidate));
    assert.ok(executable, 'Set ANIVIBE_BROWSER to an installed Chrome or Edge executable');
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'anivibe-users-browser-'));
    const child = spawn(executable, ['--headless=new', '--ignore-certificate-errors', '--remote-debugging-port=0', '--no-first-run',
        '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
        '--disable-default-apps', '--disable-sync', '--user-data-dir=' + profile, 'about:blank'], {
        windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'],
    });
    let socket;
    const close = async () => {
        if (socket) socket.close();
        if (child.exitCode === null) {
            const stopped = once(child, 'exit').catch(() => {});
            child.kill();
            await Promise.race([stopped, pause(3000)]);
        }
        assert.equal(path.dirname(profile), path.resolve(os.tmpdir()));
        assert.ok(path.basename(profile).startsWith('anivibe-users-browser-'));
        fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    };
    try {
        let output = '';
        const endpoint = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Browser startup timeout: ' + output.slice(-500))), 15000);
            child.once('error', error => { clearTimeout(timer); reject(error); });
            child.stderr.on('data', data => {
                output += data.toString();
                const match = output.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
                if (match) { clearTimeout(timer); resolve('http://127.0.0.1:' + match[1]); }
            });
        });
        const pages = await (await fetch(endpoint + '/json/list')).json();
        const target = pages.find(page => page.type === 'page');
        assert.ok(target);
        socket = new WebSocket(target.webSocketDebuggerUrl);
        await once(socket, 'open');
        const cdp = new Cdp(socket);
        for (const domain of ['Page', 'Runtime', 'Network']) await cdp.send(domain + '.enable');
        await cdp.send('Page.bringToFront');
        await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
        return { cdp, close };
    } catch (error) {
        await close();
        throw error;
    }
}

async function waitFor(cdp, expression) {
    for (let attempt = 0; attempt < 120; attempt++) {
        try {
            if (await cdp.evaluate(expression)) return;
        } catch (error) {
            if (!/context|navigat/i.test(error.message)) throw error;
        }
        await pause(100);
    }
    assert.fail('Page did not become ready: ' + expression);
}

const listLoaded = `document.querySelector('[data-users-list]')?.getAttribute('aria-busy') === 'false'`;
const status = `(() => { const element = document.querySelector('[data-users-status]');
    return { text: element.textContent.trim(), error: element.classList.contains('admin-notice-error') }; })()`;
const rowFor = id => `document.querySelector('[data-users-list] [data-user-id="${Number(id)}"]')`;

async function openPanel(cdp) {
    const before = await cdp.evaluate('performance.timeOrigin');
    await cdp.send('Page.navigate', { url: new URL('/admin/users', baseUrl).href });
    await waitFor(cdp, `performance.timeOrigin !== ${before} && document.readyState === 'complete' && ${listLoaded}`);
    await cdp.evaluate('document.fonts.ready');
}

test('the user panel loads with fetch, deletes rows after 204 and reports API and network errors', { timeout: 240000 }, async t => {
    const fixture = createUsersFixture(['admin', 'moderator', 'victim', 'victim2']);
    let browser;
    try {
        const admin = await login(fixture.admin, fixture.password);
        browser = await launchBrowser();
        const { cdp } = browser;
        await cdp.send('Network.setCookie', { name: 'PHPSESSID', value: admin.session(), url: baseUrl, path: '/' });

        for (const theme of ['light', 'dark']) {
            for (const width of [320, 375, 768, 1440]) {
                await t.test(theme + ' / ' + width + 'px fits the screen and is usable by keyboard', async () => {
                    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 768 });
                    await openPanel(cdp);
                    await cdp.evaluate(`document.documentElement.dataset.theme = ${JSON.stringify(theme)}`);
                    for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
                    const metrics = await cdp.evaluate(`(() => {
                        const root = document.querySelector('[data-users-panel]');
                        const visible = element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden';
                        const controls = [...root.querySelectorAll('a[href], button')].filter(element => visible(element) && !element.disabled);
                        const unnamed = controls.filter(element => !(element.getAttribute('aria-label') || '').trim() && !element.textContent.trim());
                        const trash = ${rowFor(fixture.victim.id)}?.querySelector('button[data-action="delete"]');
                        trash.focus();
                        const style = getComputedStyle(trash);
                        const box = trash.getBoundingClientRect();
                        return {
                            width: document.documentElement.scrollWidth, viewport: innerWidth,
                            unnamed: unnamed.map(element => element.outerHTML),
                            focus: trash.matches(':focus-visible') && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
                            target: Math.min(box.width, box.height),
                            trashLabel: trash.getAttribute('aria-label'),
                            protectedButtons: ['${fixture.admin.id}', '${fixture.moderator.id}']
                                .filter(id => root.querySelector('[data-user-id="' + id + '"] button[data-action="delete"]')).length,
                            unsafeUserMarkup: Boolean(root.querySelector('img[onerror]')),
                            translationKey: /\\b(?:js|admin)\\.[a-z_]+\\.[a-z_.]+/.test(root.textContent),
                        };
                    })()`);
                    assert.ok(metrics.width <= metrics.viewport + 1, JSON.stringify({ theme, width, metrics }));
                    assert.deepEqual(metrics.unnamed, [], 'Visible controls have accessible names');
                    assert.ok(metrics.focus, 'The delete button shows keyboard focus');
                    assert.ok(metrics.target >= 44, 'The delete button is at least 44px');
                    assert.ok(metrics.trashLabel.includes(fixture.victim.name));
                    assert.equal(metrics.protectedButtons, 0, 'Administrators and moderators have no delete button');
                    assert.ok(!metrics.unsafeUserMarkup && !metrics.translationKey, JSON.stringify(metrics));
                    assert.deepEqual(cdp.errors, []);
                });
            }
        }

        await t.test('the trash button removes the row only after the server deleted the account', async () => {
            await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 1000, deviceScaleFactor: 1, mobile: true });
            await openPanel(cdp);
            await cdp.evaluate(`window.confirm = () => true; ${rowFor(fixture.victim.id)}.querySelector('button[data-action="delete"]').click()`);
            await waitFor(cdp, `!${rowFor(fixture.victim.id)}`);
            const result = await cdp.evaluate(status);
            assert.equal(result.error, false);
            assert.ok(result.text.includes(fixture.victim.name), result.text);
            assert.ok(await cdp.evaluate(`document.activeElement !== document.body`), 'Focus moves to a nearby control');
            assert.equal(accountState(fixture).victim, false);
        });

        await t.test('a cancelled confirmation sends nothing', async () => {
            await cdp.evaluate(`window.confirm = () => false; ${rowFor(fixture.victim2.id)}.querySelector('button[data-action="delete"]').click()`);
            await pause(300);
            assert.ok(await cdp.evaluate(`Boolean(${rowFor(fixture.victim2.id)})`));
            assert.equal(accountState(fixture).victim2, true);
        });

        await t.test('an API error (404) keeps the row and shows the message', async () => {
            assert.equal(removeAccount(fixture, 'victim2').removed, 1);
            await cdp.evaluate(`window.confirm = () => true; ${rowFor(fixture.victim2.id)}.querySelector('button[data-action="delete"]').click()`);
            await waitFor(cdp, `document.querySelector('[data-users-status]').classList.contains('admin-notice-error')`);
            assert.ok(await cdp.evaluate(`Boolean(${rowFor(fixture.victim2.id)})`), 'The row stays after an error');
            assert.ok(await cdp.evaluate(`!${rowFor(fixture.victim2.id)}.querySelector('button').disabled`), 'The action can be retried');
            // The message comes from the API's JSON body (the fixture account uses Polish).
            assert.equal((await cdp.evaluate(status)).text, 'To konto już nie istnieje. Odśwież listę.');
        });

        await t.test('a network error keeps the list and shows a connection message', async () => {
            const rows = await cdp.evaluate(`document.querySelectorAll('[data-users-list] [data-user-id]').length`);
            await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
            try {
                await cdp.evaluate(`document.querySelector('[data-users-refresh]').click()`);
                await waitFor(cdp, `${listLoaded} && document.querySelector('[data-users-status]').classList.contains('admin-notice-error')`);
                const result = await cdp.evaluate(status);
                assert.equal(result.text, await cdp.evaluate(`window.AniVibeI18n.t('js.users.network_error')`));
                assert.equal(await cdp.evaluate(`document.querySelectorAll('[data-users-list] [data-user-id]').length`), rows);
            } finally {
                await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
            }
            await cdp.evaluate(`document.querySelector('[data-users-refresh]').click()`);
            await waitFor(cdp, `${listLoaded} && !document.querySelector('[data-users-status]').classList.contains('admin-notice-error')`);
            assert.ok(await cdp.evaluate(`!${rowFor(fixture.victim2.id)}`), 'After refreshing, the list matches the database');
            assert.deepEqual(cdp.errors, []);
        });
    } finally {
        if (browser) await browser.close();
        cleanupUsersFixture(fixture);
    }
});
