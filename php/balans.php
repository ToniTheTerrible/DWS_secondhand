<?php
// ============================================================
// balans.php - Dohvaćanje balansa prijavljenog korisnika
// ============================================================

session_start();
require_once 'konekcija.php';

header('Content-Type: application/json');

// Provjeri da li je korisnik prijavljen
if (empty($_SESSION['prijavljen'])) {
    echo json_encode(['uspjeh' => false, 'poruka' => 'Morate biti prijavljeni.']);
    exit;
}

$korisnikId = $_SESSION['korisnik_id'];

// Dohvati balans iz baze za prijavljenog korisnika
$stmt = $pdo->prepare("SELECT balans, ime, prezime FROM korisnici WHERE id = ?");
$stmt->execute([$korisnikId]);
$korisnik = $stmt->fetch();

if ($korisnik) {
    echo json_encode([
        'uspjeh' => true,
        'balans' => number_format($korisnik['balans'], 2),
        'ime'    => $korisnik['ime'] . ' ' . $korisnik['prezime']
    ]);
} else {
    echo json_encode(['uspjeh' => false, 'poruka' => 'Korisnik nije pronađen.']);
}
?>
