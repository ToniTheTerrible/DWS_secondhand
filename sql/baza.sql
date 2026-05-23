-- ============================================================
-- Baza podataka za SecondHand Store
-- Kreiraj ovu bazu u phpMyAdmin ili putem terminala
-- ============================================================

CREATE DATABASE IF NOT EXISTS secondhand_store CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE secondhand_store;

-- ============================================================
-- Tabela: korisnici
-- Čuva podatke o registrovanim korisnicima
-- ============================================================
CREATE TABLE IF NOT EXISTS korisnici (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ime VARCHAR(100) NOT NULL,
    prezime VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    lozinka VARCHAR(255) NOT NULL,           -- Čuvamo hash lozinke, nikad plain text
    balans DECIMAL(10, 2) DEFAULT 100.00,   -- Početni balans je 100 eura
    datum_registracije DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Tabela: kategorije
-- Kategorije artikala (Odjeća, Tehnologija, itd.)
-- ============================================================
CREATE TABLE IF NOT EXISTS kategorije (
    id INT AUTO_INCREMENT PRIMARY KEY,
    naziv VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE        -- Slug za URL (npr. "odjeca", "tehnologija")
);

-- ============================================================
-- Tabela: artikli
-- Svi proizvodi koji se prodaju u prodavnici
-- ============================================================
CREATE TABLE IF NOT EXISTS artikli (
    id INT AUTO_INCREMENT PRIMARY KEY,
    naziv VARCHAR(200) NOT NULL,
    opis TEXT,                               -- Kratki opis artikla
    cijena DECIMAL(10, 2) NOT NULL,
    kategorija_id INT NOT NULL,
    prodavac_id INT NOT NULL,               -- Ko prodaje ovaj artikal
    slika VARCHAR(255) DEFAULT NULL,        -- Putanja do slike artikla
    datum_objave DATETIME DEFAULT CURRENT_TIMESTAMP,
    aktivan TINYINT(1) DEFAULT 1,           -- 1 = aktivan, 0 = prodan/sklonjen
    FOREIGN KEY (kategorija_id) REFERENCES kategorije(id),
    FOREIGN KEY (prodavac_id) REFERENCES korisnici(id)
);

-- ============================================================
-- Tabela: kosarica
-- Artikli koje je korisnik dodao u košaricu
-- ============================================================
CREATE TABLE IF NOT EXISTS kosarica (
    id INT AUTO_INCREMENT PRIMARY KEY,
    korisnik_id INT NOT NULL,
    artikal_id INT NOT NULL,
    datum_dodavanja DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (korisnik_id) REFERENCES korisnici(id) ON DELETE CASCADE,
    FOREIGN KEY (artikal_id) REFERENCES artikli(id) ON DELETE CASCADE
);

-- ============================================================
-- Dodaj početne kategorije
-- ============================================================
INSERT INTO kategorije (naziv, slug) VALUES
('Odjeća', 'odjeca'),
('Tehnologija', 'tehnologija'),
('Nakit', 'nakit'),
('Sport', 'sport');

-- ============================================================
-- Dodaj test korisnika (lozinka: "test123")
-- ============================================================
INSERT INTO korisnici (ime, prezime, email, lozinka, balans) VALUES
('Test', 'Korisnik', 'test@test.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 100.00);

-- ============================================================
-- Dodaj nekoliko test artikala
-- ============================================================
INSERT INTO artikli (naziv, opis, cijena, kategorija_id, prodavac_id) VALUES
('Nike Air Force 1', 'Bijele Nike tenisice, veličina 42, malo nošene, u odličnom stanju.', 45.00, 1, 1),
('Levi''s 501 traperice', 'Klasične plave traperice, veličina 32x32, bez oštećenja.', 30.00, 1, 1),
('iPhone 11 64GB', 'Odličan iPhone 11, baterija 85%, dolazi sa punjačem i kutijom.', 280.00, 2, 1),
('Samsung Galaxy Buds', 'Bežične slušalice, mala upotreba, sve funkcioniše savršeno.', 40.00, 2, 1),
('Zlatna ogrlica 585', 'Zlatna ogrlica 14k, dužina 45cm, bez oštećenja.', 120.00, 3, 1),
('Srebrni prsten', 'Srebrni prsten, veličina 17mm, ručni rad.', 25.00, 3, 1),
('Adidas dres za fudbal', 'Originalni Adidas dres, veličina M, nošen samo jednom.', 35.00, 4, 1),
('Bicikl Trek FX3', 'Gradski bicikl, 2020. godina, odličan za svakodnevnu vožnju.', 350.00, 4, 1);
