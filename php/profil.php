<?php
// ============================================================
// profil.php - Upravljanje profilom i oglasima korisnika
// Podržava: dohvat profila, dohvat oglasa, kreiranje oglasa,
//           brisanje oglasa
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
// DOHVATI PROFIL - ime, email, i broj aktivnih oglasa
// ============================================================
if ($akcija === 'dohvati_profil') {
    $stmt = $pdo->prepare("
        SELECT 
            k.ime,
            k.prezime,
            k.email,
            k.datum_registracije,
            COUNT(a.id) AS broj_oglasa     -- Broj aktivnih oglasa korisnika
        FROM korisnici k
        LEFT JOIN artikli a ON a.prodavac_id = k.id AND a.aktivan = 1
        WHERE k.id = ?
        GROUP BY k.id
    ");
    $stmt->execute([$korisnikId]);
    $profil = $stmt->fetch();

    echo json_encode(['uspjeh' => true, 'profil' => $profil]);
    exit;
}

// ============================================================
// DOHVATI MOJE OGLASE - svi aktivni artikli prijavljenog korisnika
// ============================================================
if ($akcija === 'moji_oglasi') {
    $stmt = $pdo->prepare("
        SELECT 
            a.id,
            a.naziv,
            a.opis,
            a.cijena,
            a.datum_objave,
            k.naziv AS kategorija
        FROM artikli a
        JOIN kategorije k ON a.kategorija_id = k.id
        WHERE a.prodavac_id = ? AND a.aktivan = 1
        ORDER BY a.datum_objave DESC
    ");
    $stmt->execute([$korisnikId]);
    $oglasi = $stmt->fetchAll();

    echo json_encode(['uspjeh' => true, 'oglasi' => $oglasi]);
    exit;
}

// ============================================================
// OBJAVI NOVI OGLAS
// Korisnik može imati max 3 aktivna oglasa (free plan)
// ============================================================
if ($akcija === 'objavi_oglas') {
    $naziv        = trim($_POST['naziv']        ?? '');
    $opis         = trim($_POST['opis']         ?? '');
    $cijena       = floatval($_POST['cijena']   ?? 0);
    $kategorijaId = intval($_POST['kategorija'] ?? 0);

    // Validacija unesenih podataka
    if (empty($naziv) || empty($opis) || $cijena <= 0 || $kategorijaId <= 0) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Sva polja su obavezna.']);
        exit;
    }

    // Provjeri koliko aktivnih oglasa korisnik već ima
    $stmt = $pdo->prepare("SELECT COUNT(*) AS broj FROM artikli WHERE prodavac_id = ? AND aktivan = 1");
    $stmt->execute([$korisnikId]);
    $rezultat = $stmt->fetch();

    // Ako ima 3 ili više oglasa, zahtijevaj premium
    if ($rezultat['broj'] >= 3) {
        echo json_encode([
            'uspjeh'  => false,
            'premium' => true,    // Oznaka da treba premium (JS će prikazati posebnu poruku)
            'poruka'  => 'Dostigli ste limit od 3 oglasa. Nadogradite na Premium za neograničene oglase.'
        ]);
        exit;
    }

    // Ubaci novi oglas u bazu
    $stmt = $pdo->prepare("
        INSERT INTO artikli (naziv, opis, cijena, kategorija_id, prodavac_id)
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->execute([$naziv, $opis, $cijena, $kategorijaId, $korisnikId]);

    echo json_encode(['uspjeh' => true, 'poruka' => 'Oglas uspješno objavljen!']);
    exit;
}

// ============================================================
// OBRIŠI OGLAS - korisnik može obrisati samo svoje oglase
// ============================================================
if ($akcija === 'obrisi_oglas') {
    $artikalId = intval($_POST['artikal_id'] ?? 0);

    if ($artikalId <= 0) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Nevažeći oglas.']);
        exit;
    }

    // Postavi aktivan = 0 (soft delete - ne brišemo iz baze nego deaktiviramo)
    // Provjeri da korisnik briše samo SVOJE oglase (sigurnosna provjera!)
    $stmt = $pdo->prepare("
        UPDATE artikli 
        SET aktivan = 0 
        WHERE id = ? AND prodavac_id = ?
    ");
    $stmt->execute([$artikalId, $korisnikId]);

    // Provjeri da li je nešto zaista obrisano
    if ($stmt->rowCount() > 0) {
        echo json_encode(['uspjeh' => true, 'poruka' => 'Oglas uklonjen.']);
    } else {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Oglas nije pronađen ili nemate pravo brisanja.']);
    }
    exit;
}

echo json_encode(['greska' => 'Nepoznata akcija.']);
?>
