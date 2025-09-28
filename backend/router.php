<?php

$config = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';

$database = new Database($config);
$pdo = $database->pdo();
$auth = new AuthService($pdo, $config['security']['app_secret'], $config['security']['token_ttl_hours']);

function jsonResponse($data, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
}

function getJsonBody(): array {
    $body = file_get_contents('php://input');
    $json = json_decode($body, true);
    return is_array($json) ? $json : [];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);

try {
    // Auth endpoints
    if ($uri === '/api/auth/register' && $method === 'POST') {
        $data = getJsonBody();
        if (!isset($data['email'], $data['password'], $data['full_name'])) {
            throw new InvalidArgumentException('Missing fields');
        }
        $user = $auth->register($data['email'], $data['password'], $data['full_name']);
        jsonResponse(['user' => $user], 201);
        return;
    }

    if ($uri === '/api/auth/login' && $method === 'POST') {
        $data = getJsonBody();
        $result = $auth->login($data['email'] ?? '', $data['password'] ?? '');
        jsonResponse($result);
        return;
    }

    if ($uri === '/api/auth/logout' && $method === 'POST') {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? null;
        $session = $auth->authenticate($authHeader);
        $auth->logout($session['token']);
        jsonResponse(['ok' => true]);
        return;
    }

    // Protected routes helper
    $needAuth = function () use ($auth) {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? null;
        return $auth->authenticate($authHeader);
    };

    // Profile get/update
    if ($uri === '/api/profile' && $method === 'GET') {
        $session = $needAuth();
        $stmt = $pdo->prepare('SELECT id, email, full_name, role, age, gender, medical_conditions, preferences, created_at FROM users WHERE id = ?');
        $stmt->execute([$session['user']['id']]);
        $user = $stmt->fetch();
        jsonResponse(['profile' => $user]);
        return;
    }

    if ($uri === '/api/profile' && $method === 'PUT') {
        $session = $needAuth();
        $data = getJsonBody();
        $stmt = $pdo->prepare('UPDATE users SET full_name = ?, age = ?, gender = ?, medical_conditions = ?, preferences = ? WHERE id = ?');
        $stmt->execute([
            $data['full_name'] ?? $session['user']['full_name'],
            $data['age'] ?? null,
            $data['gender'] ?? null,
            $data['medical_conditions'] ?? null,
            $data['preferences'] ?? null,
            $session['user']['id']
        ]);
        jsonResponse(['ok' => true]);
        return;
    }

    // Diet queries CRUD (list, create, get)
    if ($uri === '/api/queries' && $method === 'GET') {
        $session = $needAuth();
        $stmt = $pdo->prepare('SELECT id, title, details, created_at FROM diet_queries WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$session['user']['id']]);
        jsonResponse(['queries' => $stmt->fetchAll()]);
        return;
    }

    if ($uri === '/api/queries' && $method === 'POST') {
        $session = $needAuth();
        $data = getJsonBody();
        $stmt = $pdo->prepare('INSERT INTO diet_queries (user_id, title, details) VALUES (?, ?, ?)');
        $stmt->execute([$session['user']['id'], $data['title'] ?? 'Untitled', $data['details'] ?? '']);
        jsonResponse(['id' => (int)$pdo->lastInsertId()], 201);
        return;
    }

    if (preg_match('#^/api/queries/(\d+)$#', $uri, $m) && $method === 'GET') {
        $session = $needAuth();
        $qid = (int)$m[1];
        $stmt = $pdo->prepare('SELECT id, user_id, title, details, created_at FROM diet_queries WHERE id = ?');
        $stmt->execute([$qid]);
        $query = $stmt->fetch();
        if (!$query || (int)$query['user_id'] !== $session['user']['id']) {
            throw new RuntimeException('Not found');
        }
        // Recommendations for the query
        $stmt = $pdo->prepare('SELECT r.id, r.content, r.created_at, u.full_name AS dietitian_name FROM recommendations r LEFT JOIN users u ON u.id = r.dietitian_id WHERE r.query_id = ? ORDER BY r.created_at DESC');
        $stmt->execute([$qid]);
        $recs = $stmt->fetchAll();
        jsonResponse(['query' => $query, 'recommendations' => $recs]);
        return;
    }

    // Tips (public list)
    if ($uri === '/api/tips' && $method === 'GET') {
        $stmt = $pdo->query('SELECT t.id, t.title, t.content, t.created_at, u.full_name AS author FROM tips t LEFT JOIN users u ON u.id = t.dietitian_id ORDER BY t.created_at DESC');
        jsonResponse(['tips' => $stmt->fetchAll()]);
        return;
    }

    // Tips create (dietitian only)
    if ($uri === '/api/tips' && $method === 'POST') {
        $session = $needAuth();
        if ($session['user']['role'] !== 'dietitian' && $session['user']['role'] !== 'admin') {
            throw new RuntimeException('Forbidden');
        }
        $data = getJsonBody();
        $stmt = $pdo->prepare('INSERT INTO tips (dietitian_id, title, content) VALUES (?, ?, ?)');
        $stmt->execute([$session['user']['id'], $data['title'] ?? 'Tip', $data['content'] ?? '']);
        jsonResponse(['id' => (int)$pdo->lastInsertId()], 201);
        return;
    }

    // Dietitian: list all user queries
    if ($uri === '/api/dietitian/queries' && $method === 'GET') {
        $session = $needAuth();
        if ($session['user']['role'] !== 'dietitian' && $session['user']['role'] !== 'admin') {
            throw new RuntimeException('Forbidden');
        }
        $stmt = $pdo->query('SELECT q.id, q.title, q.details, q.created_at, u.full_name AS user_name, u.email AS user_email, u.id AS user_id FROM diet_queries q JOIN users u ON u.id = q.user_id ORDER BY q.created_at DESC LIMIT 200');
        jsonResponse(['queries' => $stmt->fetchAll()]);
        return;
    }

    // Dietitian: create recommendation for a query
    if (preg_match('#^/api/queries/(\d+)/recommendations$#', $uri, $m) && $method === 'POST') {
        $session = $needAuth();
        if ($session['user']['role'] !== 'dietitian' && $session['user']['role'] !== 'admin') {
            throw new RuntimeException('Forbidden');
        }
        $qid = (int)$m[1];
        $data = getJsonBody();
        if (!isset($data['content'])) {
            throw new InvalidArgumentException('Missing content');
        }
        // Ensure query exists
        $stmt = $pdo->prepare('SELECT id FROM diet_queries WHERE id = ?');
        $stmt->execute([$qid]);
        if (!$stmt->fetch()) { throw new RuntimeException('Not found'); }
        $stmt = $pdo->prepare('INSERT INTO recommendations (query_id, dietitian_id, content) VALUES (?, ?, ?)');
        $stmt->execute([$qid, $session['user']['id'], $data['content']]);
        jsonResponse(['id' => (int)$pdo->lastInsertId()], 201);
        return;
    }

    // Public: list dietitians for messaging/selection
    if ($uri === '/api/dietitians' && $method === 'GET') {
        $stmt = $pdo->query("SELECT id, full_name, email FROM users WHERE role IN ('dietitian','admin') ORDER BY full_name ASC");
        jsonResponse(['dietitians' => $stmt->fetchAll()]);
        return;
    }

    // Messages (basic direct send and list with a counterpart)
    if ($uri === '/api/messages' && $method === 'GET') {
        $session = $needAuth();
        $peerId = isset($_GET['peer_id']) ? (int)$_GET['peer_id'] : 0;
        if ($peerId <= 0) {
            throw new InvalidArgumentException('peer_id required');
        }
        $stmt = $pdo->prepare('SELECT id, from_user_id, to_user_id, content, created_at FROM messages WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?) ORDER BY created_at DESC LIMIT 100');
        $stmt->execute([$session['user']['id'], $peerId, $peerId, $session['user']['id']]);
        jsonResponse(['messages' => $stmt->fetchAll()]);
        return;
    }

    if ($uri === '/api/messages' && $method === 'POST') {
        $session = $needAuth();
        $data = getJsonBody();
        if (!isset($data['to_user_id'], $data['content'])) {
            throw new InvalidArgumentException('Missing fields');
        }
        $stmt = $pdo->prepare('INSERT INTO messages (from_user_id, to_user_id, content) VALUES (?, ?, ?)');
        $stmt->execute([$session['user']['id'], (int)$data['to_user_id'], $data['content']]);
        jsonResponse(['id' => (int)$pdo->lastInsertId()], 201);
        return;
    }

    // Not matched
    jsonResponse(['error' => 'Not found'], 404);
} catch (InvalidArgumentException $e) {
    jsonResponse(['error' => $e->getMessage()], 400);
} catch (RuntimeException $e) {
    $code = $e->getMessage() === 'Forbidden' ? 403 : ($e->getMessage() === 'Not found' ? 404 : 401);
    jsonResponse(['error' => $e->getMessage()], $code);
} catch (Throwable $e) {
    jsonResponse(['error' => 'Server error', 'message' => $e->getMessage()], 500);
}

