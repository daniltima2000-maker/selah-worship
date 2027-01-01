<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$configFile = '/var/www/u3622525/data/selah-storage-config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    echo json_encode(['error' => 'Хранилище пока не настроено']);
    exit;
}
$config = require $configFile;
$authorization = $_SERVER['HTTP_X_SELAH_AUTHORIZATION'] ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? '');
if (!preg_match('/^Bearer\s+(.+)$/i', $authorization, $match)) {
    http_response_code(401);
    echo json_encode(['error' => 'Требуется авторизация']);
    exit;
}

$curl = curl_init($config['supabase_url'] . '/auth/v1/user');
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ['apikey: ' . $config['supabase_key'], 'Authorization: Bearer ' . $match[1]],
    CURLOPT_TIMEOUT => 10,
]);
$userJson = curl_exec($curl);
$userStatus = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);
if ($userStatus !== 200 || !$userJson) {
    http_response_code(401);
    echo json_encode(['error' => 'Сессия истекла']);
    exit;
}
$user = json_decode((string) $userJson, true) ?: [];

$body = json_decode((string) file_get_contents('php://input'), true) ?: [];
$action = (string) ($body['action'] ?? '');
$method = ['sign-upload' => 'PUT', 'sign-download' => 'GET', 'sign-delete' => 'DELETE', 'configure-cors' => 'PUT'][$action] ?? '';
if (!$method) {
    http_response_code(400);
    echo json_encode(['error' => 'Неизвестное действие']);
    exit;
}

if ($action === 'configure-cors') {
    $key = '';
} elseif ($action === 'sign-upload') {
    $songId = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($body['songId'] ?? ''));
    $extension = strtolower(pathinfo((string) ($body['filename'] ?? ''), PATHINFO_EXTENSION));
    if (!$songId || !in_array($extension, ['mp3', 'wav'], true)) {
        http_response_code(400);
        echo json_encode(['error' => 'Поддерживаются только MP3 и WAV']);
        exit;
    }
    $key = 'songs/' . $songId . '/' . bin2hex(random_bytes(16)) . '.' . $extension;
} else {
    $key = ltrim((string) ($body['key'] ?? ''), '/');
    if (!$key || !str_starts_with($key, 'songs/') || str_contains($key, '..')) {
        http_response_code(400);
        echo json_encode(['error' => 'Некорректный ключ файла']);
        exit;
    }
}

function awsEncodePath(string $value): string {
    return implode('/', array_map('rawurlencode', explode('/', $value)));
}
function hmac(string $key, string $data): string {
    return hash_hmac('sha256', $data, $key, true);
}
function presign(array $config, string $method, string $key, int $expires, array $extraQuery = []): string {
    $host = 'storage.yandexcloud.net';
    $region = 'ru-central1';
    $service = 's3';
    $now = gmdate('Ymd\THis\Z');
    $date = substr($now, 0, 8);
    $scope = $date . '/' . $region . '/' . $service . '/aws4_request';
    $uri = '/' . rawurlencode($config['bucket']) . ($key !== '' ? '/' . awsEncodePath($key) : '');
    $query = [
        'X-Amz-Algorithm' => 'AWS4-HMAC-SHA256',
        'X-Amz-Credential' => $config['access_key'] . '/' . $scope,
        'X-Amz-Date' => $now,
        'X-Amz-Expires' => (string) $expires,
        'X-Amz-SignedHeaders' => 'host',
    ] + $extraQuery;
    ksort($query);
    $canonicalQuery = http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    $canonicalRequest = $method . "\n" . $uri . "\n" . $canonicalQuery . "\nhost:" . $host . "\n\nhost\nUNSIGNED-PAYLOAD";
    $stringToSign = "AWS4-HMAC-SHA256\n" . $now . "\n" . $scope . "\n" . hash('sha256', $canonicalRequest);
    $dateKey = hmac('AWS4' . $config['secret_key'], $date);
    $regionKey = hmac($dateKey, $region);
    $serviceKey = hmac($regionKey, $service);
    $signingKey = hmac($serviceKey, 'aws4_request');
    $signature = hash_hmac('sha256', $stringToSign, $signingKey);
    return 'https://' . $host . $uri . '?' . $canonicalQuery . '&X-Amz-Signature=' . $signature;
}

if ($action === 'configure-cors') {
    $email = strtolower((string) ($user['email'] ?? ''));
    if (!in_array($email, ['danil@selah.team', 'pavel@selah.team'], true)) {
        http_response_code(403);
        echo json_encode(['error' => 'Недостаточно прав']);
        exit;
    }
    $xml = '<CORSConfiguration><CORSRule><AllowedOrigin>https://selahworship.ru</AllowedOrigin><AllowedOrigin>https://www.selahworship.ru</AllowedOrigin><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>DELETE</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>';
    $corsCurl = curl_init(presign($config, 'PUT', '', 900, ['cors' => '']));
    curl_setopt_array($corsCurl, [CURLOPT_CUSTOMREQUEST => 'PUT', CURLOPT_POSTFIELDS => $xml, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20]);
    $corsBody = curl_exec($corsCurl);
    $corsStatus = (int) curl_getinfo($corsCurl, CURLINFO_HTTP_CODE);
    curl_close($corsCurl);
    if ($corsStatus < 200 || $corsStatus >= 300) {
        http_response_code(502);
        echo json_encode(['error' => 'Не удалось настроить CORS', 'status' => $corsStatus]);
        exit;
    }
    echo json_encode(['ok' => true]);
    exit;
}

if ($action === 'sign-upload') {
    $corsMarker = '/var/www/u3622525/data/.selah-storage-cors-configured';
    if (!is_file($corsMarker)) {
        $xml = '<CORSConfiguration><CORSRule><AllowedOrigin>https://selahworship.ru</AllowedOrigin><AllowedOrigin>https://www.selahworship.ru</AllowedOrigin><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>DELETE</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3600</MaxAgeSeconds></CORSRule></CORSConfiguration>';
        $corsCurl = curl_init(presign($config, 'PUT', '', 900, ['cors' => '']));
        curl_setopt_array($corsCurl, [CURLOPT_CUSTOMREQUEST => 'PUT', CURLOPT_POSTFIELDS => $xml, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20]);
        curl_exec($corsCurl);
        $corsStatus = (int) curl_getinfo($corsCurl, CURLINFO_HTTP_CODE);
        curl_close($corsCurl);
        if ($corsStatus >= 200 && $corsStatus < 300) {
            @touch($corsMarker);
            @chmod($corsMarker, 0600);
        }
    }
}

echo json_encode(['url' => presign($config, $method, $key, $action === 'sign-download' ? 3600 : 900), 'key' => $key], JSON_UNESCAPED_SLASHES);
