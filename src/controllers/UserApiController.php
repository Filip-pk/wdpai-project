<?php

declare(strict_types=1);

namespace App\Controller;

use App\Repository\AdminRepository;
use App\Service\Translator;
use Closure;
use DateTimeImmutable;

/**
 * JSON API of the administrator's user panel (public/js/users.js). It never renders a view:
 * every answer is JSON or an empty 204, with a status code the script can check.
 */
final class UserApiController extends AppController
{
    public function __construct(private AdminRepository|Closure $admins)
    {
    }

    /** GET /api/users?page=N: one page of accounts, without password hashes. */
    public function index(): never
    {
        $actorId = $this->requireAdmin();
        $page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) ?: 1;
        $list = $this->admins()->users('', $page);

        $this->respondJson([
            'data' => array_map(static fn (array $user): array => [
                'id' => $user['id'],
                'name' => $user['name'],
                'email' => $user['email'],
                'role' => $user['isAdmin'] ? 'admin' : ($user['isModerator'] ? 'moderator' : 'user'),
                // ISO 8601, which every browser parses (PostgreSQL text uses a space and a short offset).
                'bannedUntil' => $user['banEndsAt'] === null
                    ? null : (new DateTimeImmutable($user['banEndsAt']))->format(DATE_ATOM),
                // Only a hint for the interface; delete() checks the same rules again.
                'canDelete' => !$user['isAdmin'] && !$user['isModerator'] && $user['id'] !== $actorId,
            ], $list['items']),
            'pagination' => [
                'page' => $list['pagination']['page'],
                'totalPages' => $list['pagination']['totalPages'],
                'total' => $list['pagination']['total'],
            ],
        ]);
    }

    /** DELETE /api/users/{id}: 204 on success, otherwise an error status with a message. */
    public function delete(int $id): never
    {
        $actorId = $this->requireAdmin();
        $this->requireCsrfHeader();

        match ($this->admins()->deleteUser($actorId, $id)) {
            AdminRepository::DELETE_DONE => $this->respondNoContent(),
            AdminRepository::DELETE_NOT_FOUND => $this->fail(404, 'admin.api.user_missing'),
            AdminRepository::DELETE_PROTECTED => $this->fail(422, 'admin.api.user_protected'),
            AdminRepository::DELETE_FORBIDDEN => $this->fail(403, 'admin.error.access'),
        };
    }

    /** The role is read from the database on every call; hiding buttons is not a safeguard. */
    private function requireAdmin(): int
    {
        $userId = $_SESSION['user_id'] ?? null;
        if (!is_int($userId) || $userId <= 0) {
            $this->fail(401, 'admin.api.login');
        }
        if (!$this->admins()->isAdmin($userId)) {
            $this->fail(403, 'admin.error.access');
        }

        return $userId;
    }

    private function requireCsrfHeader(): void
    {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($token) || !$this->isCsrfTokenValid($token)) {
            $this->fail(403, 'admin.api.csrf');
        }
    }

    private function fail(int $status, string $key): never
    {
        $this->respondJson(['error' => Translator::current()->translate($key)], $status);
    }

    private function admins(): AdminRepository
    {
        return self::resolveDependency($this->admins);
    }
}
