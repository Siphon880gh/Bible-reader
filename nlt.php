<?php
/**
 * Proxy for the New Living Translation on API.Bible (https://rest.api.bible).
 * Fetches one chapter or a search page at a time — the NLT text is
 * copyrighted and must not be bundled as a local JSON dump.
 *
 * Bible id: d6e14a625393b4da-01 (New Living Translation).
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

$key = getenv('API_BIBLE_KEY') ?: '';
$configFile = __DIR__ . '/nlt-config.php';
if (is_file($configFile)) {
    $cfg = include $configFile;
    if (is_array($cfg) && !empty($cfg['api_bible_key'])) {
        $key = (string) $cfg['api_bible_key'];
    }
}

if ($key === '') {
    http_response_code(503);
    echo json_encode([
        'error' => 'Add API_BIBLE_KEY to .env. Create a key at https://scripture.api.bible/',
    ]);
    exit;
}

const NLT_BIBLE_ID = 'd6e14a625393b4da-01';
const NLT_API_BASE = 'https://rest.api.bible/v1';

function nlt_book_ids() {
    return [
        'Genesis' => 'GEN',
        'Exodus' => 'EXO',
        'Leviticus' => 'LEV',
        'Numbers' => 'NUM',
        'Deuteronomy' => 'DEU',
        'Joshua' => 'JOS',
        'Judges' => 'JDG',
        'Ruth' => 'RUT',
        '1 Samuel' => '1SA',
        '2 Samuel' => '2SA',
        '1 Kings' => '1KI',
        '2 Kings' => '2KI',
        '1 Chronicles' => '1CH',
        '2 Chronicles' => '2CH',
        'Ezra' => 'EZR',
        'Nehemiah' => 'NEH',
        'Esther' => 'EST',
        'Job' => 'JOB',
        'Psalm' => 'PSA',
        'Psalms' => 'PSA',
        'Proverbs' => 'PRO',
        'Ecclesiastes' => 'ECC',
        'Song of Solomon' => 'SNG',
        'Song of Songs' => 'SNG',
        'Isaiah' => 'ISA',
        'Jeremiah' => 'JER',
        'Lamentations' => 'LAM',
        'Ezekiel' => 'EZK',
        'Daniel' => 'DAN',
        'Hosea' => 'HOS',
        'Joel' => 'JOL',
        'Amos' => 'AMO',
        'Obadiah' => 'OBA',
        'Jonah' => 'JON',
        'Micah' => 'MIC',
        'Nahum' => 'NAM',
        'Habakkuk' => 'HAB',
        'Zephaniah' => 'ZEP',
        'Haggai' => 'HAG',
        'Zechariah' => 'ZEC',
        'Malachi' => 'MAL',
        'Matthew' => 'MAT',
        'Mark' => 'MRK',
        'Luke' => 'LUK',
        'John' => 'JHN',
        'Acts' => 'ACT',
        'Acts of the Apostles' => 'ACT',
        'Romans' => 'ROM',
        '1 Corinthians' => '1CO',
        '2 Corinthians' => '2CO',
        'Galatians' => 'GAL',
        'Ephesians' => 'EPH',
        'Philippians' => 'PHP',
        'Colossians' => 'COL',
        '1 Thessalonians' => '1TH',
        '2 Thessalonians' => '2TH',
        '1 Timothy' => '1TI',
        '2 Timothy' => '2TI',
        'Titus' => 'TIT',
        'Philemon' => 'PHM',
        'Hebrews' => 'HEB',
        'James' => 'JAS',
        '1 Peter' => '1PE',
        '2 Peter' => '2PE',
        '1 John' => '1JN',
        '2 John' => '2JN',
        '3 John' => '3JN',
        'Jude' => 'JUD',
        'Revelation' => 'REV',
    ];
}

function nlt_chapter_id($q) {
    $q = trim(preg_replace('/\s+/u', ' ', (string) $q));
    if (!preg_match('/^(.*)\s+(\d+)$/u', $q, $m)) {
        return null;
    }
    $chapter = (int) $m[2];
    if ($chapter < 1) {
        return null;
    }
    foreach (nlt_book_ids() as $name => $id) {
        if (strcasecmp($name, $m[1]) === 0) {
            return $id . '.' . $chapter;
        }
    }
    return null;
}

function nlt_app_reference($reference) {
    $reference = trim(preg_replace('/\s+/u', ' ', (string) $reference));
    $reference = preg_replace('/^Acts of the Apostles\b/u', 'Acts', $reference);
    $reference = preg_replace('/^Song of Songs\b/u', 'Song of Solomon', $reference);
    $reference = preg_replace('/^Psalm\b/u', 'Psalms', $reference);
    return $reference;
}

function nlt_collect_verses($node, array &$verses, $upper = false) {
    if (!is_array($node)) {
        return;
    }
    $isList = $node === [] || array_keys($node) === range(0, count($node) - 1);
    if ($isList) {
        foreach ($node as $child) {
            nlt_collect_verses($child, $verses, $upper);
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
            $text = $node['text'];
            if ($nextUpper) {
                $text = function_exists('mb_strtoupper') ? mb_strtoupper($text, 'UTF-8') : strtoupper($text);
            }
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
        nlt_collect_verses($child, $verses, $nextUpper);
    }
}

function nlt_verses_from_chapter($data) {
    $mapped = [];
    nlt_collect_verses($data['content'] ?? [], $mapped);
    $max = 0;
    foreach (array_keys($mapped) as $num) {
        if ($num > $max) {
            $max = $num;
        }
    }
    $expected = (int) ($data['verseCount'] ?? 0);
    if ($expected > $max) {
        $max = $expected;
    }
    $verses = [];
    for ($i = 1; $i <= $max; $i++) {
        $text = isset($mapped[$i]) ? $mapped[$i] : '';
        $verses[] = trim(preg_replace('/\s+/u', ' ', $text));
    }
    return $verses;
}

function nlt_request($url, $key) {
    $headers = [
        'api-key: ' . $key,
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

function nlt_fail_message($payload, $fallback) {
    if (is_array($payload)) {
        if (isset($payload['message']) && is_string($payload['message']) && $payload['message'] !== '') {
            return $payload['message'];
        }
        if (isset($payload['error']) && is_string($payload['error']) && $payload['error'] !== '') {
            return $payload['error'];
        }
        if (isset($payload['error']['message']) && is_string($payload['error']['message'])) {
            return $payload['error']['message'];
        }
    }
    return $fallback;
}

if ($action === 'chapter') {
    $chapterId = nlt_chapter_id($q);
    if ($chapterId === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Could not find that chapter.']);
        exit;
    }
    $params = http_build_query([
        'content-type' => 'json',
        'include-notes' => 'false',
        'include-titles' => 'false',
        'include-chapter-numbers' => 'false',
        'include-verse-numbers' => 'false',
        'include-verse-spans' => 'false',
    ]);
    $url = NLT_API_BASE . '/bibles/' . NLT_BIBLE_ID . '/chapters/' . rawurlencode($chapterId) . '?' . $params;
} else {
    $params = http_build_query([
        'query' => $q,
        'limit' => 50,
        'sort' => 'canonical',
    ]);
    $url = NLT_API_BASE . '/bibles/' . NLT_BIBLE_ID . '/search?' . $params;
}

list($status, $body, $err) = nlt_request($url, $key);

if ($body === false || $err) {
    http_response_code(502);
    echo json_encode(['error' => 'Could not reach API.Bible.']);
    exit;
}

$payload = json_decode($body, true);
if (!is_array($payload)) {
    http_response_code(502);
    echo json_encode(['error' => 'API.Bible returned an unexpected response.']);
    exit;
}

if ($status < 200 || $status >= 300) {
    http_response_code($status >= 400 ? $status : 502);
    echo json_encode(['error' => nlt_fail_message($payload, 'API.Bible request failed.')]);
    exit;
}

$data = isset($payload['data']) && is_array($payload['data']) ? $payload['data'] : [];

if ($action === 'chapter') {
    $verses = nlt_verses_from_chapter($data);
    if (!$verses) {
        http_response_code(502);
        echo json_encode(['error' => 'Could not read this NLT chapter.']);
        exit;
    }
    echo json_encode([
        'canonical' => nlt_app_reference(isset($data['reference']) && $data['reference'] !== '' ? $data['reference'] : $q),
        'verses' => $verses,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$hits = isset($data['verses']) && is_array($data['verses']) ? $data['verses'] : [];
$results = [];
foreach ($hits as $hit) {
    if (!is_array($hit)) {
        continue;
    }
    $content = trim(preg_replace('/\s+/u', ' ', (string) ($hit['text'] ?? '')));
    if ($content === '') {
        continue;
    }
    $results[] = [
        'reference' => nlt_app_reference((string) ($hit['reference'] ?? '')),
        'content' => $content,
    ];
}

$total = isset($data['total']) ? (int) $data['total'] : count($results);
$limit = isset($data['limit']) ? (int) $data['limit'] : 50;
if ($limit < 1) {
    $limit = 50;
}

echo json_encode([
    'page' => 1,
    'total_results' => $total,
    'total_pages' => (int) max(1, ceil($total / $limit)),
    'results' => $results,
], JSON_UNESCAPED_UNICODE);
