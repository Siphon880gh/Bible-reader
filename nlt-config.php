<?php
/**
 * Loads NLT_API_KEY from .env in this folder (or an already-set environment variable).
 * Copy .env.example to .env and paste your Tyndale key. .env is gitignored.
 * Anonymous TEST access works without a key: https://api.nlt.to/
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

$key = getenv('NLT_API_KEY');
if ($key === false) {
    $key = '';
}

return [
    'api_key' => (string) $key,
];
