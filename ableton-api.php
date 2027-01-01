<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$configFile = '/var/www/u3622525/data/selah-storage-config.php';
if (!is_file($configFile)) {
    http_response_code(503);
    echo json_encode(['error' => 'Сервис временно недоступен']);
    exit;
}
$config = require $configFile;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    http_response_code(410);
    echo json_encode(['error' => 'Bridge v6 отключён. Установите Bridge v7.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не поддерживается']);
    exit;
}

$authorization = $_SERVER['HTTP_X_SELAH_AUTHORIZATION'] ?? '';
if (!preg_match('/^Bearer\s+(.+)$/i', $authorization, $match)) {
    http_response_code(401);
    echo json_encode(['error' => 'Требуется вход']);
    exit;
}

$curl = curl_init(rtrim($config['supabase_url'], '/') . '/auth/v1/user');
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . $config['supabase_key'],
        'Authorization: Bearer ' . $match[1],
    ],
]);
$response = curl_exec($curl);
$status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);
$user = is_string($response) ? json_decode($response, true) : null;
$email = strtolower((string) ($user['email'] ?? ''));
if ($status !== 200 || !in_array($email, ['danil@selah.team', 'pavel@selah.team', 'ivan@selah.team'], true)) {
    http_response_code(403);
    echo json_encode(['error' => 'Нет доступа к управлению плейбэком']);
    exit;
}

$body = json_decode((string) file_get_contents('php://input'), true);
$action = is_array($body) ? (string) ($body['action'] ?? '') : '';
if (!in_array($action, ['abletonSong', 'abletonStop'], true)) {
    http_response_code(400);
    echo json_encode(['error' => 'Неизвестная команда']);
    exit;
}
$song = $body['song'] ?? null;
if ($action === 'abletonSong' && (!is_int($song) || $song < 1 || $song > 9)) {
    http_response_code(400);
    echo json_encode(['error' => 'Номер песни должен быть от 1 до 9']);
    exit;
}
$event = $action === 'abletonStop' ? 'ableton_stop' : 'ableton_song';
$bytes = random_bytes(16);
$bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
$bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
$hex = bin2hex($bytes);
$command = substr($hex,0,8).'-'.substr($hex,8,4).'-'.substr($hex,12,4).'-'.substr($hex,16,4).'-'.substr($hex,20);
$payload = ['command' => $command, 'sentAt' => (int)floor(microtime(true) * 1000), 'sender' => $email];
if ($action === 'abletonSong') $payload['song'] = $song;
$broadcast = curl_init(rtrim($config['supabase_url'], '/') . '/realtime/v1/api/broadcast/selah-ableton/events/' . $event);
curl_setopt_array($broadcast, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => [
        'apikey: ' . $config['supabase_key'],
        'Authorization: Bearer ' . $match[1],
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode($payload),
]);
curl_exec($broadcast);
$broadcastStatus = (int) curl_getinfo($broadcast, CURLINFO_HTTP_CODE);
curl_close($broadcast);
if ($broadcastStatus < 200 || $broadcastStatus >= 300) {
    http_response_code(502);
    echo json_encode(['error' => 'Не удалось передать событие']);
    exit;
}
echo json_encode(['ok' => true, 'command' => $command, 'event' => $event, 'transport' => 'realtime']);
