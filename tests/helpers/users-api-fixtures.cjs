// Accounts and requests for the tests of the user panel API (GET /api/users, DELETE /api/users/{id}).
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { baseUrl } = require('./quiz-fixtures.cjs');
const { php } = require('./admin-fixtures.cjs');

const password = 'Users-Api-Test-2026!';

// Roles named admin* become administrators and moderator* moderators; the rest are ordinary users.
function createUsersFixture(roles) {
    const fixture = php(String.raw`
$input = json_decode($argv[1], true, 512, JSON_THROW_ON_ERROR);
$db = (new App\Database())->connect();
$db->beginTransaction();
try {
    $result = ['marker' => $input['marker'], 'roles' => $input['roles']];
    $users = new App\Repository\UserRepository($db);
    foreach ($input['roles'] as $role) {
        $email = 'users-api-fixture-' . $role . '-' . $input['marker'] . '@example.test';
        $id = $users->create('Users API ' . $role . ' <img src=x onerror=alert(1)>', $email,
            password_hash($input['password'], PASSWORD_DEFAULT));
        $statement = $db->prepare('UPDATE users SET is_admin = :admin, is_moderator = :moderator WHERE id = :id');
        $statement->bindValue('admin', str_starts_with($role, 'admin'), PDO::PARAM_BOOL);
        $statement->bindValue('moderator', str_starts_with($role, 'moderator'), PDO::PARAM_BOOL);
        $statement->bindValue('id', $id, PDO::PARAM_INT);
        $statement->execute();
        $result[$role] = ['id' => $id, 'email' => $email, 'name' => 'Users API ' . $role . ' <img src=x onerror=alert(1)>'];
    }
    $db->commit();
    echo json_encode($result, JSON_THROW_ON_ERROR);
} catch (Throwable $exception) {
    if ($db->inTransaction()) $db->rollBack();
    throw $exception;
}
`, { marker: randomUUID(), password, roles });
    return { ...fixture, password };
}

// Which fixture accounts still exist, and what the first administrator recorded in history.
function accountState(fixture) {
    return php(String.raw`
$input = json_decode($argv[1], true, 512, JSON_THROW_ON_ERROR);
$db = (new App\Database())->connect();
$exists = $db->prepare('SELECT EXISTS (SELECT 1 FROM users WHERE id = :id AND email = :email)');
$state = [];
foreach ($input['roles'] as $role) {
    $exists->execute(['id' => $input[$role]['id'], 'email' => $input[$role]['email']]);
    $state[$role] = in_array($exists->fetchColumn(), [true, 1, '1', 't'], true);
}
$audit = $db->prepare('SELECT action, target_id, target_name FROM admin_actions WHERE actor_id = :id ORDER BY id');
$audit->execute(['id' => $input['admin']['id']]);
$state['actions'] = $audit->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($state, JSON_THROW_ON_ERROR);
`, fixture);
}

// Deletes one fixture account directly in the database, e.g. to make the panel's next DELETE a 404.
function removeAccount(fixture, role) {
    return php(String.raw`
$input = json_decode($argv[1], true, 512, JSON_THROW_ON_ERROR);
$user = $input['fixture'][$input['role']];
if ($user['email'] !== 'users-api-fixture-' . $input['role'] . '-' . $input['fixture']['marker'] . '@example.test') {
    throw new RuntimeException('Invalid fixture account.');
}
$remove = (new App\Database())->connect()->prepare('DELETE FROM users WHERE id = :id AND email = :email');
$remove->execute(['id' => $user['id'], 'email' => $user['email']]);
echo json_encode(['removed' => $remove->rowCount()], JSON_THROW_ON_ERROR);
`, { fixture, role });
}

function cleanupUsersFixture(fixture) {
    return php(String.raw`
$input = json_decode($argv[1], true, 512, JSON_THROW_ON_ERROR);
if (preg_match('/\A[a-f0-9-]{36}\z/', $input['marker']) !== 1) throw new RuntimeException('Invalid fixture marker.');
$db = (new App\Database())->connect();
$db->beginTransaction();
try {
    $audit = $db->prepare('DELETE FROM admin_actions WHERE actor_id = :id OR target_id = :target');
    $remove = $db->prepare('DELETE FROM users WHERE id = :id AND email = :email');
    foreach ($input['roles'] as $role) {
        $user = $input[$role];
        if ($user['email'] !== 'users-api-fixture-' . $role . '-' . $input['marker'] . '@example.test') {
            throw new RuntimeException('Invalid fixture account.');
        }
        $audit->execute(['id' => $user['id'], 'target' => $user['id']]);
        $remove->execute(['id' => $user['id'], 'email' => $user['email']]);
    }
    $db->commit();
    echo json_encode(['ok' => true], JSON_THROW_ON_ERROR);
} catch (Throwable $exception) {
    if ($db->inTransaction()) $db->rollBack();
    throw $exception;
}
`, fixture);
}

// browser() only sends GET and POST forms; the API also needs DELETE and custom headers.
async function api(client, method, route, headers = {}) {
    const session = client?.session();
    const response = await fetch(new URL(route, baseUrl), {
        method,
        headers: { Accept: 'application/json', ...(session ? { Cookie: 'PHPSESSID=' + session } : {}), ...headers },
        redirect: 'manual', signal: AbortSignal.timeout(15000),
    });
    const body = await response.text();
    assert.doesNotMatch(body, /SQLSTATE\[|Uncaught [\w\\]+|Stack trace|Fatal error|Warning:/i);
    const json = response.headers.get('content-type')?.startsWith('application/json') ? JSON.parse(body) : null;
    return { status: response.status, headers: response.headers, body, json };
}

module.exports = { createUsersFixture, accountState, removeAccount, cleanupUsersFixture, api };
