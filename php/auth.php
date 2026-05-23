<?php
// ============================================================
// auth.php - Upravljanje prijavom i registracijom korisnika
// Primi POST zahtjeve i vrati JSON odgovore
// ============================================================

session_start();
require_once 'konekcija.php';

// Postavi Content-Type header jer vraćamo JSON
header('Content-Type: application/json');

// Uzmi akciju iz POST podataka (login ili registracija)
$akcija = $_POST['akcija'] ?? '';

// ============================================================
// PRIJAVA (LOGIN)
// ============================================================
if ($akcija === 'login') {
    $email   = trim($_POST['email'] ?? '');
    $lozinka = $_POST['lozinka'] ?? '';

    // Provjeri da li su polja popunjena
    if (empty($email) || empty($lozinka)) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Unesite email i lozinku.']);
        exit;
    }

    // Traži korisnika u bazi po emailu
    $stmt = $pdo->prepare("SELECT * FROM korisnici WHERE email = ?");
    $stmt->execute([$email]);
    $korisnik = $stmt->fetch();

    // Provjeri da li postoji i da li se lozinka podudara
    if ($korisnik && password_verify($lozinka, $korisnik['lozinka'])) {
        // Spremi podatke o korisniku u sesiju
        $_SESSION['korisnik_id']  = $korisnik['id'];
        $_SESSION['korisnik_ime'] = $korisnik['ime'];
        $_SESSION['prijavljen']   = true;

        echo json_encode(['uspjeh' => true, 'poruka' => 'Uspješna prijava!', 'ime' => $korisnik['ime']]);
    } else {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Pogrešan email ili lozinka.']);
    }
    exit;
}

// ============================================================
// REGISTRACIJA
// ============================================================
if ($akcija === 'registracija') {
    $ime      = trim($_POST['ime'] ?? '');
    $prezime  = trim($_POST['prezime'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $lozinka  = $_POST['lozinka'] ?? '';

    // Provjeri da su sva polja popunjena
    if (empty($ime) || empty($prezime) || empty($email) || empty($lozinka)) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Sva polja su obavezna.']);
        exit;
    }

    // Provjeri da li email već postoji
    $stmt = $pdo->prepare("SELECT id FROM korisnici WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        echo json_encode(['uspjeh' => false, 'poruka' => 'Ovaj email već postoji.']);
        exit;
    }

    // Hash lozinku prije čuvanja u bazu (nikad ne čuvaj plain text!)
    $hashLozinke = password_hash($lozinka, PASSWORD_DEFAULT);

    // Ubaci novog korisnika u bazu (balans automatski 100 eura)
    $stmt = $pdo->prepare("INSERT INTO korisnici (ime, prezime, email, lozinka) VALUES (?, ?, ?, ?)");
    $stmt->execute([$ime, $prezime, $email, $hashLozinke]);

    echo json_encode(['uspjeh' => true, 'poruka' => 'Registracija uspješna! Možete se prijaviti.']);
    exit;
}

// ============================================================
// ODJAVA (LOGOUT)
// ============================================================
if ($akcija === 'logout') {
    session_destroy();
    echo json_encode(['uspjeh' => true]);
    exit;
}

// ============================================================
// PROVJERA SESIJE - je li korisnik prijavljen?
// ============================================================
if ($akcija === 'provjeri_sesiju') {
    if (!empty($_SESSION['prijavljen'])) {
        echo json_encode([
            'prijavljen' => true,
            'ime'        => $_SESSION['korisnik_ime'],
            'id'         => $_SESSION['korisnik_id']
        ]);
    } else {
        echo json_encode(['prijavljen' => false]);
    }
    exit;
}

// Ako akcija nije prepoznata, vrati grešku
echo json_encode(['greska' => 'Nepoznata akcija.']);
?>
