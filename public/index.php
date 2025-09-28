<?php

// Simple front controller to serve API and SPA index.html

// Serve static files if they exist (Apache will usually handle this before PHP)

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

// Basic CORS handling
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($method === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (str_starts_with($uri, '/api/')) {
    require __DIR__ . '/../backend/router.php';
    exit;
}

// Serve SPA
readfile(__DIR__ . '/index.html');

