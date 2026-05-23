<?php
// ============================================================
// artikli.php - API za dohvaćanje artikala iz baze
// Vraća JSON listu artikala, opcionalno filtrirano po kategoriji
// ============================================================

session_start();
require_once 'konekcija.php';

header('Content-Type: application/json');

// Uzmi slug kategorije iz GET parametra (npr. ?kategorija=odjeca)
$kategorijaSlug = $_GET['kategorija'] ?? '';

try {
    if (!empty($kategorijaSlug)) {
        // Dohvati artikle za određenu kategoriju koristeći JOIN
        $stmt = $pdo->prepare("
            SELECT 
                a.id,
                a.naziv,
                a.opis,
                a.cijena,
                a.slika,
                k.naziv AS kategorija_naziv,
                k.slug  AS kategorija_slug,
                CONCAT(u.ime, ' ', u.prezime) AS prodavac
            FROM artikli a
            JOIN kategorije k ON a.kategorija_id = k.id
            JOIN korisnici  u ON a.prodavac_id   = u.id
            WHERE k.slug = ? AND a.aktivan = 1
            ORDER BY a.datum_objave DESC
        ");
        $stmt->execute([$kategorijaSlug]);
    } else {
        // Dohvati sve aktivne artikle ako nije specificirana kategorija
        $stmt = $pdo->prepare("
            SELECT 
                a.id,
                a.naziv,
                a.opis,
                a.cijena,
                a.slika,
                k.naziv AS kategorija_naziv,
                k.slug  AS kategorija_slug,
                CONCAT(u.ime, ' ', u.prezime) AS prodavac
            FROM artikli a
            JOIN kategorije k ON a.kategorija_id = k.id
            JOIN korisnici  u ON a.prodavac_id   = u.id
            WHERE a.aktivan = 1
            ORDER BY a.datum_objave DESC
        ");
        $stmt->execute();
    }

    $artikli = $stmt->fetchAll();

    echo json_encode(['uspjeh' => true, 'artikli' => $artikli]);

} catch (PDOException $e) {
    echo json_encode(['uspjeh' => false, 'greska' => $e->getMessage()]);
}
?>
