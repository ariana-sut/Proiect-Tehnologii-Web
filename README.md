## Etapa 3

În Etapa 3 am transformat planul din Etapa 1 și arhitectura din Etapa 2 într-o aplicație funcțională, cu backend, bază de date și interfață conectate între ele.

### Ce conține proiectul

**Backend (`server/`)** – API REST în Node.js și Express, cu rute separate pe module:

| Modul         | Prefix              | Ce face                                                                                                        |
| ------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Autentificare | `/api/auth`         | Înregistrare (turist sau ghid), login cu JWT (24 h), logout                                                    |
| Tururi        | `/api/tours`        | Listare cu filtre (căutare, temă, preț, dată, durată), detalii, creare (cu imagine și date), editare, ștergere |
| Rezervări     | `/api/reservations` | Creare, „Rezervările mele”, anulare                                                                            |
| Panou ghid    | `/api/guide`        | Tururile și rezervările proprii, confirmare/refuz/anulare, profil de ghid cu avatar                            |
| Recenzii      | `/api/reviews`      | Adăugare recenzie (rating 1–5) și listare cu medie                                                             |
| Administrare  | `/api/admin`        | Listare utilizatori, ștergere tururi și recenzii                                                               |

Aspecte tehnice implementate:

- parole hash-uite cu `bcrypt`, autentificare cu `jsonwebtoken`, middleware `verifyToken` și `requireRole` pentru accesul pe roluri (turist, ghid, administrator);
- **rezervări în tranzacție SQL** cu `SELECT ... FOR UPDATE`: verificarea locurilor, scăderea lor și înregistrarea rezervării se fac atomic, ceea ce previne suprarezervările; locurile se eliberează la anulare sau refuz;
- upload de imagini cu `multer` (maximum 5 MB, doar imagini) pentru tururi și profilul ghidului, servite din `/uploads`;
- interogări parametrizate și conexiune PostgreSQL printr-un pool (`pg`).

**Baza de date (PostgreSQL)** – șase tabele: `users`, `guides`, `tours`, `tour_dates`, `reservations`, `reviews`. Fiecare sesiune a unui tur (`tour_dates`) are propriul număr maxim și de locuri disponibile.

**Frontend (`client/`)** – nouă pagini HTML cu CSS propriu și un singur `app.js` care comunică cu API-ul prin `fetch`:

| Pagină                        | Rol                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `index.html`                  | Pagina principală, cu acces pe teme                                                                                      |
| `events.html`                 | Listarea și filtrarea tururilor                                                                                          |
| `tour-detail.html`            | Detalii tur, date și locuri libere, formular de rezervare, recenzii, hartă Leaflet/OpenStreetMap cu punctul de întâlnire |
| `login.html`, `register.html` | Autentificare și înregistrare, cu validare în formular                                                                   |
| `my-reservations.html`        | Istoricul turistului, cu anulare                                                                                         |
| `profile-guide.html`          | Editarea profilului de ghid (nume, zonă, prezentare, fotografie)                                                         |
| `dashboard-guide.html`        | Panoul ghidului: tururi proprii, participanți și gestionarea cererilor                                                   |
| `dashboard-admin.html`        | Panoul administratorului: utilizatori, tururi și recenzii                                                                |

Interfața este responsive, iar textul venit de la utilizatori este escapat înainte de afișare (protecție XSS). Navbar-ul se adaptează în funcție de rolul utilizatorului autentificat.

**Documentație (`docs/`)** – documentul Etapei 1, cerințe, arhitectură, use-cases, plan de implementare și model de date (Etapa 2), wireframe-uri pentru paginile principale și diagramele bazei de date și ale API-ului.

### Cum se rulează

### Cum se rulează

1. Instalează dependențele: `npm install`
2. Creează baza `localguide` în PostgreSQL și tabelele de mai sus.
3. Creează fișierul `.env` cu `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `PORT=5001` și, opțional, `JWT_SECRET`.
4. Pornește serverul: `node server/server.js` (sau `npm start`). În terminal apar mesajele „Serverul rulează pe portul 5001” și „Conexiune reușită la baza de date PostgreSQL”.
5. Deschide în browser pagina principală, `client/html/index.html`, direct din fișier sau cu extensia Live Server din VS Code. Aplicația comunică cu serverul la `http://localhost:5001`; adresa se poate schimba din `API_ORIGIN`, la începutul fișierului `client/js/app.js`.
6. Contul de administrator se obține promovând un utilizator existent: `UPDATE users SET role = 'admin' WHERE email = '...';`

Adresa `http://localhost:5001` din browser afișează doar un mesaj JSON de confirmare că serverul funcționează; interfața se deschide din `client/html/index.html`.

### Stadiul etapei 3

<<<<<<< HEAD
6. Riscuri Inițiale și Măsuri

**Suprarezervarea locurilor**: Măsura luată este verificarea și actualizarea locurilor în backend, într-o singură operațiune (tranzacție).
**Dificultăți la autentificare sau securitate**: Măsura luată constă în biblioteci consacrate, hash de parole, validare pe server, teste manuale pe roluri.
**Lipsa datelor la demonstrație**: Măsura luată este un script de populare a bazei cu date de test, pregătit din timp.
**Dependență de servicii externe (e-mail, găzduire)**: Măsura luată este ca acestea să fie funcționalități opționale; aplicația funcționează și fără ele.

## Etapa 3

În Etapa 3 am transformat planul din Etapa 1 și arhitectura din Etapa 2 într-o aplicație funcțională, cu backend, bază de date și interfață conectate între ele.

### Ce conține proiectul

**Backend (`server/`)** – API REST în Node.js și Express, cu rute separate pe module:

| Modul         | Prefix              | Ce face                                                                                                        |
| ------------- | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Autentificare | `/api/auth`         | Înregistrare (turist sau ghid), login cu JWT (24 h), logout                                                    |
| Tururi        | `/api/tours`        | Listare cu filtre (căutare, temă, preț, dată, durată), detalii, creare (cu imagine și date), editare, ștergere |
| Rezervări     | `/api/reservations` | Creare, „Rezervările mele”, anulare                                                                            |
| Panou ghid    | `/api/guide`        | Tururile și rezervările proprii, confirmare/refuz/anulare, profil de ghid cu avatar                            |
| Recenzii      | `/api/reviews`      | Adăugare recenzie (rating 1–5) și listare cu medie                                                             |
| Administrare  | `/api/admin`        | Listare utilizatori, ștergere tururi și recenzii                                                               |

Aspecte tehnice implementate:

- parole hash-uite cu `bcrypt`, autentificare cu `jsonwebtoken`, middleware `verifyToken` și `requireRole` pentru accesul pe roluri (turist, ghid, administrator);
- **rezervări în tranzacție SQL** cu `SELECT ... FOR UPDATE`: verificarea locurilor, scăderea lor și înregistrarea rezervării se fac atomic, ceea ce previne suprarezervările; locurile se eliberează la anulare sau refuz;
- upload de imagini cu `multer` (maximum 5 MB, doar imagini) pentru tururi și profilul ghidului, servite din `/uploads`;
- interogări parametrizate și conexiune PostgreSQL printr-un pool (`pg`).

**Baza de date (PostgreSQL)** – șase tabele: `users`, `guides`, `tours`, `tour_dates`, `reservations`, `reviews`. Fiecare sesiune a unui tur (`tour_dates`) are propriul număr maxim și de locuri disponibile.

**Frontend (`client/`)** – nouă pagini HTML cu CSS propriu și un singur `app.js` care comunică cu API-ul prin `fetch`:

| Pagină                        | Rol                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `index.html`                  | Pagina principală, cu acces pe teme                                                                                      |
| `events.html`                 | Listarea și filtrarea tururilor                                                                                          |
| `tour-detail.html`            | Detalii tur, date și locuri libere, formular de rezervare, recenzii, hartă Leaflet/OpenStreetMap cu punctul de întâlnire |
| `login.html`, `register.html` | Autentificare și înregistrare, cu validare în formular                                                                   |
| `my-reservations.html`        | Istoricul turistului, cu anulare                                                                                         |
| `profile-guide.html`          | Editarea profilului de ghid (nume, zonă, prezentare, fotografie)                                                         |
| `dashboard-guide.html`        | Panoul ghidului: tururi proprii, participanți și gestionarea cererilor                                                   |
| `dashboard-admin.html`        | Panoul administratorului: utilizatori, tururi și recenzii                                                                |

Interfața este responsive, iar textul venit de la utilizatori este escapat înainte de afișare (protecție XSS). Navbar-ul se adaptează în funcție de rolul utilizatorului autentificat.

**Documentație (`docs/`)** – documentul Etapei 1, cerințe, arhitectură, use-cases, plan de implementare și model de date (Etapa 2), wireframe-uri pentru paginile principale și diagramele bazei de date și ale API-ului.

### Cum se rulează

### Cum se rulează

1. Instalează dependențele: `npm install`
2. Creează baza `localguide` în PostgreSQL și tabelele de mai sus.
3. Creează fișierul `.env` cu `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `PORT=5001` și, opțional, `JWT_SECRET`.
4. Pornește serverul: `node server/server.js` (sau `npm start`). În terminal apar mesajele „Serverul rulează pe portul 5001” și „Conexiune reușită la baza de date PostgreSQL”.
5. Deschide în browser pagina principală, `client/html/index.html`, direct din fișier sau cu extensia Live Server din VS Code. Aplicația comunică cu serverul la `http://localhost:5001`; adresa se poate schimba din `API_ORIGIN`, la începutul fișierului `client/js/app.js`.
6. Contul de administrator se obține promovând un utilizator existent: `UPDATE users SET role = 'admin' WHERE email = '...';`

Adresa `http://localhost:5001` din browser afișează doar un mesaj JSON de confirmare că serverul funcționează; interfața se deschide din `client/html/index.html`.

### Stadiul etapei 3

- **Obligatorii (MVP)**: toate cele opt funcționalități din Etapa 1 sunt implementate (autentificare și roluri, profil de ghid, gestionarea tururilor, listare și căutare, pagină de detaliu, rezervări, „Rezervările mele”, panou ghid).
- **Opționale**: încărcarea de fotografii și harta Leaflet sunt implementate. Notificările prin e-mail (Nodemailer) nu sunt implementate încă.
=======
- **Obligatorii (MVP)**: toate cele opt funcționalități din Etapa 1 sunt implementate (autentificare și roluri, profil de ghid, gestionarea tururilor, listare și căutare, pagină de detaliu, rezervări, „Rezervările mele”, panou ghid).
- **Opționale**: încărcarea de fotografii și harta Leaflet sunt implementate. Notificările prin e-mail (Nodemailer) nu sunt implementate încă.
>>>>>>> a13353b (fix admin func)
