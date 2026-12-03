<?php
/**
 * Loads API_BIBLE_KEY from .env in this folder (or an already-set environment variable).
 * Copy .env.example to .env and paste your API.Bible key. .env is gitignored.
 * NLT bible id: d6e14a625393b4da-01. https://rest.api.bible
 */
function nlt_load_env_file($path) {
    if (!is_file($path) || !is_readable($path)) {
        return;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES);
    if ($lines === false) {
        return;
    }
    foreach ($lines as $line) {
        if (strncmp($line, "\xEF\xBB\xBF", 3) === 0) {
            $line = substr($line, 3);
        }
        $line = trim($line);
        if ($line === '' || $line[0] === '#') {
            continue;
        }
        $eq = strpos($line, '=');
        if ($eq === false) {
            continue;
        }
        $name = trim(substr($line, 0, $eq));
        $value = trim(substr($line, $eq + 1));
        if ($name === '') {
            continue;
        }
        if ($value !== '' && ($value[0] === '"' || $value[0] === "'")) {
            $quote = $value[0];
            if (substr($value, -1) === $quote) {
                $value = substr($value, 1, -1);
            }
        }
        if (getenv($name) === false) {
            putenv($name . '=' . $value);
            $_ENV[$name] = $value;
        }
    }
}

nlt_load_env_file(__DIR__ . '/.env');

$key = getenv('API_BIBLE_KEY');
if ($key === false) {
    $key = '';
}

return [
    'api_bible_key' => (string) $key,
];
