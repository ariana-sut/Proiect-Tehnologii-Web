Model de Date și Arhitectură API – LocalGuide

Acest document descrie modelul preliminar de date relațional pentru baza de date PostgreSQL și principalele endpoint-uri ale API-ului RESTful, construite pe baza cerințelor din Etapa 1 a proiectului **LocalGuide**.

1. Entități și Modelul Preliminar de Date (PostgreSQL)

Baza de date relațională este concepută pentru a asigura integritatea datelor, evitarea suprarezervărilor prin tranzacții și gestionarea clară a rolurilor.

### Entități Principale:

1. **`users` (Utilizatori)**
   * Stochează toți utilizatorii aplicației, indiferent de rol.
   * Câmpuri: `id` (PK), `name`, `email` (unique), `password_hash`, `role` (enum: `tourist`, `guide`, `admin`), `created_at`.

2. **`guides` (Profiluri Ghizi)**
   * Extinde informațiile pentru utilizatorii care au rolul de ghid.
   * Câmpuri: `id` (PK), `user_id` (FK -> `users.id`), `bio`, `avatar_url`, `activity_area`.

3. **`tours` (Tururi Tematice)**
   * Tururile publicate de ghizi.
   * Câmpuri: `id` (PK), `guide_id` (FK -> `guides.id`), `title`, `description`, `theme`, `price`, `duration`, `meeting_point`, `created_at`.

4. **`tour_dates` (Date Disponibile pentru Tururi)**
   * Deoarece un tur poate avea loc în mai multe zile, fiecare sesiune are propriul număr de locuri.
   * Câmpuri: `id` (PK), `tour_id` (FK -> `tours.id`), `date_time`, `max_spots`, `available_spots`.

5. **`reservations` (Rezervări)**
   * Legătura dintre turiști și datele disponibile ale tururilor.
   * Câmpuri: `id` (PK), `tour_date_id` (FK -> `tour_dates.id`), `tourist_id` (FK -> `users.id`), `spots_reserved`, `status` (enum: `pending`, `confirmed`, `rejected`, `cancelled`), `created_at`.

6. **`reviews` (Recenzii - Opțional / Extensie)**
   * Permite turiștilor să lase evaluări după participare.
   * Câmpuri: `id` (PK), `tour_id` (FK -> `tours.id`), `tourist_id` (FK -> `users.id`), `rating` (1-5), `comment`, `created_at`.

2. Relații între Entități (Schema Relațională)

**`users` (1) <---> (0..1) `guides`**: Un utilizator poate avea cel mult un profil de ghid (dacă rolul său este `guide`).
**`guides` (1) <---> (n) `tours`**: Un ghid poate crea mai multe tururi tematice.
**`tours` (1) <---> (n) `tour_dates`**: Un tur se poate desfășura la multiple date calendaristice.
**`tour_dates` (1) <---> (n) `reservations`**: O anumită dată a unui tur poate conține mai multe rezervări de la turiști diferiți.
**`users` (1) <---> (n) `reservations`**: Un turist poate face mai multe rezervări la diferite tururi.

3. Principalele Endpoint-uri API (Servicii Propunse)

Backend-ul va expune o serie de rute RESTful organizate pe module:

### A. Autentificare (`/api/auth`)
* `POST /api/auth/register` – Înregistrarea unui cont nou (rol implicit: `tourist`).
* `POST /api/auth/login` – Autentificarea utilizatorului și returnarea token-ului de sesiune/JWT.
* `POST /api/auth/logout` – Deconectarea utilizatorului.

### B. Tururi și Căutare (`/api/tours`)
* `GET /api/tours` – Returnează lista tuturor tururilor cu suport pentru filtre query parameters (temă, preț, dată, durată).
* `GET /api/tours/{id}` – Detaliile complete ale unui tur specific, inclusiv datele calendaristice disponibile și locurile rămase.
* `POST /api/tours` – (Doar pentru Ghizi) Crearea unui tur nou și a datelor aferente.
* `PUT /api/tours/{id}` – (Doar pentru Ghidul creator) Actualizarea detaliilor unui tur.
* `DELETE /api/tours/{id}` – (Ghid/Admin) Ștergerea unui tur.

### C. Rezervări (`/api/reservations`)
* `POST /api/reservations` – (Doar pentru Turiști) Efectuarea unei rezervări pentru un număr de locuri la o dată anume (include tranzacție în BD pentru actualizarea sigură a locurilor disponibile).
* `GET /api/reservations/my` – (Doar pentru Turiști) Vizualizarea listei „Rezervările mele”.
* `PUT /api/reservations/{id}/cancel` – (Doar pentru Turistul titular) Anularea unei rezervări existente cu cel puțin 24 de ore înainte.

### D. Panou Ghid (`/api/guide`)
* `GET /api/guide/reservations` – Vizualizarea rezervărilor primite pentru tururile proprii.
* `PUT /api/guide/reservations/{id}/status` – Confirmarea sau refuzul unei rezervări de către ghid (actualizează automat stocul de locuri dacă este refuzată).

## 3. Principalele Endpoint-uri API (Servicii Propuse)

Backend-ul va expune o serie de rute RESTful organizate pe module:

### A. Autentificare (`/api/auth`)
* `POST /api/auth/register` – Înregistrarea unui cont nou (rol implicit: `tourist`).
* `POST /api/auth/login` – Autentificarea utilizatorului și returnarea token-ului de sesiune/JWT.
* `POST /api/auth/logout` – Deconectarea utilizatorului.

### B. Tururi și Căutare (`/api/tours`)
* `GET /api/tours` – Returnează lista tuturor tururilor cu suport pentru filtre query parameters (temă, preț, dată, durată).
* `GET /api/tours/{id}` – Detaliile complete ale unui tur specific, inclusiv datele calendaristice disponibile și locurile rămase.
* `POST /api/tours` – (Doar pentru Ghizi) Crearea unui tur nou și a datelor aferente.
* `PUT /api/tours/{id}` – (Doar pentru Ghidul creator) Actualizarea detaliilor unui tur.
* `DELETE /api/tours/{id}` – (Ghid/Admin) Ștergerea unui tur.

### C. Rezervări (`/api/reservations`)
* `POST /api/reservations` – (Doar pentru Turiști) Efectuarea unei rezervări pentru un număr de locuri la o dată anume (include tranzacție în BD pentru actualizarea sigură a locurilor disponibile).
* `GET /api/reservations/my` – (Doar pentru Turiști) Vizualizarea listei „Rezervările mele”.
* `PUT /api/reservations/{id}/cancel` – (Doar pentru Turistul titular) Anularea unei rezervări existente cu cel puțin 24 de ore înainte.

### D. Panou Ghid (`/api/guide`)
* `GET /api/guide/reservations` – Vizualizarea rezervărilor primite pentru tururile proprii.
* `PUT /api/guide/reservations/{id}/status` – Confirmarea sau refuzul unei rezervări de către ghid (actualizează automat stocul de locuri dacă este refuzată).

---

# Etapa 3 – Model de Date și API Implementate

## 3.1. Modelul de date implementat:

| Tabel | Câmpuri utilizate în aplicație | Modificări față de modelul preliminar |
|---|---|---|
| `users` | `id`, `name`, `email`, `password_hash`, `role`, `created_at` | neschimbat; parola este stocată doar ca hash `bcrypt` |
| `guides` | `id`, `user_id`, `bio`, `activity_area`, `avatar_url` | neschimbat; rândul se creează automat la înregistrarea unui utilizator cu rol `guide` (bio implicit „Biografie în curs de actualizare...”, zonă implicită „Timișoara”) |
| `tours` | `id`, `guide_id`, `title`, `description`, `theme`, `price`, `duration_hours`, `meeting_point`, `image_url`, `created_at` | `duration` a devenit **`duration_hours`**; a fost adăugat **`image_url`** (poza turului, încărcată prin `multer`) |
| `tour_dates` | `id`, `tour_id`, `date_time`, `max_spots`, `available_spots` | neschimbat; `available_spots` se inițializează cu `max_spots` la crearea turului |
| `reservations` | `id`, `tour_date_id`, `tourist_id`, `spots_reserved`, `status`, `created_at` | neschimbat; statusul inițial este `pending` |
| `reviews` | `id`, `tour_id`, `tourist_id`, `rating`, `comment`, `created_at` | neschimbat; `rating` este validat între 1 și 5 pe server |

### Relații și comportament

- Relațiile rămân cele din secțiunea 2. Interogările folosesc `JOIN` pe aceste chei străine, de exemplu `reservations → tour_dates → tours → guides → users` pentru a afișa ghidului participanții la tururile proprii.
- Un ghid are cel mult un profil (`guides.user_id`), iar apartenența unui tur la ghid este verificată în SQL (`WHERE id = $1 AND guide_id = $2`).
- `tours.available_spots` din listare **nu este o coloană**, ci o valoare calculată: suma `available_spots` din sesiunile viitoare ale turului (`date_time > NOW()`).
- Stocul de locuri (`tour_dates.available_spots`) este modificat exclusiv în tranzacții: scade la rezervare și crește la anulare sau refuz.

### Ciclul de viață al rezervării

```
pending ──► confirmed       (confirmare de către ghid)
pending ──► rejected        (refuz de către ghid, locurile se eliberează)
pending / confirmed ──► cancelled   (anulare de către turist sau ghid, locurile se eliberează)
```
Stările `rejected` și `cancelled` sunt finale: orice modificare ulterioară este respinsă cu `400`.

## 3.2. API-ul implementat

Toate rutele au prefixul `/api`. Autentificarea se face cu JWT în header-ul `Authorization: Bearer <token>`.

### A. Autentificare (`/api/auth`) – implementat conform planului
| Endpoint | Acces | Note |
|---|---|---|
| `POST /register` | public | Rolurile acceptate la înregistrare: `tourist`, `guide` (implicit `tourist`); `409` dacă e-mailul există. |
| `POST /login` | public | Returnează JWT (valabil 24h) și datele utilizatorului; `401` pentru credențiale invalide. |
| `POST /logout` | public | Răspuns de confirmare; token-ul este șters pe client. |

### B. Tururi (`/api/tours`) – implementat
| Endpoint | Acces | Note |
|---|---|---|
| `GET /` | public | Filtre: `search`, `theme`, `maxPrice` (sau `max_price`), `duration`, `date`. |
| `GET /:id` | public | Include `dates` (doar sesiuni viitoare) și `reviews`. |
| `POST /` | `guide` | `multipart/form-data` cu imagine și câmpul `dates` (JSON cu `date_time`, `max_spots`). |
| `PUT /:id` | `guide` (creatorul) | Actualizează câmpurile text; sesiunile nu se editează prin acest endpoint. |
| `DELETE /:id` | `guide` (creatorul) | Ștergerea de către admin se face prin `/api/admin/tours/:id`. |

### C. Rezervări (`/api/reservations`) – implementat (necesită autentificare)
| Endpoint | Note |
|---|---|
| `POST /` | Tranzacție cu `SELECT ... FOR UPDATE` pe sesiune; `404` sesiune inexistentă, `400` locuri insuficiente sau date invalide, `201` la succes. |
| `GET /my` | Rezervările utilizatorului autentificat, ordonate descrescător după data sesiunii. |
| `PUT /:id/cancel` | Doar titularul (`403` altfel); `400` dacă este deja anulată; eliberează locurile. |

### D. Panou Ghid (`/api/guide`) – implementat (rol `guide`)
| Endpoint | Note |
|---|---|
| `GET /tours` | Tururile proprii. |
| `GET /reservations` | Rezervările la tururile proprii, cu numele și e-mailul turistului. |
| `PUT /reservations/:id/status` | Statusuri acceptate: `confirmed`, `rejected`, `cancelled`; verifică proprietatea rezervării; refuzul/anularea eliberează locurile. |
| `GET /profile`, `PUT /profile` | **Adăugat față de plan:** citirea și actualizarea profilului ghidului (nume, bio, zonă, avatar). |

### E. Recenzii (`/api/reviews`) – adăugat față de plan
| Endpoint | Acces | Note |
|---|---|---|
| `GET /tour/:tour_id` | public | Recenziile turului și statistici (media, numărul total). |
| `POST /` | autentificat | Creează o recenzie; rating între 1 și 5. |

### F. Administrare (`/api/admin`) – adăugat față de plan (rol `admin`)
| Endpoint | Note |
|---|---|
| `GET /users` | Lista utilizatorilor, fără `password_hash`. |
| `DELETE /tours/:id` | Moderare: ștergerea oricărui tur. |
| `DELETE /reviews/:id` | Moderare: ștergerea oricărei recenzii. |

### Convenții generale
- **Format**: JSON; excepție `multipart/form-data` pentru crearea turului și actualizarea profilului ghidului (imagini până la 5 MB).
- **Erori**: obiect JSON de forma `{ "error": "mesaj" }`.
- **Coduri de status folosite**: `200`, `201`, `400` (date invalide), `401` (token lipsă), `403` (token invalid sau rol/proprietar nepotrivit), `404`, `409` (e-mail duplicat), `500`.
- **Securitate**: interogări SQL parametrizate, parole cu `bcrypt`, autorizare pe roluri prin `requireRole` și verificarea proprietății resursei în controllere.
