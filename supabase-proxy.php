<?php
declare(strict_types=1);

header('Cache-Control: no-store');

$configFile = '/var/www/u3622525/data/selah-storage-config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Сервис временно недоступен']);
    exit;
}
$config = require $configFile;
$path = (string) ($_GET['path'] ?? '');

if (!preg_match('#^/(auth/v1/token(?:\?.*)?|rest/v1/[A-Za-z0-9_]+(?:\?.*)?)$#', $path)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Некорректный запрос']);
    exit;
}

$headers = [
    'apikey: ' . $config['supabase_key'],
    'Content-Type: application/json',
];
$authorization = $_SERVER['HTTP_X_SELAH_AUTHORIZATION'] ?? '';
if ($authorization !== '') {
    $headers[] = 'Authorization: ' . $authorization;
}
if (!empty($_SERVER['HTTP_PREFER'])) {
    $headers[] = 'Prefer: ' . $_SERVER['HTTP_PREFER'];
}
if (!empty($_SERVER['HTTP_RANGE'])) {
    $headers[] = 'Range: ' . $_SERVER['HTTP_RANGE'];
}

$curl = curl_init(rtrim($config['supabase_url'], '/') . $path);
curl_setopt_array($curl, [
    CURLOPT_CUSTOMREQUEST => $_SERVER['REQUEST_METHOD'],
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_POSTFIELDS => file_get_contents('php://input'),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HEADER => true,
    CURLOPT_TIMEOUT => 25,
]);
$response = curl_exec($curl);
$status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
$headerSize = (int) curl_getinfo($curl, CURLINFO_HEADER_SIZE);
$error = curl_error($curl);
curl_close($curl);

if ($response === false || $status === 0) {
    http_response_code(502);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Не удалось связаться с общей базой']);
    exit;
}

$responseHeaders = substr($response, 0, $headerSize);
$responseBody = substr($response, $headerSize);
http_response_code($status);
if (preg_match('/^content-type:\s*([^\r\n]+)/mi', $responseHeaders, $match)) {
    header('Content-Type: ' . trim($match[1]));
} else {
    header('Content-Type: application/json; charset=utf-8');
}
if (preg_match('/^content-range:\s*([^\r\n]+)/mi', $responseHeaders, $match)) {
    header('Content-Range: ' . trim($match[1]));
}
echo $responseBody;
