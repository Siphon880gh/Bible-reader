<?php
/**
 * Proxy for the official Crossway ESV API (https://api.esv.org/).
 * Fetches one chapter or a search page at a time — the ESV text is
 * copyrighted and must not be bundled as a local JSON dump.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Use GET.']);
    exit;
}

$action = isset($_GET['action']) ? strtolower(trim((string) $_GET['action'])) : '';
$q = isset($_GET['q']) ? trim((string) $_GET['q']) : '';

if ($action !== 'chapter' && $action !== 'search') {
    http_response_code(400);
    echo json_encode(['error' => 'action must be chapter or search.']);
    exit;
}

if ($q === '' || strlen($q) > 200) {
    http_response_code(400);
    echo json_encode(['error' => 'Provide a short query.']);
    exit;
}

$key = getenv('ESV_API_KEY') ?: '';
$configFile = __DIR__ . '/esv-config.php';
if (is_file($configFile)) {
    $cfg = include $configFile;
    if (is_array($cfg) && !empty($cfg['api_key']) && $cfg['api_key'] !== 'YOUR_ESV_API_KEY') {
        $key = (string) $cfg['api_key'];
    }
}

if ($key === '') {
    http_response_code(503);
    echo json_encode([
        'error' => 'Add your Crossway ESV API key to .env (copy .env.example). Get a free key at https://api.esv.org/',
    ]);
    exit;
}

function esv_chapter_query($q) {
    if (preg_match('/^Psalms\s+(\d+)\s*$/i', $q, $m)) {
        return 'Psalm ' . $m[1];
    }
    return $q;
}

function parse_esv_verses($text) {
    $text = preg_replace('/\s*\(ESV\)\s*$/u', '', trim((string) $text));
    if ($text === '') {
        return [];
    }
    if (!preg_match_all('/\[(\d+)\]\s*/u', $text, $matches, PREG_OFFSET_CAPTURE)) {
        $clean = trim(preg_replace('/\s+/u', ' ', $text));
        return $clean === '' ? [] : [$clean];
    }
    $mapped = [];
    $max = 0;
    $count = count($matches[0]);
    for ($i = 0; $i < $count; $i++) {
        $num = (int) $matches[1][$i][0];
        if ($num > $max) {
            $max = $num;
        }
        $start = $matches[0][$i][1] + strlen($matches[0][$i][0]);
        $end = ($i + 1 < $count) ? $matches[0][$i + 1][1] : strlen($text);
        $mapped[$num] = trim(preg_replace('/\s+/u', ' ', substr($text, $start, $end - $start)));
    }
    $verses = [];
    for ($i = 1; $i <= $max; $i++) {
        $verses[] = isset($mapped[$i]) ? $mapped[$i] : '';
    }
    return $verses;
}

function esv_request($url, $key) {
    $headers = [
        'Authorization: Token ' . $key,
        'Accept: application/json',
    ];
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => $headers,
        ]);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        return [$status, $body, $err];
    }
    $context = stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => implode("\r\n", $headers),
            'timeout' => 20,
            'ignore_errors' => true,
        ],
    ]);
    $body = @file_get_contents($url, false, $context);
    $status = 0;
    if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
        $status = (int) $m[1];
    }
    return [$status, $body, $body === false ? 'request failed' : ''];
}

if ($action === 'chapter') {
    $query = esv_chapter_query($q);
    $params = http_build_query([
        'q' => $query,
        'include-passage-references' => 'false',
        'include-verse-numbers' => 'true',
        'include-first-verse-numbers' => 'true',
        'include-footnotes' => 'false',
        'include-footnote-body' => 'false',
        'include-headings' => 'false',
        'include-short-copyright' => 'false',
        'include-copyright' => 'false',
        'include-selahs' => 'true',
        'indent-poetry' => 'false',
        'indent-paragraphs' => '0',
        'line-length' => '0',
    ]);
    $url = 'https://api.esv.org/v3/passage/text/?' . $params;
} else {
    $page = isset($_GET['page']) ? (int) $_GET['page'] : 1;
    if ($page < 1) {
        $page = 1;
    }
    $params = http_build_query([
        'q' => $q,
        'page-size' => 50,
        'page' => $page,
    ]);
    $url = 'https://api.esv.org/v3/passage/search/?' . $params;
}

list($status, $body, $err) = esv_request($url, $key);

if ($body === false || $err) {
    http_response_code(502);
    echo json_encode(['error' => 'Could not reach the ESV API.']);
    exit;
}

$payload = json_decode($body, true);
if (!is_array($payload)) {
    http_response_code(502);
    echo json_encode(['error' => 'The ESV API returned an unexpected response.']);
    exit;
}

if ($status < 200 || $status >= 300) {
    http_response_code($status >= 400 ? $status : 502);
    $detail = isset($payload['detail']) ? $payload['detail'] : 'ESV API request failed.';
    echo json_encode(['error' => $detail]);
    exit;
}

if ($action === 'chapter') {
    $text = '';
    if (!empty($payload['passages']) && is_array($payload['passages'])) {
        $text = implode("\n", $payload['passages']);
    }
    echo json_encode([
        'canonical' => isset($payload['canonical']) ? $payload['canonical'] : $q,
        'verses' => parse_esv_verses($text),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode([
    'page' => isset($payload['page']) ? $payload['page'] : 1,
    'total_results' => isset($payload['total_results']) ? $payload['total_results'] : 0,
    'total_pages' => isset($payload['total_pages']) ? $payload['total_pages'] : 1,
    'results' => isset($payload['results']) && is_array($payload['results']) ? $payload['results'] : [],
], JSON_UNESCAPED_UNICODE);
