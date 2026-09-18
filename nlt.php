<?php
/**
 * Proxy for the official Tyndale NLT API (https://api.nlt.to/).
 * Fetches one chapter or a search page at a time — the NLT text is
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

$key = getenv('NLT_API_KEY') ?: '';
$configFile = __DIR__ . '/nlt-config.php';
if (is_file($configFile)) {
    $cfg = include $configFile;
    if (is_array($cfg) && !empty($cfg['api_key']) && $cfg['api_key'] !== 'YOUR_NLT_API_KEY') {
        $key = (string) $cfg['api_key'];
    }
}

if ($key === '') {
    $key = 'TEST';
}

function nlt_chapter_query($q) {
    $q = trim(preg_replace('/\s+/u', ' ', (string) $q));
    if (preg_match('/^(.*?)\s+(\d+)$/u', $q, $m)) {
        $book = $m[1];
        $ch = $m[2];
        if (strcasecmp($book, 'Song of Solomon') === 0) {
            $book = 'Song of Songs';
        }
        return $book . '.' . $ch;
    }
    return $q;
}

function nlt_strip_nodes($xpath, $ctx, $query) {
    $nodes = $xpath->query($query, $ctx);
    if ($nodes === false) {
        return;
    }
    $remove = [];
    foreach ($nodes as $node) {
        $remove[] = $node;
    }
    foreach ($remove as $node) {
        if ($node->parentNode) {
            $node->parentNode->removeChild($node);
        }
    }
}

function nlt_class_query($class) {
    return './/*[contains(concat(" ", normalize-space(@class), " "), " ' . $class . ' ")]';
}

function parse_nlt_verses($html) {
    $html = (string) $html;
    if (trim($html) === '') {
        return [];
    }
    libxml_use_internal_errors(true);
    $dom = new DOMDocument();
    $dom->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NOERROR | LIBXML_NOWARNING);
    $xpath = new DOMXPath($dom);
    $mapped = [];
    $max = 0;
    foreach ($xpath->query('//verse_export') as $node) {
        $vn = (int) $node->getAttribute('vn');
        if ($vn < 1) {
            continue;
        }
        foreach ($xpath->query(nlt_class_query('sc'), $node) as $sc) {
            $raw = $sc->textContent;
            $sc->textContent = function_exists('mb_strtoupper')
                ? mb_strtoupper($raw, 'UTF-8')
                : strtoupper($raw);
        }
        nlt_strip_nodes($xpath, $node, nlt_class_query('tn'));
        nlt_strip_nodes($xpath, $node, nlt_class_query('a-tn'));
        nlt_strip_nodes($xpath, $node, './/h2 | .//h3 | .//h4 | .//p[contains(@class, "psa-title")]');
        nlt_strip_nodes($xpath, $node, nlt_class_query('vn'));
        $text = trim(preg_replace('/\s+/u', ' ', $node->textContent));
        $mapped[$vn] = $text;
        if ($vn > $max) {
            $max = $vn;
        }
    }
    $verses = [];
    for ($i = 1; $i <= $max; $i++) {
        $verses[] = isset($mapped[$i]) ? $mapped[$i] : '';
    }
    return $verses;
}

function nlt_book_name_from_abbrev($abbrev) {
    static $map = [
        'Gen' => 'Genesis',
        'Exod' => 'Exodus',
        'Exo' => 'Exodus',
        'Lev' => 'Leviticus',
        'Num' => 'Numbers',
        'Deut' => 'Deuteronomy',
        'Josh' => 'Joshua',
        'Judg' => 'Judges',
        'Ruth' => 'Ruth',
        '1Sam' => '1 Samuel',
        '2Sam' => '2 Samuel',
        '1Kgs' => '1 Kings',
        '2Kgs' => '2 Kings',
        '1Chr' => '1 Chronicles',
        '2Chr' => '2 Chronicles',
        'Ezra' => 'Ezra',
        'Neh' => 'Nehemiah',
        'Esth' => 'Esther',
        'Job' => 'Job',
        'Ps' => 'Psalms',
        'Psa' => 'Psalms',
        'Pr' => 'Proverbs',
        'Prov' => 'Proverbs',
        'Eccl' => 'Ecclesiastes',
        'Eccles' => 'Ecclesiastes',
        'Song' => 'Song of Solomon',
        'Sg' => 'Song of Solomon',
        'Isa' => 'Isaiah',
        'Jer' => 'Jeremiah',
        'Lam' => 'Lamentations',
        'Ezek' => 'Ezekiel',
        'Dan' => 'Daniel',
        'Hos' => 'Hosea',
        'Joel' => 'Joel',
        'Amos' => 'Amos',
        'Obad' => 'Obadiah',
        'Jonah' => 'Jonah',
        'Mic' => 'Micah',
        'Nah' => 'Nahum',
        'Hab' => 'Habakkuk',
        'Zeph' => 'Zephaniah',
        'Hag' => 'Haggai',
        'Zech' => 'Zechariah',
        'Mal' => 'Malachi',
        'Matt' => 'Matthew',
        'Mark' => 'Mark',
        'Luke' => 'Luke',
        'John' => 'John',
        'Acts' => 'Acts',
        'Rom' => 'Romans',
        '1Cor' => '1 Corinthians',
        '2Cor' => '2 Corinthians',
        'Gal' => 'Galatians',
        'Eph' => 'Ephesians',
        'Phil' => 'Philippians',
        'Col' => 'Colossians',
        '1Thes' => '1 Thessalonians',
        '1Thess' => '1 Thessalonians',
        '2Thes' => '2 Thessalonians',
        '2Thess' => '2 Thessalonians',
        '1Tim' => '1 Timothy',
        '2Tim' => '2 Timothy',
        'Titus' => 'Titus',
        'Phlm' => 'Philemon',
        'Heb' => 'Hebrews',
        'Jas' => 'James',
        '1Pet' => '1 Peter',
        '2Pet' => '2 Peter',
        '1Jn' => '1 John',
        '1John' => '1 John',
        '2Jn' => '2 John',
        '2John' => '2 John',
        '3Jn' => '3 John',
        '3John' => '3 John',
        'Jude' => 'Jude',
        'Rev' => 'Revelation',
    ];
    return isset($map[$abbrev]) ? $map[$abbrev] : $abbrev;
}

function nlt_parse_search_ref($ref) {
    if (!preg_match('/^((?:[1-3])?[A-Za-z]+)\.(\d+)\.(\d+)$/', trim((string) $ref), $m)) {
        return null;
    }
    return [
        'bookName' => nlt_book_name_from_abbrev($m[1]),
        'chapterIndex' => ((int) $m[2]) - 1,
        'verseIndex' => ((int) $m[3]) - 1,
        'reference' => nlt_book_name_from_abbrev($m[1]) . ' ' . $m[2] . ':' . $m[3],
    ];
}

function nlt_clean_search_text($text) {
    $text = trim(preg_replace('/\s+/u', ' ', (string) $text));
    $text = preg_replace('/\*\d+:\d+[a-z]?\s[^.]*\./u', '', $text);
    $text = preg_replace('/\s+/u', ' ', $text);
    return trim($text);
}

function parse_nlt_search($html) {
    $html = (string) $html;
    if (trim($html) === '') {
        return [];
    }
    libxml_use_internal_errors(true);
    $dom = new DOMDocument();
    $dom->loadHTML('<?xml encoding="UTF-8">' . $html, LIBXML_NOERROR | LIBXML_NOWARNING);
    $xpath = new DOMXPath($dom);
    $results = [];
    foreach ($xpath->query('//tr') as $tr) {
        $tds = $tr->getElementsByTagName('td');
        if ($tds->length < 2) {
            continue;
        }
        $ref = trim($tds->item(0)->textContent);
        $parsed = nlt_parse_search_ref($ref);
        $content = nlt_clean_search_text($tds->item(1)->textContent);
        if ($content === '') {
            continue;
        }
        $results[] = [
            'reference' => $parsed ? $parsed['reference'] : $ref,
            'content' => $content,
            'bookName' => $parsed ? $parsed['bookName'] : $ref,
            'chapterIndex' => $parsed ? $parsed['chapterIndex'] : 0,
            'verseIndex' => $parsed ? $parsed['verseIndex'] : 0,
        ];
        if (count($results) >= 50) {
            break;
        }
    }
    return $results;
}

function nlt_request($url) {
    $headers = [
        'Accept: text/html,application/xhtml+xml',
        'User-Agent: Mozilla/5.0 (compatible; BibleApp/1.0; NLT proxy)',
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
    $query = nlt_chapter_query($q);
    $url = 'https://api.nlt.to/api/passages?' . http_build_query([
        'ref' => $query,
        'version' => 'NLT',
        'key' => $key,
    ]);
} else {
    $url = 'https://api.nlt.to/api/search?' . http_build_query([
        'text' => $q,
        'version' => 'NLT',
        'key' => $key,
    ]);
}

list($status, $body, $err) = nlt_request($url);

if ($body === false || $err) {
    http_response_code(502);
    echo json_encode(['error' => 'Could not reach the NLT API.']);
    exit;
}

if ($status < 200 || $status >= 300) {
    http_response_code($status >= 400 ? $status : 502);
    echo json_encode(['error' => 'NLT API request failed.']);
    exit;
}

if (stripos($body, 'verse_export') === false && $action === 'chapter') {
    http_response_code(502);
    echo json_encode(['error' => 'The NLT API returned an unexpected response.']);
    exit;
}

if ($action === 'chapter') {
    $verses = parse_nlt_verses($body);
    if (!$verses) {
        http_response_code(502);
        echo json_encode(['error' => 'Could not read this NLT chapter.']);
        exit;
    }
    echo json_encode([
        'canonical' => $q,
        'verses' => $verses,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$results = parse_nlt_search($body);
echo json_encode([
    'page' => 1,
    'total_results' => count($results),
    'total_pages' => 1,
    'results' => array_map(function ($hit) {
        return [
            'reference' => $hit['reference'],
            'content' => $hit['content'],
        ];
    }, $results),
], JSON_UNESCAPED_UNICODE);
