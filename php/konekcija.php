<?php
// ============================================================
// konekcija.php - Konekcija na MySQL bazu podataka
// Uključi ovaj fajl u svaki PHP fajl koji koristi bazu
// ============================================================

$host     = 'localhost';
$dbname   = 'secondhand_store';
$username = 'root';       // XAMPP default korisnik
$password = '';           // XAMPP default - nema lozinke

try {
    // Kreiramo PDO konekciju (sigurnija alternativa od mysqli)
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,  // Baci exception ako dođe do greške
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,        // Vraćaj asocijativne nizove
            PDO::ATTR_EMULATE_PREPARES   => false,                   // Koristi native prepared statements
        ]
    );
} catch (PDOException $e) {
    // U produkciji ne prikazuj detalje greške, ali za razvoj je OK
    die(json_encode(['greska' => 'Konekcija na bazu nije uspjela: ' . $e->getMessage()]));
}
?>
