<?php

declare(strict_types=1);

namespace App;

use App\Attribute\AllowedMethods;
use App\Controller\AppController;
use Closure;
use ReflectionMethod;

final class Routing
{
    private array $routes = [];
    private readonly ?Closure $controllerFactory;

    public function __construct(?callable $controllerFactory = null)
    {
        $this->controllerFactory = $controllerFactory === null
            ? null
            : Closure::fromCallable($controllerFactory);
    }

    public function get(string $path, string $controller, string $action): void
    {
        $this->add('GET', $path, $controller, $action);
    }

    public function post(string $path, string $controller, string $action): void
    {
        $this->add('POST', $path, $controller, $action);
    }

    public function delete(string $path, string $controller, string $action): void
    {
        $this->add('DELETE', $path, $controller, $action);
    }

    private function add(
        string $method,
        string $path,
        string $controller,
        string $action,
    ): void {
        $this->routes[] = [
            'method' => $method,
            'pattern' => $this->createPattern($path),
            'controller' => $controller,
            'action' => $action,
        ];
    }

    /**
     * Turns a route such as /anime/{id} into a regular expression. Plain segments are matched
     * literally; a segment in braces becomes a named group that accepts digits only, so an
     * identifier that is not a number never reaches a controller and the request gets a 404.
     */
    private function createPattern(string $path): string
    {
        $parts = explode('/', $path);

        foreach ($parts as &$part) {
            if (str_starts_with($part, '{') && str_ends_with($part, '}')) {
                $parameterName = trim($part, '{}');
                $part = '(?P<' . $parameterName . '>\d+)';
                continue;
            }

            $part = preg_quote($part, '~');
        }
        unset($part);

        return '~^' . implode('/', $parts) . '$~';
    }

    public function dispatch(string $method, string $uri): bool
    {
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';

        foreach ($this->routes as $route) {
            if ($route['method'] !== $method) {
                continue;
            }

            if (!preg_match($route['pattern'], $path, $matches)) {
                continue;
            }

            // An #[AllowedMethods] attribute on the action is checked as well as the route table.
            if (!$this->actionAllows($route['controller'], $route['action'], $method)) {
                continue;
            }

            $parameters = array_filter(
                $matches,
                static fn (int|string $key): bool => is_string($key),
                ARRAY_FILTER_USE_KEY,
            );

            $parameters = array_map(
                static fn (string $value): int|string =>
                    ctype_digit($value) ? (int) $value : $value,
                $parameters,
            );

            $controllerClass = $route['controller'];
            $controller = $this->controllerFactory === null
                ? new $controllerClass()
                : ($this->controllerFactory)($controllerClass);

            if (!$controller instanceof AppController) {
                throw new \RuntimeException('Invalid controller');
            }

            $controller->{$route['action']}(...$parameters);

            return true;
        }

        return false;
    }

    /**
     * Methods accepted at this address, for a 405 response with an Allow header.
     * An empty list means the address itself is unknown (404).
     *
     * @return list<string>
     */
    public function allowedMethods(string $uri): array
    {
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        $methods = [];

        foreach ($this->routes as $route) {
            if (preg_match($route['pattern'], $path) === 1
                && $this->actionAllows($route['controller'], $route['action'], $route['method'])) {
                $methods[] = $route['method'];
            }
        }

        return array_values(array_unique($methods));
    }

    private function actionAllows(string $controller, string $action, string $method): bool
    {
        if (!method_exists($controller, $action)) {
            return true;
        }

        foreach ((new ReflectionMethod($controller, $action))->getAttributes(AllowedMethods::class) as $attribute) {
            if (!$attribute->newInstance()->allows($method)) {
                return false;
            }
        }

        return true;
    }
}
