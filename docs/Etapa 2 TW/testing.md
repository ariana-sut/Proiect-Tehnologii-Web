# Testare – LocalGuide

Acest document descrie scenariile de testare ale aplicației LocalGuide și comportamentul sistemului observat pentru fiecare dintre ele. Scenariile sunt parcurse prin interfața web (`client/`) și prin API-ul REST (`server/`).

---

## Scenariul 1 – Rezervarea unui tur

**Actor principal:** Turist (Maria)

**Descriere:** Maria caută tururi pentru weekend. Filtrează după tema „arhitectură” și data de sâmbătă, deschide un tur de 2 ore și vede că mai sunt 3 locuri libere. Alege 2 locuri, se autentifică și confirmă rezervarea.

**Pași și comportamentul sistemului:**

1. **Căutarea.** În pagina `events.html`, Maria alege tema „Arhitectură” și data de sâmbătă. Frontend-ul trimite `GET /api/tours?theme=arhitectura&date=<data>`, iar serverul returnează doar tururile care au cel puțin o sesiune în ziua respectivă. Fiecare card afișează durata, prețul, tema și numărul de locuri libere.
2. **Detaliile turului.** La deschiderea turului (`tour-detail.html?id=...`), se apelează `GET /api/tours/:id`. Pagina afișează descrierea, ghidul, harta punctului de întâlnire, recenziile și sesiunile viitoare, fiecare cu locurile libere (ex. „3 locuri libere”). Sesiunile fără locuri sunt dezactivate în listă.
3. **Alegerea locurilor.** Maria selectează sesiunea și introduce 2 locuri. Câmpul este limitat în interfață la numărul de locuri libere, iar totalul de plată (preț × locuri) se recalculează automat.
4. **Autentificarea.** Dacă Maria nu este autentificată, la confirmare apare mesajul „Autentifică-te ca turist pentru a rezerva” și este redirecționată către `login.html`. După autentificare (`POST /api/auth/login`), este dusă la `events.html` și își reia căutarea. Conturile care nu sunt de turist primesc mesajul „Doar conturile de turist pot face rezervări.”
5. **Confirmarea rezervării.** Se trimite `POST /api/reservations` cu `tour_date_id` și `spots_reserved: 2`. Serverul rulează o tranzacție care blochează rândul sesiunii (`SELECT ... FOR UPDATE`), verifică disponibilitatea, scade locurile (`available_spots`: 3 → 1) și inserează rezervarea cu statusul `pending`. Răspunsul este `201 Created`.
6. **Rezultat vizibil.** Pagina afișează „Rezervare înregistrată! Status: în așteptare.” și reîncarcă sesiunile, unde apare 1 loc liber. În `my-reservations.html` (`GET /api/reservations/my`), rezervarea apare cu statusul „în așteptare”.

**Cazul concurent – un alt utilizator încearcă să rezerve 2 locuri la aceeași dată:**
Cererea `POST /api/reservations` ajunge pe același rând de sesiune. Datorită `FOR UPDATE`, ea așteaptă finalizarea tranzacției Mariei și apoi citește valoarea actualizată (1 loc liber). Cum 1 < 2, serverul face `ROLLBACK` și răspunde `400 Bad Request` cu mesajul „Ne pare rău, mai sunt doar 1 locuri disponibile.”, afișat în pagină. Nu se modifică nici stocul, nici tabela `reservations`, deci suprarezervarea este imposibilă.

---

## Scenariul 2 – Publicarea unui tur de către un ghid

**Actor principal:** Ghid (Andrei)

**Descriere:** Andrei, ghid voluntar, își creează un cont de ghid și completează profilul. Adaugă un tur nou despre street art, cu preț, durată, punct de întâlnire și o dată disponibilă cu maximum 12 locuri.

**Pași și comportamentul sistemului:**

1. **Crearea contului.** În `register.html`, Andrei alege rolul de ghid. `POST /api/auth/register` salvează utilizatorul cu parola hash-uită (`bcrypt`) și creează automat profilul din tabela `guides` (bio și zonă implicite). Un e-mail deja folosit este respins cu `409`.
2. **Completarea profilului.** În `profile-guide.html`, Andrei își modifică numele, prezentarea, zona de activitate și fotografia (`PUT /api/guide/profile`, `multipart/form-data`). Serverul acceptă doar imagini de maximum 5 MB.
3. **Publicarea turului.** În `dashboard-guide.html`, Andrei completează formularul (titlu, descriere, temă „Street art”, preț, durată, punct de întâlnire, data și numărul maxim de locuri = 12, imagine opțională). Interfața refuză o dată din trecut. Se trimite `POST /api/tours`; serverul verifică rolul `guide`, existența profilului de ghid și datele obligatorii, apoi inserează turul și sesiunea, cu `available_spots` egal cu `max_spots` (12).
4. **Vizibilitate.** Turul apare imediat în lista din `events.html` (și în „Tururile mele” din panou), fără o etapă de aprobare.
5. **Modificarea turului.** Din panou, Andrei poate edita titlul, prețul și punctul de întâlnire (`PUT /api/tours/:id`) sau poate șterge turul împreună cu sesiunile lui (`DELETE /api/tours/:id`).
6. **Turul altui ghid.** Dacă încearcă să modifice sau să șteargă turul altui ghid, serverul nu găsește niciun rând care să corespundă simultan `id`-ului turului și ghidului autentificat și răspunde `404` cu mesajul „Turul nu există sau nu îți aparține.” Un turist sau un vizitator primește `403` / `401` la aceleași rute, prin middleware-ul de roluri.

---

## Scenariul 3 – Gestionarea rezervărilor din panoul ghidului

**Actor principal:** Ghid (Andrei)

**Descriere:** Andrei deschide panoul și vede rezervările pentru următorul tur: 9 locuri ocupate din 12, împărțite între 4 rezervări în așteptare. Confirmă trei rezervări și refuză una.

**Pași și comportamentul sistemului:**

1. **Lista cererilor.** `dashboard-guide.html` apelează `GET /api/guide/reservations`. Serverul returnează doar rezervările la tururile lui Andrei, cu titlul turului, data, numele și e-mailul turistului, numărul de locuri și statusul. Pentru rezervările cu statusul „în așteptare” apar butoanele **Confirmă** și **Refuză**.
2. **Confirmarea.** Pentru fiecare dintre cele trei rezervări, interfața trimite `PUT /api/guide/reservations/:id/status` cu `confirmed`. Statusul devine `confirmed`, iar stocul de locuri nu se modifică, deoarece locurile au fost deja scăzute la momentul rezervării.
3. **Refuzul.** Pentru a patra rezervare se trimite `status: rejected`. Într-o singură tranzacție, serverul blochează rezervarea, o marchează `rejected` și adaugă numărul de locuri rezervate înapoi în `available_spots` al sesiunii. Locurile devin astfel din nou disponibile și pot fi rezervate de alți turiști.
4. **Reîncărcarea panoului.** După fiecare acțiune, lista se reîncarcă și rezervările procesate nu mai afișează butoanele de acțiune.
5. **Protecții.** O rezervare deja refuzată sau anulată nu mai poate fi modificată (`400`), iar un ghid nu poate modifica rezervările altui ghid (`403`).
6. **Vizibil pentru turist.** În `my-reservations.html`, turiștii văd noul status: „confirmată” sau „refuzată”.

---

## Scenariul 4 – Anularea unei rezervări

**Actor principal:** Turist (Ion)

**Descriere:** Ion nu mai poate ajunge la tur. Din secțiunea „Rezervările mele”, el anulează rezervarea.

**Pași și comportamentul sistemului:**

1. **Lista rezervărilor.** Ion deschide `my-reservations.html` (accesibilă doar turiștilor). Pentru rezervările „în așteptare” sau „confirmate” a căror sesiune nu a început încă, apare butonul **Anulează rezervarea**.
2. **Confirmarea acțiunii.** După acceptarea mesajului de confirmare din browser, se trimite `PUT /api/reservations/:id/cancel`.
3. **Procesarea pe server.** Într-o tranzacție, serverul blochează rezervarea (`FOR UPDATE`), verifică dacă îi aparține lui Ion (altfel `403`) și dacă nu este deja anulată (altfel `400`), apoi setează statusul `cancelled` și adaugă locurile rezervate înapoi în `available_spots` al sesiunii. Răspunsul este `200`, cu mesajul că rezervarea a fost anulată și locurile eliberate.
4. **Rezultat vizibil.** În lista lui Ion, rezervarea apare cu statusul „anulată”, fără butonul de anulare. Locurile eliberate se văd imediat în pagina turului.
5. **Panoul ghidului.** La următoarea încărcare a `dashboard-guide.html`, Andrei vede rezervarea cu statusul „anulată”, iar butoanele de confirmare/refuz nu mai sunt afișate.
