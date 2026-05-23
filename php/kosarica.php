<?php
// ============================================================
// kosarica.php - Upravljanje košaricom korisnika
// Podržava: dohvat sadržaja, dodavanje i uklanjanje artikala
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
$akcija     = $_POST['akcija'] ?? $_GET['akcija'] ?? '';

// ============================================================
// DOHVATI KOŠARICU - svi artikli koje je korisnik dodao
// ============================================================
if ($akcija === 'dohvati') {
    $stmt = $pdo->prepare("
        SELECT 
            k.id   AS kosarica_id,
            a.id   AS artikal_id,
            a.naziv,
            a.opis,
            a.cijena,
            a.slika
        FROM kosarica k
        JOIN artikli a ON k.artikal_id = a.id
        WHERE k.korisnik_id = ?
        ORDER BY k.datum_dodavanja DESC
    ");
    $stmt->execute([$korisnikId]);
    $stavke = $stmt->fetchAll();

    // Izračunaj ukupnu cijenu svih stavki u košarici
    $ukupno = array_sum(array_column($stavke, 'cijena'));

    echo json_encode([
        'uspjeh' => true,
        'stavke' => $stavke,
        'ukupno' => number_format($ukupno, 2)
    ]);
    exit;
}

// ============================================================
// DODAJ ARTIKAL U KOŠARICU
// ============================================================
if ($akcija === 'dodaj') {
    $artikalId = (int)($_POST['artikal_id'] ?? 0);

    if ($artikalId <= 0) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Nevažeći artikal.']);
        exit;
    }

    // Provjeri da li je artikal već u košarici ovog korisnika
    $stmt = $pdo->prepare("SELECT id FROM kosarica WHERE korisnik_id = ? AND artikal_id = ?");
    $stmt->execute([$korisnikId, $artikalId]);
    if ($stmt->fetch()) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Artikal je već u košarici.']);
        exit;
    }

    // Dodaj artikal u košaricu
    $stmt = $pdo->prepare("INSERT INTO kosarica (korisnik_id, artikal_id) VALUES (?, ?)");
    $stmt->execute([$korisnikId, $artikalId]);

    echo json_encode(['uspjeh' => true, 'poruka' => 'Artikal dodan u košaricu!']);
    exit;
}

// ============================================================
// UKLONI ARTIKAL IZ KOŠARICE
// ============================================================
if ($akcija === 'ukloni') {
    $artikalId = (int)($_POST['artikal_id'] ?? 0);

    $stmt = $pdo->prepare("DELETE FROM kosarica WHERE korisnik_id = ? AND artikal_id = ?");
    $stmt->execute([$korisnikId, $artikalId]);

    echo json_encode(['uspjeh' => true, 'poruka' => 'Artikal uklonjen iz košarice.']);
    exit;
}

// ============================================================
// DOHVATI BROJ ARTIKALA U KOŠARICI (za badge na ikonicu)
// ============================================================
if ($akcija === 'broj') {
    $stmt = $pdo->prepare("SELECT COUNT(*) AS broj FROM kosarica WHERE korisnik_id = ?");
    $stmt->execute([$korisnikId]);
    $rezultat = $stmt->fetch();

    echo json_encode(['uspjeh' => true, 'broj' => $rezultat['broj']]);
    exit;
}

echo json_encode(['greska' => 'Nepoznata akcija.']);
?>
