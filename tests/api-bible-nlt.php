<?php
/**
 * Live check that API.Bible serves the New Living Translation.
 *
 *   php tests/api-bible-nlt.php
 *
 * Reads API_BIBLE_KEY from the environment or from .env in the project root.
 * Sign up at https://scripture.api.bible/ and put the key in .env.
 * Does not print the key or a full chapter.
 */

$root = dirname(__DIR__);
$envFile = $root . '/.env';
if (is_file($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES);
    if ($lines !== false) {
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
            if ($value !== '' && ($value[0] === '"' || $value[0] === "'") && substr($value, -1) === $value[0]) {
                $value = substr($value, 1, -1);
            }
            if (getenv($name) === false) {
                putenv($name . '=' . $value);
            }
        }
    }
}

$key = getenv('API_BIBLE_KEY');
if ($key === false || trim((string) $key) === '') {
    fwrite(STDERR, "FAIL  API_BIBLE_KEY is missing. Add it to .env (see .env.example).\n");
    exit(2);
}

const API_BIBLE_NLT_ID = 'd6e14a625393b4da-01';
const API_BIBLE_BASE = 'https://rest.api.bible/v1';

$failures = 0;

function api_bible_get($path, $key) {
    $url = API_BIBLE_BASE . $path;
    $headers = [
        'api-key: ' . $key,
        'Accept: application/json',
    ];
    if (!function_exists('curl_init')) {
        return [0, false, 'PHP curl is not available'];
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => $headers,
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return [$status, $body, $err];
}

function api_bible_json($body) {
    $data = json_decode((string) $body, true);
    return is_array($data) ? $data : null;
}

function fail_line($label, $detail) {
    global $failures;
    $failures++;
    $detail = preg_replace('/\s+/u', ' ', (string) $detail);
    if (function_exists('mb_substr')) {
        $detail = mb_substr($detail, 0, 240);
    } else {
        $detail = substr($detail, 0, 240);
    }
    echo "FAIL  {$label}: {$detail}\n";
}

function pass_line($label, $detail) {
    echo "PASS  {$label}: {$detail}\n";
}

function collect_verse_texts($node, &$verses, $upper = false) {
    if (!is_array($node)) {
        return;
    }
    $isList = $node === [] || array_keys($node) === range(0, count($node) - 1);
    if ($isList) {
        foreach ($node as $child) {
            collect_verse_texts($child, $verses, $upper);
        }
        return;
    }
    $nextUpper = $upper;
    if (($node['name'] ?? '') === 'char' && in_array(($node['attrs']['style'] ?? ''), ['nd', 'sc'], true)) {
        $nextUpper = true;
    }
    if (($node['type'] ?? '') === 'text' && is_string($node['text'] ?? null)) {
        $verseId = (string) ($node['attrs']['verseId'] ?? '');
        if (preg_match('/\.(\d+)$/', $verseId, $m)) {
            $num = (int) $m[1];
            $text = $nextUpper && function_exists('mb_strtoupper')
                ? mb_strtoupper($node['text'], 'UTF-8')
                : ($nextUpper ? strtoupper($node['text']) : $node['text']);
            if (!isset($verses[$num])) {
                $verses[$num] = '';
            }
            $verses[$num] .= $text;
        }
        return;
    }
    foreach ($node as $key => $child) {
        if ($key === 'attrs' || !is_array($child)) {
            continue;
        }
        collect_verse_texts($child, $verses, $nextUpper);
    }
}

// 1. Bible record
list($status, $body, $err) = api_bible_get('/bibles/' . API_BIBLE_NLT_ID, $key);
$bible = api_bible_json($body);
if ($err || $body === false || $status !== 200 || !is_array($bible)) {
    fail_line('bible metadata', $err ?: ('HTTP ' . $status . ' ' . substr((string) $body, 0, 180)));
} else {
    $name = (string) ($bible['data']['name'] ?? '');
    $abbr = (string) ($bible['data']['abbreviation'] ?? '');
    if (stripos($name, 'New Living Translation') === false) {
        fail_line('bible metadata', 'name was "' . $name . '" abbreviation "' . $abbr . '"');
    } else {
        pass_line('bible metadata', $name . ' (' . $abbr . ')');
    }
}

// 2. John 1 as structured JSON, the shape a chapter proxy has to parse
$query = http_build_query([
    'content-type' => 'json',
    'include-notes' => 'false',
    'include-titles' => 'false',
    'include-chapter-numbers' => 'false',
    'include-verse-numbers' => 'false',
    'include-verse-spans' => 'false',
]);
list($status, $body, $err) = api_bible_get('/bibles/' . API_BIBLE_NLT_ID . '/chapters/JHN.1?' . $query, $key);
$chapter = api_bible_json($body);
$verseOne = '';
if ($err || $body === false || $status !== 200 || !is_array($chapter)) {
    fail_line('John 1 chapter', $err ?: ('HTTP ' . $status . ' ' . substr((string) $body, 0, 180)));
} else {
    $content = $chapter['data']['content'] ?? null;
    $verses = [];
    if (is_array($content)) {
        collect_verse_texts($content, $verses);
    }
    ksort($verses);
    foreach ($verses as $num => $text) {
        $verses[$num] = trim(preg_replace('/\s+/u', ' ', $text));
    }
    $count = count($verses);
    $verseOne = $verses[1] ?? '';
    $expected = 'In the beginning the Word already existed.';
    if ($count !== 51) {
        fail_line('John 1 verse count', 'parsed ' . $count . ' verses; content type ' . gettype($content));
    } elseif (stripos($verseOne, $expected) !== 0) {
        $preview = function_exists('mb_substr') ? mb_substr($verseOne, 0, 80) : substr($verseOne, 0, 80);
        fail_line('John 1:1 text', 'got "' . $preview . '"');
    } elseif (stripos($verses[23] ?? '', 'LORD') === false) {
        fail_line('John 1:23', 'divine name was not uppercased');
    } else {
        pass_line('John 1 chapter', '51 verses; John 1:1 matches NLT');
    }
}

// 3. Search
$searchQuery = http_build_query([
    'query' => 'Nicodemus',
    'limit' => 10,
    'sort' => 'canonical',
]);
list($status, $body, $err) = api_bible_get('/bibles/' . API_BIBLE_NLT_ID . '/search?' . $searchQuery, $key);
$search = api_bible_json($body);
if ($err || $body === false || $status !== 200 || !is_array($search)) {
    fail_line('search', $err ?: ('HTTP ' . $status . ' ' . substr((string) $body, 0, 180)));
} else {
    $hits = $search['data']['verses'] ?? [];
    $john = null;
    if (is_array($hits)) {
        foreach ($hits as $hit) {
            $ref = (string) ($hit['reference'] ?? '');
            $text = (string) ($hit['text'] ?? '');
            if (stripos($ref, 'John 3:') === 0 && stripos($text, 'Nicodemus') !== false) {
                $john = $ref;
                break;
            }
        }
    }
    if ($john === null) {
        $total = $search['data']['total'] ?? 0;
        fail_line('search', 'no John 3 Nicodemus hit (total ' . $total . ')');
    } else {
        pass_line('search', 'Nicodemus -> ' . $john);
    }
}

if ($failures > 0) {
    echo "FAILED {$failures} check(s)\n";
    exit(1);
}

echo "API.Bible NLT checks passed\n";
exit(0);
