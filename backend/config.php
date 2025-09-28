<?php

// Basic configuration loader for environment variables

function env(string $key, $default = null) {
    $value = getenv($key);
    if ($value === false) {
        return $default;
    }
    return $value;
}

return [
    'db' => [
        'host' => env('DB_HOST', '127.0.0.1'),
        'database' => env('DB_DATABASE', 'dietapp'),
        'user' => env('DB_USER', 'dietuser'),
        'password' => env('DB_PASSWORD', 'dietpass'),
        'charset' => 'utf8mb4',
    ],
    'security' => [
        'app_secret' => env('APP_SECRET', 'dev_secret_change_me'),
        'token_ttl_hours' => (int) env('TOKEN_TTL_HOURS', '24'),
    ],
];

