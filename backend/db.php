<?php

class Database {
    private PDO $pdo;

    public function __construct(array $config) {
        $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s',
            $config['db']['host'],
            $config['db']['database'],
            $config['db']['charset']
        );
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        $this->pdo = new PDO($dsn, $config['db']['user'], $config['db']['password'], $options);
    }

    public function pdo(): PDO {
        return $this->pdo;
    }
}

