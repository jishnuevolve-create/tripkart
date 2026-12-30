<?php
/**
 * Tripcart enquiry handler (PHP 7.4+ / standard shared hosting).
 *
 * 1. Validates the call-back request.
 * 2. Saves every enquiry to a CSV outside public view (../data/enquiries.csv, blocked by .htaccess)
 *    so no lead is lost even if email delivery fails.
 * 3. Emails the enquiry to TO_EMAIL.
 *
 * For reliable delivery, ask your host for an address on the same domain for FROM_EMAIL
 * (e.g. no-reply@flytripcart.com) and make sure SPF/DKIM are set up.
 */

const TO_EMAIL   = 'info@flytripcart.com';
const FROM_EMAIL = 'no-reply@flytripcart.com';
const ALLOWED_TYPES = ['Flights & tickets', 'Holiday or private trip', 'Hotels & resorts', 'Visa, passport & attestation', 'Corporate travel & conferences', 'Hajj & Umrah', 'Medical tourism', 'Something else'];
const CONTACT_PREFS = ['Call', 'WhatsApp', 'Email'];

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

// Basic rate limit: 5 requests / 10 minutes per IP.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rlFile = sys_get_temp_dir() . '/tripcart_rl_' . md5($ip);
$now = time();
$hits = array_filter(
    is_file($rlFile) ? (array) json_decode((string) file_get_contents($rlFile), true) : [],
    fn($t) => $t > $now - 600
);
if (count($hits) >= 5) {
    respond(429, ['ok' => false, 'message' => 'Too many requests. Please try again later or contact us on WhatsApp.']);
}
$hits[] = $now;
@file_put_contents($rlFile, json_encode(array_values($hits)));

// UTF-8 safe length and cut without the mbstring extension, which some hosts leave off.
function text_len(string $v): int {
    $n = preg_match_all('/./us', $v);
    return $n === false ? strlen($v) : $n;
}
function text_cut(string $v, int $start, int $max): string {
    return preg_match('/^.{0,' . $max . '}/us', $v, $m) ? $m[0] : substr($v, $start, $max);
}

function field(string $key, int $max = 200): string {
    $v = trim((string) ($_POST[$key] ?? ''));
    $v = preg_replace('/[\r\n]+/', ' ', $v) ?? '';
    return text_cut($v, 0, $max);
}

$data = [
    'name'        => field('name', 80),
    'phone'       => field('phone', 25),
    'email'       => field('email', 120),
    'destination' => field('destination', 100),
    'travel_type' => field('travel_type', 60),
    'travel_date' => field('travel_date', 10),
    'travellers'  => field('travellers', 4),
    'contact_pref'=> field('contact_pref', 10),
    'message'     => text_cut(trim((string) ($_POST['message'] ?? '')), 0, 1500),
    'page'        => field('page', 200),
];

$errors = [];
if (text_len($data['name']) < 2) $errors['name'] = 'Please enter your full name.';
if (strlen(preg_replace('/\D/', '', $data['phone'])) < 7 || !preg_match('/^[0-9+()\-\s]+$/', $data['phone'])) $errors['phone'] = 'Please enter a valid phone number.';
if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email address.';
if (!in_array($data['travel_type'], ALLOWED_TYPES, true)) $errors['travel_type'] = 'Please choose how we can help.';
if (!in_array($data['contact_pref'], CONTACT_PREFS, true)) $data['contact_pref'] = 'Call';
if ($data['travellers'] !== '' && (!preg_match('/^[0-9]+$/', $data['travellers']) || (int) $data['travellers'] < 1)) $errors['travellers'] = 'Enter the number of travellers.';
if (text_len($data['destination']) < 2) $errors['destination'] = "Please tell us where you'd like to go.";
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $data['travel_date'])) $errors['travel_date'] = 'Please choose your travel date.';

if ($errors) {
    respond(422, ['ok' => false, 'errors' => $errors]);
}

// 1) Store (never lose a lead)
$dir = dirname(__DIR__) . '/data';
if (!is_dir($dir)) @mkdir($dir, 0750, true);
$csv = $dir . '/enquiries.csv';
$isNew = !is_file($csv);
$saved = false;
if ($fh = @fopen($csv, 'a')) {
    if (flock($fh, LOCK_EX)) {
        if ($isNew) fputcsv($fh, array_merge(['received_at', 'ip'], array_keys($data)), ',', '"', '\\');
        // Prefix cells that could be read as spreadsheet formulas
        $row = array_map(fn($v) => preg_match('/^[=+\-@]/', $v) ? "'" . $v : $v, array_values($data));
        $saved = fputcsv($fh, array_merge([date('c'), $ip], $row), ',', '"', '\\') !== false;
        flock($fh, LOCK_UN);
    }
    fclose($fh);
}

// 2) Email
$subject = 'Call-back request: ' . $data['travel_type'] . ' – ' . $data['name'];
$lines = [
    'New call-back request from flytripcart.com',
    '',
    'Name:          ' . $data['name'],
    'Phone:         ' . $data['phone'],
    'Email:         ' . $data['email'],
    'Request:       ' . $data['travel_type'],
    'Destination:   ' . ($data['destination'] ?: 'Not specified'),
    'Contact by:    ' . $data['contact_pref'],
    'Travel date:   ' . ($data['travel_date'] ?: 'Not specified'),
    'Travellers:    ' . ($data['travellers'] ?: 'Not specified'),
    '',
    'Notes:',
    $data['message'] ?: '—',
    '',
    'WhatsApp: https://wa.me/' . preg_replace('/\D/', '', $data['phone']),
    'Sent from page: ' . $data['page'],
];
$headers = [
    'From: Tripcart Website <' . FROM_EMAIL . '>',
    'Reply-To: ' . $data['name'] . ' <' . $data['email'] . '>',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PHP/' . phpversion(),
];
$mailed = @mail(TO_EMAIL, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\r\n", $lines), implode("\r\n", $headers));

if (!$saved && !$mailed) {
    respond(500, ['ok' => false, 'message' => 'Could not record your request.']);
}

respond(200, ['ok' => true]);
