<?php
/**
 * Tripcart suggestions handler (PHP 7.4+ / standard shared hosting).
 *
 * Customers' suggestions from the "Tell Ashraf directly" section go to the founder.
 * 1. Validates the note (a message is required; name and contact are optional).
 * 2. Saves it to ../data/feedback.csv (blocked from public view by .htaccess).
 * 3. Emails it to TO_EMAIL.
 */

const TO_EMAIL   = 'ashraf@flytripcart.com';
const FROM_EMAIL = 'no-reply@flytripcart.com';
const TOPICS     = ['Suggestion', 'Compliment', 'Something to improve', 'Other'];

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['ok' => false, 'message' => 'Method not allowed']);
}

// Honeypot: bots fill hidden fields. Pretend success.
if (!empty($_POST['company_website'])) {
    respond(200, ['ok' => true]);
}

// Basic rate limit: 5 notes / 10 minutes per IP.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rlFile = sys_get_temp_dir() . '/tripcart_fb_' . md5($ip);
$now = time();
$hits = array_filter(
    is_file($rlFile) ? (array) json_decode((string) file_get_contents($rlFile), true) : [],
    fn($t) => $t > $now - 600
);
if (count($hits) >= 5) {
    respond(429, ['ok' => false, 'message' => 'Too many notes. Please try again later or email ' . TO_EMAIL . '.']);
}
$hits[] = $now;
@file_put_contents($rlFile, json_encode(array_values($hits)));

function field(string $key, int $max = 200): string {
    $v = trim((string) ($_POST[$key] ?? ''));
    $v = preg_replace('/[\r\n]+/', ' ', $v) ?? '';
    return mb_substr($v, 0, $max);
}

$data = [
    'topic'   => field('topic', 40),
    'name'    => field('name', 80),
    'contact' => field('contact', 120),
    'message' => mb_substr(trim((string) ($_POST['message'] ?? '')), 0, 2000),
    'page'    => field('page', 200),
];

$errors = [];
if (!in_array($data['topic'], TOPICS, true)) $data['topic'] = 'Suggestion';
if (mb_strlen($data['message']) < 10) $errors['message'] = 'Please write at least a sentence (10 characters).';
$isEmail = (bool) filter_var($data['contact'], FILTER_VALIDATE_EMAIL);
$isPhone = preg_match('/^[0-9+()\-\s]+$/', $data['contact']) && strlen(preg_replace('/\D/', '', $data['contact'])) >= 7;
if ($data['contact'] !== '' && !$isEmail && !$isPhone) $errors['contact'] = 'Enter a valid phone number or email, or leave it blank.';

if ($errors) {
    respond(422, ['ok' => false, 'errors' => $errors]);
}

// 1) Store
$dir = dirname(__DIR__) . '/data';
if (!is_dir($dir)) @mkdir($dir, 0750, true);
$csv = $dir . '/feedback.csv';
$isNew = !is_file($csv);
$saved = false;
if ($fh = @fopen($csv, 'a')) {
    if (flock($fh, LOCK_EX)) {
        if ($isNew) fputcsv($fh, array_merge(['received_at', 'ip'], array_keys($data)));
        $row = array_map(fn($v) => preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v, array_values($data));
        $saved = fputcsv($fh, array_merge([date('c'), $ip], $row)) !== false;
        flock($fh, LOCK_UN);
    }
    fclose($fh);
}

// 2) Email
$subject = 'Website suggestion: ' . $data['topic'] . ($data['name'] !== '' ? ' – ' . $data['name'] : '');
$lines = [
    'New note from the suggestions form on flytripcart.com',
    '',
    'Topic:    ' . $data['topic'],
    'Name:     ' . ($data['name'] ?: 'Not given'),
    'Contact:  ' . ($data['contact'] ?: 'Not given'),
    '',
    'Message:',
    $data['message'],
    '',
    'Sent from page: ' . $data['page'],
];
$headers = [
    'From: Tripcart Website <' . FROM_EMAIL . '>',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PHP/' . phpversion(),
];
if ($isEmail) $headers[] = 'Reply-To: ' . ($data['name'] !== '' ? $data['name'] . ' ' : '') . '<' . $data['contact'] . '>';
$mailed = @mail(TO_EMAIL, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\r\n", $lines), implode("\r\n", $headers));

if (!$saved && !$mailed) {
    respond(500, ['ok' => false, 'message' => 'Could not record your note.']);
}

respond(200, ['ok' => true]);
