// ============================================================
// app.js - Glavni JavaScript fajl za SecondHand Store
// Upravljanje tabovima, učitavanjem podataka i interakcijama
// ============================================================

// ---- Globalne varijable ----
let aktivniTab = 'kupovina';        // Trenutno aktivni tab u donjoj navigaciji
let aktivnaKategorija = 'odjeca';  // Trenutno aktivna kategorija u kupovini
let kosariciIds = new Set();        // Set ID-ova artikala koji su u košarici (za brzu provjeru)

// ============================================================
// INICIJALIZACIJA - Pokreće se kada se stranica učita
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    // Provjeri da li je korisnik već prijavljen (aktivan session)
    provjeriSesiju();

    // Postavi event listenere za login/registracija formu
    postaviAuthEventove();
});

// ============================================================
// AUTENTIFIKACIJA
// ============================================================

// Postavi listenere za tabove i forme na ekranu za prijavu
function postaviAuthEventove() {
    const tabovi = document.querySelectorAll('.auth-tab');
    tabovi.forEach(tab => {
        tab.addEventListener('click', () => {
            // Ukloni aktivnu klasu sa svih tabova i dodaj je kliknutom
            tabovi.forEach(t => t.classList.remove('aktivan'));
            tab.classList.add('aktivan');

            // Prikaži odgovarajuću formu, sakrij drugu
            document.querySelectorAll('.auth-forma').forEach(f => {
                f.style.display = 'none';
            });
            document.getElementById(tab.dataset.forma).style.display = 'flex';

            // Sakrij poruke o grešci pri promjeni taba
            sakriPortuku();
        });
    });

    // Login forma submit
    document.getElementById('login-forma').addEventListener('submit', (e) => {
        e.preventDefault();  // Spriječi defaultno slanje forme
        prijaviKorisnika();
    });

    // Registracija forma submit
    document.getElementById('reg-forma').addEventListener('submit', (e) => {
        e.preventDefault();
        registrujKorisnika();
    });
}

// Pošalji login zahtjev na server
async function prijaviKorisnika() {
    const email   = document.getElementById('login-email').value;
    const lozinka = document.getElementById('login-lozinka').value;

    const podaci = new FormData();
    podaci.append('akcija', 'login');
    podaci.append('email', email);
    podaci.append('lozinka', lozinka);

    try {
        const odgovor = await fetch('php/auth.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            // Uspješna prijava - sakri auth ekran, prikaži aplikaciju
            pokretanjAplikacije(rezultat.ime);
        } else {
            prikaziPoruku(rezultat.poruka, 'greska');
        }
    } catch (greska) {
        prikaziPoruku('Greška pri konekciji. Provjeri XAMPP.', 'greska');
    }
}

// Pošalji registracijski zahtjev na server
async function registrujKorisnika() {
    const ime     = document.getElementById('reg-ime').value;
    const prezime = document.getElementById('reg-prezime').value;
    const email   = document.getElementById('reg-email').value;
    const lozinka = document.getElementById('reg-lozinka').value;

    const podaci = new FormData();
    podaci.append('akcija', 'registracija');
    podaci.append('ime', ime);
    podaci.append('prezime', prezime);
    podaci.append('email', email);
    podaci.append('lozinka', lozinka);

    try {
        const odgovor  = await fetch('php/auth.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            prikaziPoruku('Registracija uspješna! Prijavite se.', 'uspjeh');
            // Prebaci na login tab
            document.querySelector('[data-forma="login-forma"]').click();
        } else {
            prikaziPoruku(rezultat.poruka, 'greska');
        }
    } catch (greska) {
        prikaziPoruku('Greška pri konekciji. Provjeri XAMPP.', 'greska');
    }
}

// Provjeri da li postoji aktivna sesija pri učitavanju stranice
async function provjeriSesiju() {
    const podaci = new FormData();
    podaci.append('akcija', 'provjeri_sesiju');

    try {
        const odgovor  = await fetch('php/auth.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.prijavljen) {
            // Korisnik već ima aktivnu sesiju
            pokretanjAplikacije(rezultat.ime);
        }
    } catch (greska) {
        // Sesija ne postoji ili server nije dostupan - ostani na login ekranu
        console.warn('Sesija nije pronađena ili XAMPP nije pokrenut.');
    }
}

// Odjavi korisnika
async function odjavaKorisnika() {
    const podaci = new FormData();
    podaci.append('akcija', 'logout');
    await fetch('php/auth.php', { method: 'POST', body: podaci });

    // Vrati se na login ekran
    document.getElementById('app').style.display = 'none';
    document.getElementById('auth-ekran').style.display = 'flex';
    kosariciIds.clear();
}

// ============================================================
// POKRETANJE APLIKACIJE
// ============================================================

// Sakri login, prikaži aplikaciju i učitaj početni sadržaj
function pokretanjAplikacije(ime) {
    document.getElementById('auth-ekran').style.display  = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('ime-korisnika').textContent = ime;

    // Učitaj početni sadržaj (Kupovina tab)
    ucitajTab('kupovina');
    azurirajKosaricuBadge();
}

// ============================================================
// NAVIGACIJA - Tabovi
// ============================================================

// Prebaci na izabrani tab
function ucitajTab(tab) {
    aktivniTab = tab;

    // Ažuriraj aktivne klase na donjoj navigaciji
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('aktivan', btn.dataset.tab === tab);
    });

    // Prikaži ili sakrij kategorijsku navigaciju u headeru
    const navKat = document.getElementById('nav-kategorije');
    if (tab === 'kupovina') {
        navKat.classList.add('vidljiv');
    } else {
        navKat.classList.remove('vidljiv');
    }

    // Učitaj odgovarajući sadržaj za izabrani tab
    switch (tab) {
        case 'kupovina':
            ucitajKupovinu(aktivnaKategorija);
            break;
        case 'novac':
            ucitajBalans();
            break;
        case 'kosarica':
            ucitajKosaricu();
            break;
        case 'profil':
            ucitajProfil();
            break;
    }
}

// ============================================================
// KUPOVINA - Učitavanje artikala
// ============================================================

// Promijeni aktivnu kategoriju i učitaj artikle
function promijeniKategoriju(slug) {
    aktivnaKategorija = slug;

    // Ažuriraj aktivne klase na kategorijskim gumbima
    document.querySelectorAll('.nav-kat-btn').forEach(btn => {
        btn.classList.toggle('aktivan', btn.dataset.slug === slug);
    });

    ucitajKupovinu(slug);
}

// Dohvati artikle sa servera i prikaži ih
async function ucitajKupovinu(kategorija) {
    const sadrzaj = document.getElementById('sadrzaj');
    sadrzaj.innerHTML = '<div class="loader"><div class="spinner"></div> Učitavam artikle...</div>';

    try {
        const odgovor  = await fetch(`php/artikli.php?kategorija=${kategorija}`);
        const rezultat = await odgovor.json();

        if (!rezultat.uspjeh || rezultat.artikli.length === 0) {
            sadrzaj.innerHTML = `
                <h2 class="sekcija-naslov">${dohvatiNazivKategorije(kategorija)}</h2>
                <div class="prazno-stanje">
                    <span class="ikona">📦</span>
                    <p>Nema artikala u ovoj kategoriji.</p>
                </div>
            `;
            return;
        }

        // Generiši HTML za svaki artikal
        const artikliHTML = rezultat.artikli.map(artikal => kreirajKarticuArtikla(artikal)).join('');

        sadrzaj.innerHTML = `
            <h2 class="sekcija-naslov">${dohvatiNazivKategorije(kategorija)}</h2>
            <div class="artikli-grid">${artikliHTML}</div>
        `;

    } catch (greska) {
        sadrzaj.innerHTML = '<div class="prazno-stanje"><span class="ikona">⚠️</span><p>Greška pri učitavanju. Provjeri XAMPP.</p></div>';
    }
}

// Generiši HTML markup za jednu karticu artikla
function kreirajKarticuArtikla(artikal) {
    // Odaberi emoji ikonicu ovisno o kategoriji
    const ikone = {
        'odjeca':     '👕',
        'tehnologija': '📱',
        'nakit':      '💍',
        'sport':      '⚽'
    };
    const ikona = ikone[artikal.kategorija_slug] || '🏷️';

    // Provjeri da li je artikal već u košarici
    const uKosarici  = kosariciIds.has(Number(artikal.id));
    const btnTekst   = uKosarici ? '✓ U košarici' : 'Dodaj u košaricu';
    const btnDisabled = uKosarici ? 'disabled' : '';

    return `
        <div class="artikal-kartica">
            <!-- Placeholder za sliku artikla -->
            <div class="artikal-slika">${ikona}</div>
            <div class="artikal-info">
                <div class="artikal-naziv">${escapeHTML(artikal.naziv)}</div>
                <div class="artikal-opis">${escapeHTML(artikal.opis)}</div>
                <div class="artikal-footer">
                    <div class="artikal-cijena">${parseFloat(artikal.cijena).toFixed(2)} €</div>
                    <button 
                        class="btn-dodaj" 
                        id="btn-dodaj-${artikal.id}"
                        onclick="dodajUKosaricu(${artikal.id})"
                        ${btnDisabled}
                    >
                        ${btnTekst}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Vrati naziv kategorije na osnovu sluga
function dohvatiNazivKategorije(slug) {
    const nazivi = {
        'odjeca':     '👕 Odjeća',
        'tehnologija': '📱 Tehnologija',
        'nakit':      '💍 Nakit',
        'sport':      '⚽ Sport'
    };
    return nazivi[slug] || slug;
}

// ============================================================
// KOŠARICA
// ============================================================

// Dodaj artikal u košaricu
async function dodajUKosaricu(artikalId) {
    const btn = document.getElementById(`btn-dodaj-${artikalId}`);
    if (btn) {
        btn.disabled = true;
        btn.textContent = '...';
    }

    const podaci = new FormData();
    podaci.append('akcija', 'dodaj');
    podaci.append('artikal_id', artikalId);

    try {
        const odgovor  = await fetch('php/kosarica.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            kosariciIds.add(Number(artikalId));    // Dodaj ID u lokalni set
            if (btn) btn.textContent = '✓ U košarici';
            prikaziToast('Artikal dodan u košaricu! 🛒');
            azurirajKosaricuBadge();
        } else {
            prikaziToast(rezultat.poruka);
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Dodaj u košaricu';
            }
        }
    } catch (greska) {
        prikaziToast('Greška pri dodavanju.');
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Dodaj u košaricu';
        }
    }
}

// Učitaj i prikaži sadržaj košarice
async function ucitajKosaricu() {
    const sadrzaj = document.getElementById('sadrzaj');
    sadrzaj.innerHTML = '<div class="loader"><div class="spinner"></div> Učitavam košaricu...</div>';

    try {
        const odgovor  = await fetch('php/kosarica.php?akcija=dohvati');
        const rezultat = await odgovor.json();

        if (!rezultat.uspjeh || rezultat.stavke.length === 0) {
            sadrzaj.innerHTML = `
                <h2 class="sekcija-naslov">Košarica</h2>
                <div class="prazno-stanje">
                    <span class="ikona">🛒</span>
                    <p>Vaša košarica je prazna.</p>
                </div>
            `;
            return;
        }

        // Generiši HTML za sve stavke u košarici
        const stavkeHTML = rezultat.stavke.map(stavka => `
            <div class="kosarica-stavka" id="stavka-${stavka.artikal_id}">
                <div class="kosarica-slika">🏷️</div>
                <div class="kosarica-info">
                    <div class="kosarica-naziv">${escapeHTML(stavka.naziv)}</div>
                    <div class="kosarica-cijena">${parseFloat(stavka.cijena).toFixed(2)} €</div>
                </div>
                <button class="btn-ukloni" onclick="ukloniIzKosarice(${stavka.artikal_id})">
                    Ukloni
                </button>
            </div>
        `).join('');

        sadrzaj.innerHTML = `
            <h2 class="sekcija-naslov">Košarica</h2>
            <div class="kosarica-lista">${stavkeHTML}</div>
            <div class="kosarica-ukupno">
                <span>Ukupno za platiti:</span>
                <span class="kosarica-ukupno-iznos">${rezultat.ukupno} €</span>
            </div>
        `;

    } catch (greska) {
        sadrzaj.innerHTML = '<div class="prazno-stanje"><span class="ikona">⚠️</span><p>Greška pri učitavanju košarice.</p></div>';
    }
}

// Ukloni artikal iz košarice
async function ukloniIzKosarice(artikalId) {
    const podaci = new FormData();
    podaci.append('akcija', 'ukloni');
    podaci.append('artikal_id', artikalId);

    try {
        const odgovor  = await fetch('php/kosarica.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            kosariciIds.delete(Number(artikalId));   // Ukloni iz lokalnog seta

            // Ukloni stavku iz DOM-a bez ponovnog učitavanja
            const stavka = document.getElementById(`stavka-${artikalId}`);
            if (stavka) stavka.remove();

            prikaziToast('Artikal uklonjen iz košarice.');
            azurirajKosaricuBadge();

            // Ako je košarica ostala prazna, ponovo učitaj prikaz
            if (kosariciIds.size === 0) {
                setTimeout(() => ucitajKosaricu(), 300);
            } else {
                // Ažuriraj ukupnu cijenu
                ucitajKosaricu();
            }
        }
    } catch (greska) {
        prikaziToast('Greška pri uklanjanju.');
    }
}

// Dohvati broj artikala u košarici i ažuriraj badge
async function azurirajKosaricuBadge() {
    try {
        const odgovor  = await fetch('php/kosarica.php?akcija=broj');
        const rezultat = await odgovor.json();

        const badge = document.getElementById('kosarica-badge');
        if (rezultat.uspjeh && rezultat.broj > 0) {
            badge.textContent = rezultat.broj;
            badge.classList.add('vidljiv');
        } else {
            badge.classList.remove('vidljiv');
        }
    } catch (greska) {
        // Ignoriši grešku - badge nije kritičan
    }
}

// ============================================================
// BALANS
// ============================================================

async function ucitajBalans() {
    const sadrzaj = document.getElementById('sadrzaj');
    sadrzaj.innerHTML = '<div class="loader"><div class="spinner"></div> Učitavam balans...</div>';

    try {
        const odgovor  = await fetch('php/balans.php');
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            sadrzaj.innerHTML = `
                <h2 class="sekcija-naslov">Novac</h2>
                <div class="balans-kartica">
                    <div class="balans-ikona">💰</div>
                    <div class="balans-opis">Vaš trenutni balans</div>
                    <div class="balans-iznos">${rezultat.balans} €</div>
                    <div class="balans-opis">Dostupno za kupovinu</div>
                </div>
            `;
        }
    } catch (greska) {
        sadrzaj.innerHTML = '<div class="prazno-stanje"><span class="ikona">⚠️</span><p>Greška pri učitavanju balansa.</p></div>';
    }
}

// ============================================================
// PROFIL - Prikaz korisničkih podataka i upravljanje oglasima
// ============================================================

// Učitaj profil tab - dohvati podatke pa prikaži
async function ucitajProfil() {
    const sadrzaj = document.getElementById('sadrzaj');
    sadrzaj.innerHTML = '<div class="loader"><div class="spinner"></div> Učitavam profil...</div>';

    try {
        // Paralelno dohvati profil i oglase (brže od jednog po jednog)
        const [odgProfil, odgOglasi] = await Promise.all([
            fetch('php/profil.php?akcija=dohvati_profil'),
            fetch('php/profil.php?akcija=moji_oglasi')
        ]);

        const profil = await odgProfil.json();
        const oglasi = await odgOglasi.json();

        if (!profil.uspjeh) {
            sadrzaj.innerHTML = '<div class="prazno-stanje"><span class="ikona">⚠️</span><p>Greška pri učitavanju profila.</p></div>';
            return;
        }

        const p          = profil.profil;
        const listaOglasa = oglasi.uspjeh ? oglasi.oglasi : [];
        const brojOglasa  = listaOglasa.length;
        const limitDostignut = brojOglasa >= 3;

        // Kreiraj inicijale za avatar (npr. "Toni Basic" → "TB")
        const inicijali = (p.ime[0] + p.prezime[0]).toUpperCase();

        // HTML za oglase ili prazno stanje
        const oglasiHTML = kreirajOglasiHTML(listaOglasa);

        // HTML za formu ili premium banner ovisno o limitu
        const formaHTML = limitDostignut
            ? `<div class="premium-banner">
                    <span class="premium-ikona">👑</span>
                    <h3>Premium plan</h3>
                    <p>Dostigli ste limit od 3 besplatna oglasa.<br>
                    Nadogradite na <strong>Premium</strong> za neograničene oglase i dodatne opcije.</p>
               </div>`
            : kreirajFormuZaOglas();

        sadrzaj.innerHTML = `
            <!-- Gornji dio: avatar + ime + email + brojač oglasa -->
            <div class="profil-header">
                <div class="profil-avatar">${inicijali}</div>
                <div class="profil-info">
                    <div class="profil-ime">${escapeHTML(p.ime)} ${escapeHTML(p.prezime)}</div>
                    <div class="profil-email">${escapeHTML(p.email)}</div>
                </div>
                <div class="profil-plan">
                    <div class="plan-badge">Free plan</div>
                    <div class="plan-brojac">${brojOglasa}<span>/3</span></div>
                    <div style="font-size:0.72rem;color:var(--boja-tekst-sivo);margin-top:2px;">aktivnih oglasa</div>
                </div>
            </div>

            <!-- Moji oglasi -->
            <h2 class="sekcija-naslov">Moji oglasi</h2>
            <div class="moji-oglasi-lista" id="oglasi-lista">
                ${oglasiHTML}
            </div>

            <!-- Forma za novi oglas ili premium banner -->
            ${formaHTML}
        `;

    } catch (greska) {
        sadrzaj.innerHTML = '<div class="prazno-stanje"><span class="ikona">⚠️</span><p>Greška pri učitavanju profila.</p></div>';
    }
}

// Generiši HTML za listu oglasa (ili prazno stanje)
function kreirajOglasiHTML(lista) {
    if (lista.length === 0) {
        return `
            <div class="prazno-stanje">
                <span class="ikona">📋</span>
                <p>Dodajte oglas</p>
            </div>
        `;
    }

    return lista.map(oglas => `
        <div class="moj-oglas-kartica" id="oglas-${oglas.id}">
            <div class="oglas-kategorija-tag">${escapeHTML(oglas.kategorija)}</div>
            <div class="oglas-info">
                <div class="oglas-naziv">${escapeHTML(oglas.naziv)}</div>
                <div class="oglas-meta">
                    <span>${escapeHTML(oglas.opis.substring(0, 50))}${oglas.opis.length > 50 ? '...' : ''}</span>
                </div>
            </div>
            <div class="oglas-cijena-tag">${parseFloat(oglas.cijena).toFixed(2)} €</div>
            <button class="btn-brisi-oglas" onclick="obrisiOglas(${oglas.id})">Obriši</button>
        </div>
    `).join('');
}

// Generiši HTML formu za dodavanje novog oglasa
function kreirajFormuZaOglas() {
    return `
        <div class="novi-oglas-forma">
            <h3>➕ Dodaj novi oglas</h3>
            <div class="forma-grid">
                <div class="form-grupa">
                    <label for="oglas-naziv">Naziv artikla</label>
                    <input type="text" id="oglas-naziv" placeholder="npr. Nike Air Force 1">
                </div>
                <div class="form-grupa">
                    <label for="oglas-cijena">Cijena (€)</label>
                    <input type="number" id="oglas-cijena" placeholder="0.00" min="0.01" step="0.01">
                </div>
                <div class="form-grupa">
                    <label for="oglas-kategorija">Kategorija</label>
                    <select id="oglas-kategorija">
                        <option value="">-- Odaberi kategoriju --</option>
                        <option value="1">Odjeća</option>
                        <option value="2">Tehnologija</option>
                        <option value="3">Nakit</option>
                        <option value="4">Sport</option>
                    </select>
                </div>
                <div class="form-grupa">
                    <label for="oglas-opis">Opis</label>
                    <textarea id="oglas-opis" placeholder="Kratki opis artikla..."></textarea>
                </div>
            </div>
            <button class="btn-submit" onclick="objavi_oglas()">Objavi oglas</button>
        </div>
    `;
}

// Pošalji novi oglas na server
async function objavi_oglas() {
    const naziv      = document.getElementById('oglas-naziv')?.value.trim();
    const cijena     = document.getElementById('oglas-cijena')?.value;
    const kategorija = document.getElementById('oglas-kategorija')?.value;
    const opis       = document.getElementById('oglas-opis')?.value.trim();

    // Provjera na klijentskoj strani
    if (!naziv || !cijena || !kategorija || !opis) {
        prikaziToast('Popunite sva polja!');
        return;
    }

    const podaci = new FormData();
    podaci.append('akcija', 'objavi_oglas');
    podaci.append('naziv', naziv);
    podaci.append('cijena', cijena);
    podaci.append('kategorija', kategorija);
    podaci.append('opis', opis);

    try {
        const odgovor  = await fetch('php/profil.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            prikaziToast('Oglas objavljen! ✅');
            ucitajProfil();   // Osvježi cijeli profil tab
        } else if (rezultat.premium) {
            // Prikaži premium banner umjesto forme
            prikaziToast(rezultat.poruka);
            ucitajProfil();
        } else {
            prikaziToast(rezultat.poruka);
        }
    } catch (greska) {
        prikaziToast('Greška pri objavljivanju oglasa.');
    }
}

// Obriši oglas korisnika
async function obrisiOglas(artikalId) {
    const podaci = new FormData();
    podaci.append('akcija', 'obrisi_oglas');
    podaci.append('artikal_id', artikalId);

    try {
        const odgovor  = await fetch('php/profil.php', { method: 'POST', body: podaci });
        const rezultat = await odgovor.json();

        if (rezultat.uspjeh) {
            // Ukloni karticu iz DOM-a bez ponovnog učitavanja stranice
            const kartica = document.getElementById(`oglas-${artikalId}`);
            if (kartica) kartica.remove();

            prikaziToast('Oglas uklonjen.');

            // Osvježi profil da ažurira brojač i formu (možda se sad može dodati novi)
            setTimeout(() => ucitajProfil(), 400);
        } else {
            prikaziToast(rezultat.poruka);
        }
    } catch (greska) {
        prikaziToast('Greška pri brisanju oglasa.');
    }
}

// ============================================================
// POMOĆNE FUNKCIJE
// ============================================================

// Prikaži toast notifikaciju na kratko
function prikaziToast(poruka) {
    const toast = document.getElementById('toast');
    toast.textContent = poruka;
    toast.classList.add('vidljiv');

    // Automatski sakrij toast nakon 2.5 sekunde
    setTimeout(() => toast.classList.remove('vidljiv'), 2500);
}

// Prikaži poruku o grešci ili uspjehu ispod auth forme
function prikaziPoruku(poruka, tip) {
    const el = document.getElementById('auth-poruka');
    el.textContent = poruka;
    el.className   = `auth-poruka ${tip}`;
}

// Sakrij poruku ispod auth forme
function sakriPortuku() {
    const el = document.getElementById('auth-poruka');
    el.className = 'auth-poruka';
    el.textContent = '';
}

// Escape HTML da bi se spriječio XSS napad
function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
