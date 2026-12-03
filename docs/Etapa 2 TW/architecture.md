Arhitectura Sistemului – LocalGuide

Prezentul document definește arhitectura tehnică a aplicației LocalGuide, specificând organizarea modulară, componentele sistemului, fluxul de cereri și mecanismele de securitate și integritate a datelor.

1. Arhitectura pe Straturi (Layered Architecture)

Aplicația este proiectată pe un model client-server decuplat, organizat în trei straturi logice distincte:

**Presentation Layer (Frontend)**:
  **Tehnologii**: HTML5, CSS3, JavaScript (Vanilla ES6+).
  **Responsabilități**: Renderizarea dinamică a interfeței, manipularea DOM-ului, colectarea datelor din formulare și gestionarea comunicării asincrone cu serverul prin intermediul `fetch` API.
  **Componente grafice și rute**: Interfață de tip Single Page / Multi-Page adaptivă (Responsive Design), integrare cu Leaflet.js și OpenStreetMap pentru reprezentarea hărților locale.

**Application Layer / Business Logic (Backend)**:
  **Tehnologii**: Node.js, Express.js.
  **Responsabilități**: Expunerea interfeței RESTful API, rutarea cererilor HTTP, implementarea logicii de business (validarea stocurilor, restricționarea accesului pe bază de roluri) și gestiunea sesiunilor.
  **Servicii externe / integrate**: Modulul Nodemailer pentru expedierea asincronă a e-mailurilor tranzacționale.

**Persistence Layer (Baza de Date)**:
  **Tehnologii**: PostgreSQL.
  **Responsabilități**: Gestiunea datelor relaționale, asigurarea integrității referențiale (prin constrângeri de tip Foreign Key și Check) și garantarea atomicității tranzacțiilor financiare/de rezervare prin mecanismul de tip ACID.

2. Fluxul de Comunicație și Rutele API

**Protocol de transport**: HTTP/HTTPS pentru toate interacțiunile dintre client și server.
**Formatul payload-ului**: Schimbul de date se face exclusiv în format **JSON** (JavaScript Object Notation).
**Ciclul unei cereri (Request Lifecycle)**:
  1. Clientul trimite o cerere HTTP (ex: `POST /api/reservations`) incluzând token-ul de autentificare în header.
  2. Middleware-ul de securitate de pe server validează token-ul și verifică rolul utilizatorului (ex: rolul de `tourist`).
  3. Controlerele din Express procesează datele și inițiază o interogare tranzacțională către PostgreSQL.
  4. Serverul returnează un cod de status HTTP corespunzător (ex: `201 Created`, `400 Bad Request`, `403 Forbidden`) împreună cu răspunsul JSON.

3. Mecanisme de Securitate și Validare

**Securizarea Credențialelor**: Niciodată nu sunt stocate parole în clar. Se utilizează algoritmul de hashing **bcrypt** la înregistrare și la verificarea autentificării.
**Controlul Accesului Bazat pe Roluri (RBAC)**: Rutele backend sunt protejate prin funcții middleware care interceptează cererile și permit accesul doar entităților autorizate (`tourist`, `guide`, `admin`).
**Integritatea Tranzacțională (Concurrency Control)**: Pentru operațiuni critice, cum este rezervarea de locuri, backend-ul utilizează tranzacții SQL izolate pentru a citi și actualiza simultan tabelele `tour_dates` și `reservations`, prevenind anomaliile de tip *race condition* sau suprarezervarea.

# Etapa 3

## 3.1. Structura proiectului

Backend-ul urmează un șablon pe trei niveluri: **routes → controllers → config/db**. Rutele definesc doar endpoint-urile și middleware-ul aplicat, controllerele conțin logica de business și interogările SQL parametrizate, iar `config/db.js` expune un pool de conexiuni (`pg`) prin două funcții: `query()` pentru interogări simple și `getClient()` pentru tranzacții.

## 3.2. Tehnologii și dependențe efectiv utilizate

| Strat        | Tehnologie                     | Utilizare în proiect                                                       |
| ------------ | ------------------------------ | -------------------------------------------------------------------------- |
| Frontend     | HTML5, CSS3, JavaScript (ES6+) | 9 pagini, o foaie de stil pe pagină, un singur script `app.js`             |
| Frontend     | Leaflet.js + OpenStreetMap     | Harta punctului de întâlnire din pagina de detaliu (încărcat de pe CDN)    |
| Frontend     | Nominatim (OpenStreetMap)      | Geocodarea textului punctului de întâlnire în coordonate                   |
| Backend      | Node.js + Express 4            | API REST, rutare, middleware                                               |
| Backend      | `pg`                           | Conexiune la PostgreSQL, pool de conexiuni, tranzacții                     |
| Backend      | `bcrypt`                       | Hashing parole (10 salt rounds)                                            |
| Backend      | `jsonwebtoken`                 | Autentificare stateless cu JWT (valabilitate 24h)                          |
| Backend      | `multer`                       | Încărcare imagini (tururi și avatare), limită 5 MB, doar `image/*`         |
| Backend      | `cors`, `dotenv`               | Acces cross-origin și configurare prin variabile de mediu                  |
| Bază de date | PostgreSQL                     | Tabele `users`, `guides`, `tours`, `tour_dates`, `reservations`, `reviews` |

## 3.3. Backend – module implementate și endpoint-uri

Toate rutele sunt prefixate cu `/api`. Imaginile încărcate sunt servite static la `/uploads`.

### Autentificare (`/api/auth`)

| Metodă | Endpoint    | Acces  | Descriere                                                                                                                                                                |
| ------ | ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/register` | public | Creează cont (`tourist` sau `guide`; orice alt rol devine `tourist`). Pentru ghid se creează automat și înregistrarea din `guides`. Răspunde `409` dacă e-mailul există. |
| POST   | `/login`    | public | Verifică parola cu `bcrypt.compare` și returnează un token JWT (`id`, `email`, `role`) și datele utilizatorului.                                                         |
| POST   | `/logout`   | public | Răspuns de confirmare; invalidarea efectivă se face pe client prin ștergerea token-ului.                                                                                 |

### Tururi (`/api/tours`)

| Metodă | Endpoint | Acces   | Descriere                                                                                                                                                                               |
| ------ | -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/`      | public  | Listare cu filtre prin query params: `search` (titlu/descriere, `ILIKE`), `theme`, `maxPrice`, `duration`, `date`. Returnează și numărul total de locuri libere din sesiunile viitoare. |
| GET    | `/:id`   | public  | Detalii tur, datele ghidului, sesiunile viitoare (`tour_dates`) și recenziile.                                                                                                          |
| POST   | `/`      | `guide` | Creează tur cu imagine (`multipart/form-data`) și lista de sesiuni (`dates`); `available_spots` se inițializează cu `max_spots`.                                                        |
| PUT    | `/:id`   | `guide` | Actualizează turul, doar dacă îi aparține ghidului autentificat.                                                                                                                        |
| DELETE | `/:id`   | `guide` | Șterge turul, doar dacă îi aparține ghidului autentificat.                                                                                                                              |

### Rezervări (`/api/reservations`) – rol `tourist`/utilizator autentificat

| Metodă | Endpoint      | Descriere                                                                                                                           |
| ------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/`           | Creează rezervare (`tour_date_id`, `spots_reserved`) printr-o tranzacție atomică (vezi 3.5), cu status inițial `pending`.           |
| GET    | `/my`         | Istoricul rezervărilor turistului autentificat (cu data, titlul turului, punctul de întâlnire, prețul).                             |
| PUT    | `/:id/cancel` | Anulează rezervarea proprie și eliberează locurile; interzis pentru rezervările altor utilizatori (`403`) sau deja anulate (`400`). |

### Panou ghid (`/api/guide`) – rol `guide`

| Metodă    | Endpoint                   | Descriere                                                                                                                                            |
| --------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET       | `/tours`                   | Tururile proprii ale ghidului.                                                                                                                       |
| GET       | `/reservations`            | Rezervările la tururile proprii, împreună cu numele și e-mailul turistului (lista de participanți).                                                  |
| PUT       | `/reservations/:id/status` | Confirmă (`confirmed`), refuză (`rejected`) sau anulează (`cancelled`) o rezervare; refuzul/anularea readuc locurile în stoc, în aceeași tranzacție. |
| GET / PUT | `/profile`                 | Citește/actualizează profilul (nume, bio, zonă de activitate, avatar încărcat ca `multipart/form-data`).                                             |

### Recenzii (`/api/reviews`)

| Metodă | Endpoint         | Acces        | Descriere                                                           |
| ------ | ---------------- | ------------ | ------------------------------------------------------------------- |
| GET    | `/tour/:tour_id` | public       | Lista recenziilor și statistici (media rating-ului, numărul total). |
| POST   | `/`              | autentificat | Adaugă o recenzie (rating validat între 1 și 5).                    |

### Administrare (`/api/admin`) – rol `admin`

| Metodă | Endpoint       | Descriere                                            |
| ------ | -------------- | ---------------------------------------------------- |
| GET    | `/users`       | Lista tuturor utilizatorilor (fără hash-ul parolei). |
| DELETE | `/tours/:id`   | Șterge orice tur (moderare conținut).                |
| DELETE | `/reviews/:id` | Șterge orice recenzie.                               |

## 3.4. Autentificare și autorizare (implementare)

1. La `login`, serverul emite un **JWT** semnat cu `JWT_SECRET` (din `.env`, cu o valoare implicită de dezvoltare), valabil 24 de ore.
2. Clientul păstrează token-ul și datele utilizatorului în `localStorage` și îl trimite în header-ul `Authorization: Bearer <token>`.
3. `verifyToken` extrage și validează token-ul (`401` dacă lipsește, `403` dacă este invalid sau expirat) și atașează utilizatorul la `req.user`.
4. `requireRole(role)` verifică rolul din token și răspunde `403` dacă nu corespunde.
5. Verificarea **proprietății resursei** se face în controllere, direct în interogările SQL (ex. `WHERE id = $1 AND guide_id = $2` pentru tururi, comparația `owner_id` pentru rezervări), astfel încât un ghid nu poate modifica tururile sau rezervările altui ghid.
6. Toate interogările SQL sunt **parametrizate** (`$1, $2, ...`), ceea ce previne SQL injection.

## 3.5. Integritatea tranzacțională a rezervărilor (implementare)

Rezervarea unui loc (`POST /api/reservations`) rulează într-o singură tranzacție, pe o conexiune dedicată din pool:

1. `BEGIN`
2. `SELECT available_spots FROM tour_dates WHERE id = $1 FOR UPDATE` – blochează rândul sesiunii; cererile concurente la aceeași sesiune așteaptă finalizarea tranzacției.
3. Dacă sesiunea nu există → `ROLLBACK` + `404`; dacă locurile cerute depășesc stocul → `ROLLBACK` + `400` cu numărul de locuri rămase.
4. `UPDATE tour_dates SET available_spots = available_spots - $1`
5. `INSERT INTO reservations (..., status) VALUES (..., 'pending')`
6. `COMMIT` → `201 Created`.

Orice eroare declanșează `ROLLBACK`, iar conexiunea este returnată în pool (`finally { client.release() }`). Același tipar (`FOR UPDATE` + actualizarea stocului în aceeași tranzacție) este folosit la **anularea de către turist** și la **refuzul/anularea de către ghid**, astfel încât `available_spots` rămâne consistent cu rezervările active.

Ciclul de viață al unei rezervări: `pending` → `confirmed` | `rejected` | `cancelled`. Stările `rejected` și `cancelled` sunt finale.

## 3.6. Frontend – pagini implementate

Frontend-ul este multi-page; toate paginile încarcă `client/js/app.js`, care la `DOMContentLoaded` inițializează doar modulul paginii curente (detectat după elementele DOM prezente).

| Pagină                        | Rol de acces                     | Funcționalitate                                                                                                                       |
| ----------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`                  | public                           | Pagina de start, acces rapid pe teme.                                                                                                 |
| `events.html`                 | public                           | Listarea tururilor cu filtre (căutare, temă, dată, preț maxim, durată) și locuri libere.                                              |
| `tour-detail.html`            | public (rezervare: autentificat) | Detalii tur, selectarea sesiunii și a numărului de locuri, calcul total, rezervare, hartă Leaflet a punctului de întâlnire, recenzii. |
| `login.html`, `register.html` | public                           | Formulare de autentificare și înregistrare (turist / ghid).                                                                           |
| `my-reservations.html`        | `tourist`                        | Istoricul rezervărilor, anulare, adăugare recenzie prin fereastră modală cu selector de stele.                                        |
| `profile-guide.html`          | `guide`                          | Editarea profilului și încărcarea avatarului.                                                                                         |
| `dashboard-guide.html`        | `guide`                          | Crearea, editarea și ștergerea tururilor; gestionarea cererilor de rezervare (confirmare/refuz).                                      |
| `dashboard-admin.html`        | `admin`                          | Statistici și tabele de moderare (tururi, utilizatori, recenzii) cu căutare și ștergere.                                              |

Aspecte transversale implementate în `app.js`:

- **Funcția `api()`**: wrapper unic peste `fetch`, care adaugă automat header-ul `Authorization`, serializează JSON sau trimite `FormData`, returnează `{ ok, status, data }` și deconectează utilizatorul la `401`.
- **`requireRole(roles)`**: protejează paginile pe client, redirecționând către `login.html` sau `index.html`.
- **`esc()`**: escapează textul venit de la utilizatori înainte de inserarea în `innerHTML` (prevenirea XSS).
- **Navbar dinamic**: se adaptează în funcție de rolul utilizatorului autentificat.
- **Hartă**: textul punctului de întâlnire este geocodat prin Nominatim, iar rezultatul este afișat cu Leaflet și un marker.
- **Configurare**: adresa serverului (`API_ORIGIN`) se poate suprascrie prin `window.LOCALGUIDE_API_ORIGIN`.

