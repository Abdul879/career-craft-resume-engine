<?php

class AuthService {
    private PDO $pdo;
    private string $appSecret;
    private int $tokenTtlHours;

    public function __construct(PDO $pdo, string $appSecret, int $tokenTtlHours) {
        $this->pdo = $pdo;
        $this->appSecret = $appSecret;
        $this->tokenTtlHours = $tokenTtlHours;
    }

    public function register(string $email, string $password, string $fullName, string $role = 'user'): array {
        $passwordHash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $this->pdo->prepare('INSERT INTO users (email, password_hash, full_name, role) VALUES (?, ?, ?, ?)');
        $stmt->execute([$email, $passwordHash, $fullName, $role]);
        $userId = (int)$this->pdo->lastInsertId();
        return ['id' => $userId, 'email' => $email, 'full_name' => $fullName, 'role' => $role];
    }

    public function login(string $email, string $password): array {
        $stmt = $this->pdo->prepare('SELECT id, password_hash, full_name, role FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($password, $user['password_hash'])) {
            throw new RuntimeException('Invalid credentials');
        }
        $token = $this->generateToken((int)$user['id']);
        return [
            'token' => $token,
            'user' => [
                'id' => (int)$user['id'],
                'email' => $email,
                'full_name' => $user['full_name'],
                'role' => $user['role'],
            ]
        ];
    }

    public function logout(string $token): void {
        $stmt = $this->pdo->prepare('DELETE FROM auth_tokens WHERE token = ?');
        $stmt->execute([$token]);
    }

    public function authenticate(?string $authHeader): array {
        if (!$authHeader || !str_starts_with($authHeader, 'Bearer ')) {
            throw new RuntimeException('Unauthorized');
        }
        $token = substr($authHeader, 7);
        $stmt = $this->pdo->prepare('SELECT t.token, t.expires_at, u.id, u.email, u.full_name, u.role FROM auth_tokens t JOIN users u ON u.id = t.user_id WHERE t.token = ?');
        $stmt->execute([$token]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Invalid token');
        }
        if (new DateTime($row['expires_at']) < new DateTime()) {
            $this->logout($token);
            throw new RuntimeException('Token expired');
        }
        return [
            'token' => $token,
            'user' => [
                'id' => (int)$row['id'],
                'email' => $row['email'],
                'full_name' => $row['full_name'],
                'role' => $row['role'],
            ]
        ];
    }

    private function generateToken(int $userId): string {
        $raw = bin2hex(random_bytes(16)) . '|' . $userId . '|' . $this->appSecret . '|' . microtime(true);
        $token = hash('sha256', $raw);
        $expires = (new DateTime("+{$this->tokenTtlHours} hours"))->format('Y-m-d H:i:s');
        $stmt = $this->pdo->prepare('INSERT INTO auth_tokens (token, user_id, expires_at) VALUES (?, ?, ?)');
        $stmt->execute([$token, $userId, $expires]);
        return $token;
    }
}

