# AniVibe

AniVibe to aplikacja dla fanów anime: pozwala odkrywać tytuły, prowadzić
własną watchlistę, śledzić postępy oglądania i korzystać z rekomendacji AI.

**Spis treści:**
[Autorzy](#autorzy-i-zakres-odpowiedzialności) ·
[Opis i funkcje](#opis-problemu-i-główne-funkcje) ·
[Zrzuty ekranu](#zrzuty-ekranu) ·
[Architektura](#architektura) ·
[ERD](#diagram-erd-bazy-danych) ·
[Routing](#routing--endpointy) ·
[Uruchomienie przez Docker](#uruchomienie-przez-docker) ·
[Zmienne środowiskowe](#zmienne-środowiskowe) ·
[Import bazy i dane demonstracyjne](#import-bazy-i-dane-demonstracyjne) ·
[Testy](#testy) ·
[Raport WCAG](#raport-wcag) ·
[Security Bingo](#security-bingo) ·
[Zadanie CRON i wysyłka e-mail](#zadanie-cron-i-wysyłka-e-mail) ·
[Deploy](#deploy) ·
[Więcej informacji](#więcej-informacji)

## Autorzy i zakres odpowiedzialności

| Autor | Zakres |
| --- | --- |
| Filip Turczak | Pomysł i temat, wymagania i decyzje projektowe, kierowanie pracą asystentów AI, przegląd i akceptacja zmian, testowanie aplikacji, prezentacja. |
| Claude (Anthropic), ChatGPT (OpenAI), Gemini (Google) | Asystenci AI użyci w metodzie *vibe coding*: generowanie i poprawianie kodu, testów i dokumentacji według poleceń autora. |

Projekt powstał metodą *vibe coding*: autor opisywał oczekiwane działanie,
sprawdzał wynik w aplikacji i testach oraz decydował o każdej zmianie
przyjętej do repozytorium.

## Opis problemu i główne funkcje

Fani anime oglądają dziesiątki serii z różnych źródeł i łatwo tracą
orientację: co już widzieli, na którym odcinku skończyli i co obejrzeć dalej.
AniVibe łączy w jednym miejscu katalog tytułów, własną listę z postępem
oglądania, oceny, rekomendacje oraz społeczność, w której można dyskutować
i wymieniać się poleceniami.

**Główny proces:** rejestracja lub logowanie → wyszukanie anime w katalogu →
dodanie do watchlisty i zapis obejrzanych odcinków (punkty EXP i poziomy) →
własna ocena, kolekcje i komentarze → rekomendacje na pulpicie i w czacie
katalogowym → rozmowy i moderacja społeczności.

### Funkcjonalności

- Katalog anime ze szczegółami, opisami, okładkami, gatunkami i ocenami źródłowymi.
- Wyszukiwanie po tytule i nazwach alternatywnych, gatunku, formacie oraz
  zakresach liczby odcinków, oceny i roku premiery.
- Sortowanie oceną źródłową, tytułem, odcinkami i rokiem w obu kierunkach;
  domyślnie najlepiej oceniane anime. Paginacja zachowuje wybrane kryteria.
- Czat katalogowy z lokalną Ollamą. Pamięta bieżące wymagania, wyszukuje
  w PostgreSQL i wyświetla karty anime wraz z uzasadnieniem.
- Rejestracja, logowanie i własna watchlista: dodawanie i usuwanie anime,
  statusy „Planowane”, „Oglądam”, „Ukończone”, „Wstrzymane” i „Porzucone”
  oraz zapis obejrzanych odcinków.
- Import własnej listy MyAnimeList z XML/XML.GZ: podgląd i zatwierdzenie,
  zachowanie istniejących danych lub jawna aktualizacja oraz raport i EXP.
- Edycja profilu, zainteresowania i zdjęcie profilowe JPG/PNG do 4 MB.
- Gablotka profilu: do 3 ulubionych anime i 3 zdobytych odznak z animowanym
  neonowym obramowaniem, wyszukiwarką i zapisem na koncie.
- Publiczne profile otwierane przez nazwę lub avatar: poziom, EXP, statystyki
  i watchlista do przeglądania. Przycisk „Napisz wiadomość” otwiera prywatną rozmowę.
- Zakładka „Wiadomości”: własne rozmowy i wysyłanie tekstu, jedna rozmowa na parę
  użytkowników oraz dostęp wyłącznie dla uczestników. Lista i historia mają paginację.
- Licznik nieprzeczytanych wiadomości, blokowanie i odblokowywanie użytkowników,
  zgłaszanie komentarzy i wiadomości oraz panel moderatora do rozpatrywania zgłoszeń.
- Ograniczenia częstotliwości wysyłania wiadomości, dodawania i edycji komentarzy
  oraz zgłoszeń, z ochroną przed szybkim powtarzaniem tej samej treści.
- Komentarze pod anime: publiczna lista z paginacją, dodawanie po zalogowaniu,
  edycja i usuwanie własnych wpisów oraz przejście do profilu autora.
- Odpowiedzi na komentarze w osobnych wątkach, z paginacją i zachowaniem
  cudzych odpowiedzi po usunięciu komentarza otwierającego dyskusję.
  Zakładka „Powiadomienia” informuje autora komentarza o nowych odpowiedziach.
- Like i dislike komentarzy oraz odpowiedzi: publiczne liczniki i jeden
  własny głos na wpis, z możliwością zmiany lub cofnięcia.
- Prywatne kolekcje anime: własne nazwy, opisy i miniatury; jeden tytuł może
  należeć do kilku kolekcji niezależnie od statusu i postępu na watchliście.
- Własne oceny anime w skali 1–10: zapis, zmiana i usuwanie, z podglądem
  na stronie anime, w profilu i na watchliście, niezależnie od ocen katalogowych.
- Oceny społeczności AniVibe: publiczna średnia i liczba ocen na kartach
  anime oraz w szczegółach. Lista głosujących i ich indywidualne oceny
  nie są publikowane; własną ocenę widzi właściciel konta.
- Publiczne rankingi anime: najlepiej oceniane przez społeczność AniVibe
  (domyślnie od 5 ocen) oraz najczęściej oglądane, z filtrami gatunku i roku
  oraz paginacją. Ranking użytkowników i EXP pozostaje osobną funkcją.
- Poziomy i EXP: 5 punktów za odcinek oraz 100 za ukończony tytuł;
  rosnące progi poziomów i aktualny ranking TOP 100 użytkowników.
- Quiz dnia i gra „Rozpoznaj anime” z rankingami oraz osiągnięcia z odznakami.
- Jasny, ciemny i systemowy motyw, sześć języków interfejsu oraz układ
  dostosowany do telefonu i komputera.
- Wiadomość powitalna po rejestracji, przechwytywana lokalnie przez Mailpit.
- Panel administratora: diagnostyka usług, ostatnie błędy, zarządzanie
  rolą moderatora, zgłoszenia prywatnych wiadomości, podgląd braków katalogu
  i historia operacji. Lista kont z usuwaniem zwykłych kont działa przez
  Fetch API (`/admin/users`).
- Zadanie cykliczne (cron) co godzinę usuwa przeterminowane dane bezpieczeństwa
  i nieużywane pliki zdjęć, zapisując wynik w logu.

Watchlistę MyAnimeList można zaimportować ręcznie z pliku. Katalog korzysta
z importowanych ocen.

### Technologie

PHP 8.3, Composer, PostgreSQL 16, HTML, CSS, JavaScript, Nginx, Docker Compose i Ollama.
Node.js służy do pobrania danych katalogu i uruchamiania testów. pgAdmin
i Mailpit ułatwiają lokalną pracę z bazą i pocztą.

## Zrzuty ekranu

Pięć głównych widoków w wersji na komputer (1440 × 900) i na telefon
(390 × 844), w ciemnym motywie, z danymi demonstracyjnymi. Strona startowa
jest widokiem gościa, katalog, anime i watchlista widokami konta `user`,
a panel konta `admin`. Kliknij obraz, aby otworzyć pełny rozmiar.

| Widok | Komputer | Telefon |
| --- | --- | --- |
| Strona startowa | <img src="docs/screenshots/desktop-1-start.png" alt="Strona startowa na komputerze" width="420"> | <img src="docs/screenshots/mobile-1-start.png" alt="Strona startowa na telefonie" width="150"> |
| Katalog z wyszukiwarką | <img src="docs/screenshots/desktop-2-katalog.png" alt="Katalog anime na komputerze" width="420"> | <img src="docs/screenshots/mobile-2-katalog.png" alt="Katalog anime na telefonie" width="150"> |
| Szczegóły anime | <img src="docs/screenshots/desktop-3-anime.png" alt="Szczegóły anime Death Note na komputerze" width="420"> | <img src="docs/screenshots/mobile-3-anime.png" alt="Szczegóły anime Death Note na telefonie" width="150"> |
| Watchlista i poziom | <img src="docs/screenshots/desktop-4-watchlista.png" alt="Watchlista na komputerze" width="420"> | <img src="docs/screenshots/mobile-4-watchlista.png" alt="Watchlista na telefonie" width="150"> |
| Panel administratora | <img src="docs/screenshots/desktop-5-panel-admina.png" alt="Panel administratora na komputerze" width="420"> | <img src="docs/screenshots/mobile-5-panel-admina.png" alt="Panel administratora na telefonie" width="150"> |

## Architektura

AniVibe to aplikacja w PHP bez frameworka, zbudowana w układzie MVC
z warstwą serwisów i repozytoriów. Każde żądanie przechodzi tę samą drogę:

```mermaid
flowchart LR
    Browser["Przeglądarka<br>HTML, CSS, JS, Fetch"] -->|HTTPS| Nginx["Nginx<br>usługa server"]
    Nginx -->|FastCGI| Index["public/index.php<br>sesja, obsługa błędów, kontrola bana"]
    Index --> Router["Routing<br>metoda HTTP i wzorzec adresu"]
    Router --> Factory["ControllerFactory"]
    Factory --> Controller["Kontrolery<br>src/controllers"]
    Controller --> Service["Serwisy<br>src/Service"]
    Controller --> Repository["Repozytoria<br>src/repositories"]
    Service --> Repository
    Repository -->|"PDO, zapytania z parametrami"| DB[("PostgreSQL")]
    Controller --> View["Widoki<br>public/views"]
    Service --> Mail["Mailer → SMTP / Mailpit"]
    Service --> Chat["ChatModel → Ollama"]
    Cron["Usługa cron"] --> Cleanup["scripts/cleanup.php"]
    Cleanup --> Service
```

| Warstwa | Katalog | Odpowiedzialność |
| --- | --- | --- |
| Punkt wejścia | [public/index.php](public/index.php) | Ustawienia sesji i błędów, rejestracja tras, kontrola blokady konta, odpowiedzi 404/405/500. |
| Router | [src/Routing.php](src/Routing.php) | Dopasowanie metody HTTP i wzorca adresu, walidacja `{id}` jako liczby, atrybut `#[AllowedMethods]`. |
| Fabryka | [src/ControllerFactory.php](src/ControllerFactory.php) | Tworzenie kontrolera i jego zależności; jedno połączenie z bazą na żądanie, otwierane dopiero przy pierwszym użyciu. |
| Kontrolery | [src/controllers](src/controllers) | Uprawnienia, CSRF, odczyt formularza, wybór kodu HTTP i widoku. |
| Serwisy | [src/Service](src/Service) | Logika aplikacji: hasła, limity, EXP, rekomendacje, upload, poczta, czat. |
| Repozytoria | [src/repositories](src/repositories) | Cały SQL, zawsze z parametrami; transakcje przez wspólną klasę `Transaction`. |
| Modele | [src/models](src/models) | Obiekty kryteriów wyszukiwania i paginacja. |
| Widoki | [public/views](public/views) | HTML z danymi zabezpieczonymi przez `$escape()`; wspólny nagłówek, nawigacja i stopka w `partials`. |

**Kierunek zależności** jest jednostronny: kontrolery korzystają z serwisów
i repozytoriów, serwisy z repozytoriów, a repozytoria tylko z PDO. Widoki
dostają gotowe dane i nie wykonują zapytań. Usługi zewnętrzne są ukryte za
interfejsami [Mailer](src/Service/Mailer.php) i
[ChatModel](src/Service/ChatModel.php), więc można je podmienić bez zmian
w kontrolerach.

### Przepływ przykładowego żądania: ocena anime

1. Formularz w [anime-details.html.php](public/views/anime-details.html.php#L98)
   wysyła `POST /anime/{id}/rating` z oceną i tokenem CSRF.
2. Nginx przekazuje żądanie do PHP-FPM. [index.php](public/index.php#L180)
   otwiera transakcję żądania i sprawdza, czy konto nie jest zablokowane
   ([AccountAccessGuard](src/Service/AccountAccessGuard.php#L16)).
3. [Routing::dispatch](src/Routing.php#L71) dopasowuje trasę zarejestrowaną
   w [index.php](public/index.php#L101); fragment `{id}` przyjmuje tylko cyfry
   ([wzorzec](src/Routing.php#L60)), więc `/anime/abc/rating` kończy się 404.
4. [ControllerFactory](src/ControllerFactory.php#L130) tworzy `AnimeController`
   z repozytoriami przekazanymi jako leniwe zależności.
5. [AnimeController::changeRating](src/controllers/AnimeController.php#L429)
   wymaga zalogowania, sprawdza token CSRF (403), istnienie anime i zakres
   oceny 1–10 (422 z komunikatem w formularzu).
6. [RatingRepository::saveForUser](src/repositories/RatingRepository.php#L96)
   zapisuje ocenę zapytaniem `INSERT … ON CONFLICT … DO UPDATE` z parametrami.
7. [AppController::redirect](src/controllers/AppController.php#L111) zatwierdza
   transakcję żądania i odpowiada przekierowaniem 303 na stronę anime (inne
   odpowiedzi zatwierdza [index.php](public/index.php#L224)). Kolejne żądanie
   `GET` wyświetla nową średnią społeczności.

## Diagram ERD bazy danych

Diagram wygenerowano z rzeczywistego schematu bazy utworzonej przez migracje
z katalogu `database/`: 34 tabele i 53 klucze obce wraz z ich akcją
`ON DELETE`. Pokazuje klucze główne (PK), obce (FK) i unikalne (UK); przy
tabelach `users` i `anime` tylko najważniejsze kolumny. Pełny schemat zawiera
[database/export/anivibe.sql](database/export/anivibe.sql).

```mermaid
erDiagram
    anime ||--o{ anime_collection_items : "anime_id CASCADE"
    anime ||--o{ anime_comments : "anime_id CASCADE"
    anime ||--o{ anime_external_ids : "anime_id CASCADE"
    anime ||--o{ anime_genres : "anime_id CASCADE"
    anime ||--o{ user_anime_experience : "anime_id CASCADE"
    anime ||--o{ user_anime_ratings : "anime_id CASCADE"
    anime ||--o{ user_showcase_anime : "anime_id CASCADE"
    anime ||--o{ user_watchlist : "anime_id NO ACTION"
    anime_clue_attempts ||--o{ anime_clue_answers : "user_id, game_id CASCADE"
    anime_collections ||--o{ anime_collection_items : "collection_id CASCADE"
    anime_comments |o--o{ anime_comments : "parent_id CASCADE"
    anime_comments ||--o{ comment_reactions : "comment_id CASCADE"
    anime_comments ||--o| comment_reply_notifications : "reply_id CASCADE"
    anime_comments |o--o{ moderation_actions : "comment_id SET NULL"
    community_reports |o--o{ moderation_actions : "report_id SET NULL"
    daily_anime_clues ||--o{ anime_clue_attempts : "game_id NO ACTION"
    daily_quizzes ||--o{ quiz_attempts : "quiz_id NO ACTION"
    genres ||--o{ anime_genres : "genre_id CASCADE"
    moderation_actions ||--o| moderation_notices : "action_id NO ACTION"
    private_conversations ||--o{ private_message_reads : "conversation_id CASCADE"
    private_conversations ||--o{ private_messages : "conversation_id CASCADE"
    user_achievements ||--o{ user_showcase_badges : "user_id, achievement_code CASCADE"
    user_bans |o--o{ moderation_actions : "ban_id SET NULL"
    users |o--o{ admin_actions : "actor_id SET NULL"
    users |o--o{ admin_actions : "target_id SET NULL"
    users ||--o{ anime_clue_attempts : "user_id CASCADE"
    users ||--o{ anime_collections : "user_id CASCADE"
    users ||--o{ anime_comments : "user_id CASCADE"
    users ||--o{ comment_reactions : "user_id CASCADE"
    users ||--o{ comment_reply_notifications : "user_id CASCADE"
    users ||--o{ community_activity : "user_id CASCADE"
    users ||--o{ community_reports : "reporter_id CASCADE"
    users |o--o{ community_reports : "reported_user_id SET NULL"
    users |o--o{ community_reports : "resolved_by SET NULL"
    users |o--o{ moderation_actions : "moderator_id SET NULL"
    users |o--o{ moderation_actions : "user_id SET NULL"
    users ||--o{ moderation_notices : "user_id CASCADE"
    users ||--o{ private_conversations : "first_user_id CASCADE"
    users ||--o{ private_conversations : "second_user_id CASCADE"
    users ||--o{ private_message_reads : "user_id CASCADE"
    users ||--o{ private_messages : "sender_id CASCADE"
    users ||--o{ quiz_attempts : "user_id CASCADE"
    users ||--o{ user_achievements : "user_id CASCADE"
    users ||--o{ user_anime_experience : "user_id CASCADE"
    users ||--o{ user_anime_ratings : "user_id CASCADE"
    users ||--o{ user_bans : "user_id CASCADE"
    users |o--o{ user_bans : "moderator_id SET NULL"
    users |o--o{ user_bans : "revoked_by SET NULL"
    users ||--o{ user_blocks : "blocker_id CASCADE"
    users ||--o{ user_blocks : "blocked_id CASCADE"
    users ||--o| user_email_changes : "user_id CASCADE"
    users ||--o{ user_showcase_anime : "user_id CASCADE"
    users ||--o{ user_watchlist : "user_id CASCADE"
    admin_actions {
        bigint id PK
        bigint actor_id FK
        varchar actor_name
        bigint target_id FK
        varchar target_name
        varchar action
        jsonb details
        timestamptz created_at
    }
    anime {
        bigint id PK
        integer mal_id UK
        varchar title
        text cover_url
        integer episodes
        numeric score
        smallint release_year
        varchar media_type
    }
    anime_clue_answers {
        bigint user_id PK, FK
        bigint game_id PK, FK
        smallint round_index PK
        text answer
        boolean correct
        smallint points
        smallint hints_used
        boolean skipped
        timestamptz answered_at
    }
    anime_clue_attempts {
        bigint user_id PK, FK
        bigint game_id PK, FK
        smallint round_index
        smallint hints_used
        smallint score
        smallint correct_count
        timestamptz completed_at
        jsonb wrong_answers
    }
    anime_collection_items {
        bigint collection_id PK, FK
        bigint anime_id PK, FK
        timestamptz added_at
    }
    anime_collections {
        bigint id PK
        bigint user_id FK
        varchar name
        varchar description
        boolean is_default
        timestamptz created_at
    }
    anime_comments {
        bigint id PK
        bigint anime_id FK
        bigint user_id FK
        text body
        timestamptz created_at
        timestamptz updated_at
        timestamptz moderated_at
        bigint parent_id FK
        timestamptz deleted_at
    }
    anime_external_ids {
        varchar provider PK
        varchar external_id PK
        bigint anime_id FK
    }
    anime_genres {
        bigint anime_id PK, FK
        integer genre_id PK, FK
    }
    comment_reactions {
        bigint user_id PK, FK
        bigint comment_id PK, FK
        smallint value
        timestamptz updated_at
    }
    comment_reply_notifications {
        bigint id PK
        bigint user_id FK
        bigint reply_id FK, UK
        timestamptz created_at
        timestamptz read_at
    }
    community_activity {
        bigint id PK
        bigint user_id FK
        varchar action
        char content_hash
        timestamptz created_at
    }
    community_reports {
        bigint id PK
        bigint reporter_id FK
        bigint reported_user_id FK
        varchar target_type
        bigint target_id
        text snapshot
        text reason
        varchar status
        timestamptz created_at
        bigint resolved_by FK
        timestamptz resolved_at
    }
    daily_anime_clues {
        bigint id PK
        date game_date UK
        jsonb entries
        timestamptz created_at
    }
    daily_quizzes {
        bigint id PK
        date quiz_date UK
        jsonb questions
        timestamptz created_at
    }
    genres {
        integer id PK
        integer source_id UK
        varchar name
    }
    login_attempts {
        bigint id PK
        char email_hash
        char ip_hash
        timestamptz attempted_at
    }
    moderation_actions {
        bigint id PK
        bigint moderator_id FK
        varchar moderator_name
        bigint user_id FK
        varchar user_name
        varchar action_type
        bigint comment_id FK
        bigint report_id FK
        bigint ban_id FK
        text anime_title
        text reason
        timestamptz ends_at
        varchar request_key
        timestamptz created_at
    }
    moderation_notices {
        bigint id PK
        bigint user_id FK
        bigint action_id FK, UK
        timestamptz created_at
        timestamptz read_at
    }
    private_conversations {
        bigint id PK
        bigint first_user_id FK
        bigint second_user_id FK
        timestamptz created_at
    }
    private_message_reads {
        bigint user_id PK, FK
        bigint conversation_id PK, FK
        bigint last_read_message_id
    }
    private_messages {
        bigint id PK
        bigint conversation_id FK
        bigint sender_id FK
        text body
        timestamptz created_at
        timestamptz moderated_at
    }
    projects {
        bigint id PK
        varchar title
        text description
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
    quiz_attempts {
        bigint user_id PK, FK
        bigint quiz_id PK, FK
        smallint score
        jsonb answers
        timestamptz completed_at
    }
    user_achievements {
        bigint user_id PK, FK
        varchar achievement_code PK
        timestamptz unlocked_at
    }
    user_anime_experience {
        bigint user_id PK, FK
        bigint anime_id PK, FK
        integer watched
        boolean completed
        timestamptz updated_at
    }
    user_anime_ratings {
        bigint user_id PK, FK
        bigint anime_id PK, FK
        smallint rating
        timestamptz updated_at
    }
    user_bans {
        bigint id PK
        bigint user_id FK
        bigint moderator_id FK
        text reason
        timestamptz starts_at
        timestamptz ends_at
        timestamptz revoked_at
        bigint revoked_by FK
        text revoke_reason
    }
    user_blocks {
        bigint blocker_id PK, FK
        bigint blocked_id PK, FK
        timestamptz created_at
    }
    user_email_changes {
        bigint user_id PK, FK
        varchar new_email
        char token_hash
        varchar password_hash
        timestamptz requested_at
        timestamptz expires_at
    }
    user_showcase_anime {
        bigint user_id PK, FK
        smallint position PK
        bigint anime_id FK
    }
    user_showcase_badges {
        bigint user_id PK, FK
        smallint position PK
        varchar achievement_code FK
    }
    user_watchlist {
        bigint user_id PK, FK
        integer anime_id PK, FK
        varchar status
        integer watched
    }
    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        timestamp created_at
        boolean is_moderator
        varchar language
        boolean is_admin
        varchar avatar_path
    }
```

### Akcje na referencjach

| Zachowanie | Gdzie | Uzasadnienie |
| --- | --- | --- |
| `CASCADE` | Dane należące do konta lub anime: watchlista, oceny, EXP, komentarze, reakcje, kolekcje, rozmowy, wiadomości, blokady, osiągnięcia, gablotka, próby quizu | Usunięcie właściciela usuwa jego dane, więc nie zostają rekordy bez właściciela. |
| `SET NULL` | Historia: `moderation_actions`, `community_reports.reported_user_id` i `resolved_by`, `user_bans.moderator_id` i `revoked_by`, `admin_actions` | Decyzje moderacji i administracji zostają jako ślad audytowy po usunięciu konta; `admin_actions` zapisuje też nazwy wykonawcy i celu jako migawkę. |
| `NO ACTION` | `daily_quizzes` → `quiz_attempts`, `daily_anime_clues` → `anime_clue_attempts`, `moderation_actions` → `moderation_notices`, `anime` → `user_watchlist` | Nie da się usunąć gry dnia z wynikami, decyzji z wysłanym powiadomieniem ani anime z czyjejś watchlisty: aplikacja nigdy tego nie robi, a baza chroni przed przypadkiem. |

Klucze złożone pilnują reguł, których nie wyrazi pojedyncza kolumna:
odpowiedź `anime_comments (parent_id, anime_id)` musi dotyczyć tego samego
anime co komentarz główny, a odznaka w gablotce
`user_showcase_badges (user_id, achievement_code)` musi być zdobyta przez to
samo konto.

### Wyzwalacze, funkcje i transakcje

- Wyzwalacz `anime_comments_parent_guard` z funkcją
  `enforce_anime_comment_parent()` ([migracja 16](database/16-comment-replies.sql))
  pozwala odpowiadać tylko na aktywny komentarz główny tego samego anime.
  Na danych demo zobaczysz to tak (próba odpowiedzi na odpowiedź kończy się
  błędem „Replies require an active top-level comment”):

  ```cmd
  docker compose exec db sh -c "psql -U $POSTGRES_USER -d $POSTGRES_DB -c \"INSERT INTO anime_comments (anime_id, user_id, parent_id, body) SELECT anime_id, user_id, id, 'test' FROM anime_comments WHERE parent_id IS NOT NULL LIMIT 1\""
  ```

- Funkcja `anime_search_text()` ([migracja 7](database/07-anime-catalog-search.sql))
  buduje kolumnę wyszukiwania z tytułu i nazw alternatywnych.
- Transakcje: każde zalogowane żądanie działa w jednej transakcji
  ([AccountAccessGuard](src/Service/AccountAccessGuard.php)), a operacje
  wieloetapowe w repozytoriach korzystają z
  [Transaction::run](src/repositories/Transaction.php) (np. zmiana roli razem
  z wpisem historii, rozpoczęcie rozmowy z pierwszą wiadomością). Blokady
  doradcze PostgreSQL szeregują bany, import katalogu i zadanie czyszczące.

## Routing / endpointy

Trasy są zarejestrowane w [public/index.php](public/index.php) wywołaniami
`$routing->get()` i `$routing->post()`. [Routing](src/Routing.php) zamienia
każdy wzorzec na wyrażenie regularne: zwykłe fragmenty muszą pasować
dosłownie, a fragment w klamrach, np. `{id}`, staje się nazwaną grupą
przyjmującą tylko cyfry. Dopasowana wartość trafia do akcji kontrolera jako
`int`. Akcja może też zawęzić metody atrybutem `#[AllowedMethods]`.

| Przypadek | Przykład | Odpowiedź |
| --- | --- | --- |
| Trasa statyczna | `GET /anime/ranking` | 200 |
| Parametr ścieżki z walidacją | `GET /anime/42` | 200, gdy anime istnieje |
| Niepoprawny identyfikator | `GET /anime/abc` | 404 (wzorzec przyjmuje tylko cyfry) |
| Nieistniejący identyfikator | `GET /anime/999999999` | 404 (kontroler nie znajduje rekordu) |
| Parametry zapytania | `GET /anime?q=naruto&genre=1&sort=score_desc&page=2` | 200, filtrowanie i paginacja |
| Błędny parametr zapytania | `GET /anime?page=abc`, `GET /anime?year_min=1800` | 400 z komunikatem przy formularzu |
| Niedozwolona metoda | `GET /logout` | 405 z nagłówkiem `Allow: POST` |
| Brak uprawnień | `GET /admin` jako zwykły użytkownik | 403 |
| Brak zalogowania | `GET /profile` | 303 na `/login` |

Parametry zapytania katalogu: `q`, `genre`, `type`, `episodes_min`,
`episodes_max`, `score_min`, `score_max`, `year_min`, `year_max`, `sort`
i `page`; rankingu: `mode`, `genre`, `year`, `min_votes` i `page`.

**Endpointy dla Fetch API (JSON):** `GET /notifications` (liczniki
nieprzeczytanych, odświeżane w tle), `POST /messages/{id}/read`,
`POST /profile/theme` (zapis motywu), `GET /guess/suggestions?q=`
(podpowiedzi tytułów), `GET /profile/showcase/anime?q=` (wyszukiwarka
gablotki) oraz `GET /api/users` i `DELETE /api/users/{id}` (lista i usuwanie
kont w panelu administratora, opis w
[docs/admin-panel.md](docs/admin-panel.md#zarządzanie-kontami-przez-fetch-api)).
Odpowiadają kodem HTTP adekwatnym do wyniku (np. 204, 401, 403, 404, 422).

<details>
<summary>Wszystkie trasy (102)</summary>

| Metoda | Ścieżka | Kontroler::akcja |
| --- | --- | --- |
| GET | `/` | Default::index |
| POST | `/language` | Language::save |
| GET, POST | `/login` | Auth::login |
| GET, POST | `/register` | Auth::register |
| POST | `/logout` | Auth::logout |
| GET | `/dashboard` | Dashboard::index |
| GET, POST | `/quiz` | Quiz::index |
| GET | `/quiz/ranking` | Quiz::ranking |
| GET | `/achievements` | Achievement::index |
| GET | `/guess` | AnimeClue::index |
| GET | `/guess/suggestions` | AnimeClue::suggestions |
| GET | `/guess/ranking` | AnimeClue::ranking |
| POST | `/guess/reveal` | AnimeClue::reveal |
| POST | `/guess/answer` | AnimeClue::answer |
| POST | `/guess/skip` | AnimeClue::skip |
| GET | `/ranking` | Ranking::index |
| GET | `/users/{id}` | Profile::show |
| GET | `/anime` | Anime::index |
| GET | `/anime/ranking` | AnimeRanking::index |
| GET | `/anime/{id}` | Anime::show |
| POST | `/anime/{id}/comments` | Anime::createComment |
| GET | `/anime/{id}/comments/{commentId}` | Anime::showCommentThread |
| POST | `/anime/{id}/comments/{commentId}/replies` | Anime::replyComment |
| POST | `/anime/{id}/comments/{commentId}/reaction` | CommentReaction::react |
| POST | `/anime/{id}/comments/{commentId}/edit` | Anime::updateComment |
| POST | `/anime/{id}/comments/{commentId}/delete` | Anime::deleteComment |
| POST | `/anime/{id}/rating` | Anime::saveRating |
| POST | `/anime/{id}/rating/remove` | Anime::removeRating |
| POST | `/anime/{id}/collections` | Anime::addToCollections |
| POST | `/anime/{id}/collections/create` | Anime::createCollection |
| GET | `/chat` | Chat::index |
| POST | `/chat` | Chat::submit |
| GET | `/messages` | Message::index |
| GET | `/messages/blocked` | Community::blocked |
| GET, POST | `/messages/new/{id}` | Message::compose |
| GET, POST | `/messages/{id}` | Message::show |
| POST | `/messages/{id}/read` | Community::read |
| GET | `/notifications` | Community::notifications |
| GET | `/notifications/comments` | ReplyNotification::index |
| POST | `/notifications/comments/{id}/read` | ReplyNotification::read |
| POST | `/notifications/comments/read-all` | ReplyNotification::readAll |
| POST | `/users/{id}/block` | Community::block |
| POST | `/users/{id}/unblock` | Community::unblock |
| GET, POST | `/reports/comment/{id}` | Community::reportComment |
| GET, POST | `/reports/message/{id}` | Community::reportMessage |
| GET | `/moderation` | Moderation::index |
| POST | `/moderation/reports/{id}/resolve` | Moderation::resolve |
| POST | `/moderation/reports/{id}/dismiss` | Moderation::dismissReport |
| POST | `/moderation/comments/{id}/remove` | Moderation::removeComment |
| POST | `/moderation/comments/{id}/warn` | Moderation::warnComment |
| POST | `/moderation/users/{id}/ban` | Moderation::banUser |
| POST | `/moderation/bans/{id}/revoke` | Moderation::revokeBan |
| GET | `/account/banned` | Moderation::banned |
| GET | `/account/notices` | Moderation::notices |
| POST | `/account/notices/{id}/read` | Moderation::readNotice |
| GET, POST | `/profile` | Profile::index |
| GET, POST | `/profile/showcase` | ProfileShowcase::index |
| GET | `/profile/showcase/anime` | ProfileShowcase::anime |
| GET, POST | `/settings` | Settings::index |
| POST | `/settings/accessibility` | Settings::accessibility |
| POST | `/settings/password` | SecuritySettings::changePassword |
| POST | `/settings/email` | SecuritySettings::requestEmailChange |
| GET, POST | `/settings/email/confirm` | SecuritySettings::confirmEmail |
| POST | `/settings/privacy` | PrivacySettings::save |
| POST | `/settings/appearance/reset` | Settings::resetAppearance |
| POST | `/profile/avatar` | Profile::uploadAvatar |
| GET | `/profile/import` | MalImport::index |
| POST | `/profile/import/preview` | MalImport::preview |
| POST | `/profile/import/confirm` | MalImport::confirm |
| POST | `/profile/import/cancel` | MalImport::cancel |
| GET | `/profile/collections` | Collection::index |
| POST | `/profile/collections` | Collection::create |
| GET | `/profile/collections/{id}` | Collection::show |
| POST | `/profile/collections/{id}` | Collection::update |
| POST | `/profile/collections/{id}/remove` | Collection::removeAnime |
| GET | `/avatars/{id}` | Profile::avatar |
| POST | `/profile/theme` | Profile::theme |
| GET | `/watchlist` | Profile::watchlist |
| POST | `/watchlist` | Profile::saveWatchlist |
| POST | `/watchlist/remove` | Profile::removeWatchlist |
| GET | `/admin` | Admin::index |
| POST | `/admin/diagnostics` | Admin::checkDiagnostics |
| POST | `/admin/mail-test` | Admin::testMail |
| POST | `/admin/users/{id}/moderator` | Admin::changeModerator |
| POST | `/admin/reports/{id}/dismiss` | Admin::dismissMessageReport |
| POST | `/admin/reports/{id}/hide` | Admin::hideReportedMessage |
| GET | `/admin/users` | Admin::usersPanel |
| GET | `/api/users` | UserApi::index |
| DELETE | `/api/users/{id}` | UserApi::delete |
| GET | `/projects` | Project::index |
| GET | `/projects/{id}` | Project::show |
</details>

## Uruchomienie przez Docker

Poniższe polecenia wykonuj w **Windows CMD (Wiersz polecenia)**, w katalogu
projektu. Instrukcja dotyczy nowej instalacji na lokalnym komputerze.

### 1. Zainstaluj wymagane narzędzia

1. Zainstaluj [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/)
   i skonfiguruj kontenery Linux z WSL 2 zgodnie z instrukcją instalatora.
   Uruchom Docker Desktop i zaczekaj na gotowość silnika.
2. Zainstaluj [Node.js w wersji LTS](https://nodejs.org/en/download).
   Jest potrzebny do pobrania pełnego katalogu anime i do testów.
3. Po instalacji otwórz nowe okno CMD i sprawdź:

```cmd
docker compose version
node --version
```

PHP, Composer, PostgreSQL i Nginx uruchomią się w kontenerach. Nie trzeba
instalować ich osobno ani wykonywać `npm install`. Przy pierwszym uruchomieniu
potrzebne jest połączenie z internetem do pobrania obrazów i danych anime;
okładki są ładowane ze źródłowych serwerów również podczas przeglądania.

### 2. Pobierz ZIP z GitHuba

1. Na stronie tego repozytorium kliknij **Code → Download ZIP**.
2. Rozpakuj archiwum, np. do `C:\projekty\anivibe`.
3. Otwórz CMD i przejdź do rozpakowanego katalogu:

```cmd
cd /d "C:\projekty\anivibe"
```

Dostosuj ścieżkę do swojego komputera. W tym katalogu muszą znajdować się
`docker-compose.yaml`, `composer.json` i `.env.example`. Git nie jest wymagany
przy pobieraniu projektu jako ZIP.

### 3. Przygotuj konfigurację lokalną

Utwórz własny plik `.env` na podstawie dołączonego szablonu:

```cmd
copy .env.example .env
notepad .env
```

Zmień `POSTGRES_PASSWORD` i `PGADMIN_DEFAULT_PASSWORD` na własne hasła,
a `PGADMIN_DEFAULT_EMAIL` na adres do logowania do pgAdmin. Zapisz plik
pod nazwą `.env`, bez końcówki `.txt`. Pozostałe wartości możesz pozostawić
zgodne z szablonem; opisuje je sekcja [Zmienne środowiskowe](#zmienne-środowiskowe).

Hasła te dotyczą lokalnej bazy i pgAdmin, a nie kont w AniVibe.
Plik `.env` jest ignorowany przez Git i nie trafia do obrazów Dockera.

### 4. Zbuduj i uruchom usługi

```cmd
docker compose up -d --build
docker compose ps
docker compose exec php php scripts/check-postgres.php
```

Pierwsza budowa pobiera obrazy i przygotowuje PHP, więc może potrwać kilka
minut. Usługa `db` powinna być `healthy`, a pozostałe uruchomione. Kontener
`php` przy starcie sam instaluje autoloader Composera i przygotowuje katalogi
logów i zdjęć, więc nie trzeba wykonywać `composer install`. Usługa `cron`
uruchamia [zadanie czyszczące](docs/maintenance.md). Polecenie uruchamia też
Ollamę; samą aplikację bez czatu AI uruchomisz poleceniem
`docker compose up -d --build db php server mailpit cron`.

| Usługa | Rola | Porty na komputerze |
| --- | --- | --- |
| `server` | Nginx: HTTPS, pliki statyczne, przekazanie PHP do `php:9000` | `8080` (przekierowanie), `8443` |
| `php` | PHP-FPM z aplikacją | — |
| `cron` | Zadanie czyszczące co godzinę | — |
| `db` | PostgreSQL 16, dane w wolumenie `pg-data` | `5433` |
| `mailpit` | Przechwytywanie poczty | `8025` |
| `ollama` | Model językowy czatu katalogowego | `127.0.0.1:11434` |
| `pgadmin-wdpai` | Podgląd bazy | `5050` |

Kontenery komunikują się w sieci `pg-network` po nazwach usług (np. PHP łączy
się z bazą pod adresem `db:5432`).

Przy pierwszym starcie pustej bazy PostgreSQL automatycznie wykonuje skrypty
z katalogu `database/`: tworzy schemat, zapisuje **6 początkowych anime**
i [konta demonstracyjne](#konta-demonstracyjne) z przykładową aktywnością.
Nie trzeba ręcznie wykonywać migracji na nowej bazie.

Ollamę uruchom zgodnie z [instrukcją czatu katalogowego](docs/catalog-chat.md),
jeśli chcesz korzystać z rekomendacji na stronie `/chat`.

### 5. Otwórz aplikację

| Usługa | Domyślny adres | Zastosowanie |
| --- | --- | --- |
| AniVibe | [localhost:8443](https://localhost:8443) | Strona aplikacji (HTTP z portu 8080 przekierowuje na HTTPS) |
| Katalog | [localhost:8443/anime](https://localhost:8443/anime) | Wyszukiwanie anime i liczba pozycji po imporcie |
| Mailpit | [localhost:8025](http://localhost:8025) | Podgląd lokalnych wiadomości powitalnych |
| pgAdmin | [localhost:5050](http://localhost:5050) | Opcjonalny podgląd bazy danych |

Aplikacja działa tylko przez HTTPS. Przy pierwszym starcie kontener `server`
tworzy w `docker/nginx/certs` (katalog ignorowany przez Git) lokalny urząd
certyfikacji `anivibe-ca.crt` i podpisany nim certyfikat dla `localhost`.
Aby przeglądarka nie pokazywała ostrzeżenia „Połączenie nie jest prywatne”,
raz dodaj ten urząd do zaufanych na swoim koncie Windows i uruchom
przeglądarkę ponownie:

```cmd
certutil -user -addstore Root docker\nginx\certs\anivibe-ca.crt
```

Windows poprosi o potwierdzenie. Urząd może poświadczać wyłącznie
`localhost` i adresy `127.x.x.x`, więc nie wpływa na inne strony. Nie
udostępniaj pliku `anivibe-ca.key`. Usunięcie zaufania:
`certutil -user -delstore Root "AniVibe local development CA"`.
Własny certyfikat (np. z `mkcert`) zapisz jako `localhost.crt` i
`localhost.key` w tym katalogu, a następnie wykonaj `docker compose restart server`.

Zaloguj się [kontem demonstracyjnym](#konta-demonstracyjne) albo wejdź
w **Zarejestruj się** i utwórz własne konto. Następnie otwórz **Odkrywaj**,
wybierz anime i dodaj je do watchlisty. W **Ulubionych** możesz zmienić status
i postęp oglądania, a w **Profilu** ustawić dane i zdjęcie. Katalog można
przeglądać również bez logowania. Pełny katalog wymaga
[importu](#pełny-katalog-anime).

Jeżeli chcesz obejrzeć bazę w pgAdmin, zaloguj się wartościami
`PGADMIN_DEFAULT_EMAIL` i `PGADMIN_DEFAULT_PASSWORD` z własnego `.env`.
Dodaj serwer o dowolnej nazwie, z hostem **`db`**, portem **`5432`** oraz
nazwą bazy, użytkownikiem i hasłem z `POSTGRES_DB`, `POSTGRES_USER`
i `POSTGRES_PASSWORD`. Program zainstalowany bezpośrednio na Windows łączy
się natomiast przez `localhost:5433` przy domyślnej konfiguracji.

### Kolejne uruchomienia i zatrzymanie

Uruchom Docker Desktop, otwórz CMD w katalogu projektu i włącz istniejące
kontenery:

```cmd
docker compose start db php server mailpit cron pgadmin-wdpai
```

Aby zatrzymać środowisko:

```cmd
docker compose stop
```

Nie trzeba ponownie pobierać katalogu ani wykonywać importu. Do zwykłego
restartu możesz też użyć `docker compose restart`.

**Baza zapisuje dane w nazwanym wolumenie `pg-data`.** Jego nazwa w Dockerze
zależy od nazwy projektu Compose, np. `my-app_pg-data`. Do codziennej pracy
używaj `stop` i `start`. Zwykłe `docker compose down` i ponowne `up` również
zachowują bazę, jeśli używasz tej samej nazwy projektu.

Zdjęcia profilowe leżą w katalogu projektu, w `storage/uploads` (ignorowanym
przez Git), więc kopia zapasowa obejmuje bazę i ten katalog.

`docker compose down -v` usuwa wolumen i dane bazy. Polecenie
`docker volume prune -a` może usunąć nieużywany nazwany wolumen.
Przed usuwaniem wolumenów wykonaj kopię zapasową.

Jeśli aktualizujesz starszą instalację z anonimowym wolumenem, najpierw
wykonaj kopię starej bazy i przenieś ją do nazwanego wolumenu. Samo podłączenie
pustego `pg-data` nie przenosi kont, watchlist ani katalogu. Szczegóły są w
[opisie przechowywania danych](docs/postgresql-environment.md#przechowywanie-danych).

### Najczęstsze problemy

| Problem | Co sprawdzić |
| --- | --- |
| Nie znaleziono `docker` lub `node` | Dokończ instalację narzędzia i otwórz nowe okno CMD. |
| Docker nie może połączyć się z silnikiem | Uruchom Docker Desktop i zaczekaj na jego gotowość; projekt wymaga kontenerów Linux. |
| Brak `vendor/autoload.php` | Kontener `php` instaluje go przy starcie; sprawdź `docker compose logs php` i uruchom go ponownie poleceniem `docker compose restart php`. |
| Katalog pokazuje tylko 6 anime | Na nowej instalacji wykonaj [import katalogu](#pełny-katalog-anime). Jeśli katalog był już zaimportowany, najpierw sprawdź podłączenie właściwego wolumenu i odzyskaj poprzednią bazę; sam import nie przywróci kont ani watchlist. |
| Brak `manifest.json` | Najpierw zakończ pobieranie poleceniem Node.js; sprawdź dostęp do GitHuba i Hugging Face. |
| Port jest zajęty | Zmień odpowiedni port w `.env`: `APP_PORT`, `POSTGRES_PORT`, `PGADMIN_PORT` lub `MAILPIT_PORT`, a potem ponów polecenie `up` z kroku 4. Adres w przeglądarce musi używać nowego portu. |
| Brakuje tabel w istniejącej bazie | Skrypty inicjalizacyjne działają tylko na pustej bazie. Zastosuj brakujące migracje według [instrukcji bazy](docs/authentication.md#przygotowanie-bazy). |

Logi i kontrolę połączenia z bazą sprawdzisz poleceniami:

```cmd
docker compose logs --tail=50 server php db
docker compose exec php php scripts/check-postgres.php
```

## Zmienne środowiskowe

Konfiguracja zależna od środowiska pochodzi z pliku `.env` (szablon:
[.env.example](.env.example)). Docker Compose przekazuje ją do kontenerów,
a PHP odczytuje ją w [config.php](config.php) funkcją `getenv`. W kodzie nie
ma haseł ani kluczy.

| Zmienna | Domyślnie | Znaczenie |
| --- | --- | --- |
| `APP_PORT`, `APP_HTTPS_PORT` | `8080`, `8443` | Porty aplikacji na komputerze; HTTP przekierowuje na HTTPS. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | — | Baza i jej konto; PHP łączy się z usługą `db` po nazwie. |
| `POSTGRES_PORT` | `5433` | Port bazy na komputerze (np. dla pgAdmin zainstalowanego w Windows). |
| `PGADMIN_DEFAULT_EMAIL`, `PGADMIN_DEFAULT_PASSWORD`, `PGADMIN_PORT`, `PGADMIN_CONTAINER_NAME` | `5050` | Logowanie i port pgAdmin. |
| `MAILPIT_PORT` | `8025` | Panel Mailpit. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM`, `MAIL_FROM_NAME` | `mailpit`, `1025` | Serwer SMTP i nadawca wiadomości aplikacji. |
| `OLLAMA_URL`, `OLLAMA_CHAT_MODEL` | `http://ollama:11434`, `qwen3:4b` | Usługa i model czatu `/chat`. |

## Import bazy i dane demonstracyjne

### Konta demonstracyjne

Nowa baza zawiera cztery konta z migracji
[33-demo-data.sql](database/33-demo-data.sql). Służą do lokalnego
uruchomienia i prezentacji; na publicznym wdrożeniu należałoby zmienić ich
hasła albo je usunąć.

| Rola | E-mail | Hasło | Co pokazać |
| --- | --- | --- | --- |
| Użytkownik | `user@demo.anivibe.test` | `AniVibe-User-2026` | Watchlista z EXP, oceny, kolekcja, komentarze, powiadomienie o odpowiedzi, rozmowy |
| Moderator | `moderator@demo.anivibe.test` | `AniVibe-Mod-2026` | Panel `/moderation` z otwartym zgłoszeniem komentarza |
| Administrator | `admin@demo.anivibe.test` | `AniVibe-Admin-2026` | Panel `/admin`: diagnostyka, role, zgłoszenie wiadomości |
| Spamer (zwykły użytkownik) | `spammer@demo.anivibe.test` | `AniVibe-Spam-2026` | Autor zgłoszonego spoilera i spamu |

Na bazie utworzonej przed tą migracją dodasz konta i przykładowe dane
poleceniem poniżej. Skrypt można wykonać ponownie: nie tworzy duplikatów
i nie zmienia istniejących kont.

```cmd
docker compose exec -T db sh -c "psql -v ON_ERROR_STOP=1 -U $POSTGRES_USER -d $POSTGRES_DB -f /docker-entrypoint-initdb.d/33-demo-data.sql"
```

### Pełny katalog anime

**Po samym uruchomieniu aplikacji dostępnych jest tylko 6 anime.
Pełny katalog, około 38 tysięcy pozycji, wymaga poniższego importu.**

```cmd
node scripts/download-anime.cjs --all
docker compose exec php php scripts/import-anime.php --all
```

Pierwsze polecenie pobiera Anime Offline Database i dodatkowe metadane
z Hugging Face. Samodzielnie tworzy `storage/imports/anime-full`, pliki
źródłowe i `manifest.json`. Poczekaj na komunikat o zapisaniu manifestu,
a następnie wykonaj drugie polecenie, które zapisuje katalog w PostgreSQL.

Po imporcie zobaczysz komunikat z liczbą dodanych i zaktualizowanych anime
oraz łączną liczbą pozycji. Sprawdzony zestaw danych dawał **38 379 anime**;
liczba zależy od aktualnego wydania źródeł. Nie każda pozycja ma opis, ocenę
lub okładkę, a część opisów jest po angielsku.

Import wykonujesz raz dla danej bazy, a później ewentualnie przy aktualizacji
katalogu. Nie odbywa się automatycznie przy starcie strony. Pliki w
`storage/imports` nie trafiają do repozytorium i po imporcie nie są potrzebne
do zwykłego działania aplikacji. Konta, watchlisty i katalog są przechowywane
w PostgreSQL, a pliki zdjęć profilowych w `storage/uploads` (baza zapisuje
tylko ich ścieżki).

Źródła, licencje, dodatkowe opcje i aktualizacje opisuje
[dokumentacja katalogu anime](docs/anime-catalog.md).

### Eksport i import bazy

[database/export/anivibe.sql](database/export/anivibe.sql) to zrzut
`pg_dump` schematu, 6 początkowych anime i kont demonstracyjnych. Powstaje
z tymczasowej bazy zbudowanej wyłącznie z plików `database/*.sql`, więc nie
zawiera lokalnych kont ani zaimportowanego katalogu. Nowa instalacja w Dockerze
go nie potrzebuje, bo wykonuje migracje sama.

Import do nowej, pustej bazy (nazwę `anivibe_import` możesz zmienić):

```cmd
docker compose exec -T db sh -c "createdb -U $POSTGRES_USER anivibe_import"
docker compose exec -T db sh -c "psql -v ON_ERROR_STOP=1 -U $POSTGRES_USER -d anivibe_import" < database\export\anivibe.sql
```

Po zmianie plików w `database/` wygeneruj eksport ponownie i sprawdź,
czy jest zgodny z migracjami:

```cmd
docker compose exec -T db sh /docker-entrypoint-initdb.d/tools/export-demo.sh > database\export\anivibe.sql
docker compose exec -T php php tests/database-export.test.php
docker compose exec -T php php tests/demo-data.test.php
```

## Testy

Wszystkie testy uruchamia jedno polecenie (CMD, w katalogu projektu, przy
działających kontenerach):

```cmd
node tests/run-all.cjs
```

Najpierw wykonują się testy PHP w kontenerze `php`, potem testy Node, plik po
pliku. Polecenie samo wskazuje Node lokalny urząd certyfikacji z
`docker/nginx/certs`. Wynik kończy się linią „Wszystkie testy przeszły.” albo
listą plików z błędami; kod wyjścia jest różny od zera przy błędzie.

| Opcja | Co uruchamia |
| --- | --- |
| `--php` | Tylko testy PHP |
| `--node` | Tylko testy Node |
| `--no-browser` | Bez testów `*-responsive`, które potrzebują Chrome lub Edge |

Rodzaje testów:

- Jednostkowe, bez bazy, np. `shared-helpers`, `transaction`, `mal-parser`,
  `recommendation-ranker`, `avatar-storage` oraz `password-form` dla JavaScriptu.
  Każdy plik sprawdza przypadki poprawne i błędne.
- Repozytoriów i zadań, np. `cleanup` i `admin-repository`: działają na
  tabelach tymczasowych w transakcji wycofywanej na końcu, więc nie zmieniają
  danych.
- HTTP (`*-http.test.cjs`): przechodzą przez Nginx i PHP tak jak przeglądarka,
  tworzą własne konta testowe i w większości je usuwają.
- Przeglądarkowe (`*-responsive.test.cjs`): układ na telefonie, tablecie
  i komputerze, obsługa klawiaturą oraz działanie bez JavaScriptu.

Pojedynczy plik uruchomisz bezpośrednio:

```cmd
docker compose exec -T php php tests/cleanup.test.php
set NODE_EXTRA_CA_CERTS=%cd%\docker\nginx\certs\anivibe-ca.crt
node --test tests/auth-http.test.cjs
```

Jeśli Windows przerwie test komunikatem `EPERM` lub „Access is denied” przy
uruchamianiu `docker`, uruchom polecenie ponownie: to chwilowa blokada
uruchamiania programów przez system, a nie błąd aplikacji.

## Raport WCAG

Audyt dostępności wykonano 28.11.2026 narzędziem Lighthouse 12.8.2
(kategoria *Accessibility*, reguły axe-core) w Chrome 158, na lokalnym
środowisku Docker z danymi demonstracyjnymi i pełnym katalogiem. Każdą
stronę sprawdzono w dwóch trybach: telefon (emulacja Moto G Power, 412 px)
i komputer (1350 px).

| Strona | Adres | Konto | Telefon | Komputer |
| --- | --- | --- | --- | --- |
| Strona startowa | `/` | gość | 100 | 100 |
| Logowanie | `/login` | gość | 100 | 100 |
| Katalog anime | `/anime` | `user` | 100 | 100 |
| Szczegóły anime | `/anime/2` | `user` | 100 | 100 |
| Watchlista | `/watchlist` | `user` | 100 | 100 |
| Panel administratora | `/admin` | `admin` | 100 | 100 |

Żaden automatyczny audyt nie zakończył się niepowodzeniem. Pełne raporty
HTML są w [docs/wcag/reports](docs/wcag/reports) (pobierz plik i otwórz go
w przeglądarce). Podsumowanie raportu katalogu:

| Telefon | Komputer |
| --- | --- |
| <img src="docs/wcag/lighthouse-mobile-katalog.png" alt="Raport Lighthouse katalogu na telefonie: dostępność 100" width="380"> | <img src="docs/wcag/lighthouse-desktop-katalog.png" alt="Raport Lighthouse katalogu na komputerze: dostępność 100" width="380"> |

### Znalezione i naprawione problemy

Pierwszy przebieg również dał wynik 100, ale w szczegółach raportu był
niezaliczony audyt *label-content-name-mismatch*. Lighthouse traktuje go
jako eksperymentalny i nie wlicza do wyniku, a odpowiada kryterium WCAG 2.5.3
„Etykieta w nazwie” (poziom A): nazwa elementu dla technologii asystujących
musi zawierać jego widoczny tekst, inaczej np. sterowanie głosem
(„kliknij Auto”) nie trafia w element. Poprawiono wszystkie przypadki:

| Element | Przed | Po |
| --- | --- | --- |
| Przycisk motywu „Auto” | nazwa „Motyw systemowy” | „Auto: motyw systemowy” |
| Linki „Wiadomości” i „Powiadomienia” z licznikiem | „Wiadomości. Nieprzeczytane: 2” przy widocznym „Wiadomości 2” | „Wiadomości: 2 (nieprzeczytane)”, także po odświeżeniu licznika w tle |
| Przycisk „Usuń z listy” na watchliście | nazwa „Usuń z watchlisty: Naruto” | „Usuń z listy: Naruto” |
| Okładka na karcie anime i w kolekcjach | drugi link do tej samej strony co tytuł, z nazwą bez widocznej plakietki typu („TV”) | okładka nadal działa po kliknięciu myszą, ale nie jest osobnym przystankiem klawiatury ani czytnika ekranu; kartę otwiera link w tytule |

Nowe nazwy przetłumaczono na wszystkie sześć języków interfejsu
([translations](translations)). Zmienione pliki:
[anime-card.html.php](public/views/partials/anime-card.html.php),
[collections.html.php](public/views/collections.html.php) i
[notifications.js](public/js/notifications.js). Ostatnia poprawka usuwa też
jeden zbędny przystanek klawisza Tab z każdej karty anime (20 na stronie
katalogu).

### Ograniczenia i powtórzenie audytu

Automatyczny audyt obejmuje tylko część kryteriów WCAG. Lighthouse wskazuje
10 punktów do ręcznego sprawdzenia (m.in. obsługa klawiaturą, kolejność
fokusu, brak pułapek fokusu i punkty orientacyjne strony); nie są one
objęte wynikiem powyżej.

Aby powtórzyć audyt: otwórz stronę w Chrome (dla stron wymagających konta
najpierw się zaloguj), naciśnij F12, wybierz zakładkę **Lighthouse**,
zaznacz tylko **Accessibility**, wybierz **Mobile** lub **Desktop** i kliknij
**Analyze page load**.

## Security Bingo

Wszystkie 25 pól karty „Security Bingo” są zrealizowane. Odnośniki prowadzą
do kodu, który je spełnia; zachowanie sprawdzają testy HTTP
(`auth-http`, `admin-protection-http`, `avatar-http` i inne).

| Pole | Zabezpieczenie | Dowód |
| --- | --- | --- |
| A1 | SQL injection: wyłącznie zapytania przygotowane z parametrami | [UserRepository::findByEmail](src/repositories/UserRepository.php#L16), wszystkie [repozytoria](src/repositories) |
| B1 | Ten sam komunikat „Nieprawidłowy e-mail lub hasło” i ten sam czas odpowiedzi dla nieznanego konta | [AuthController](src/controllers/AuthController.php#L64), [verifyPassword](src/Service/AccountSecurityService.php#L45) |
| C1 | Walidacja formatu e-mail na serwerze (`filter_var` + zakazane znaki), jedna reguła w całej aplikacji | [isEmailValid](src/Service/AccountSecurityService.php#L60) |
| D1 | Jedna instancja połączenia na żądanie i wstrzykiwanie repozytoriów (DI) | [ControllerFactory](src/ControllerFactory.php#L89) |
| E1 | Logowanie i rejestracja tylko przez HTTPS: HTTP przekierowuje 301 na HTTPS | [nginx.conf](docker/nginx/nginx.conf#L8) |
| A2 | Login i rejestracja: GET tylko renderuje widok, dane przyjmuje POST; atrybut `#[AllowedMethods]`, inne metody → 405 | [AuthController](src/controllers/AuthController.php#L29), [Routing::actionAllows](src/Routing.php#L139) |
| B2 | Token CSRF w formularzu logowania, porównanie `hash_equals` | [login.html.php](public/views/login.html.php#L83), [AuthController](src/controllers/AuthController.php#L42), [isCsrfTokenValid](src/controllers/AppController.php#L132) |
| C2 | Token CSRF w formularzu rejestracji | [register.html.php](public/views/register.html.php#L27) |
| D2 | Limity długości: nazwa 120 znaków, e-mail 255, hasło 72 bajty, żądanie 11 MB | [AuthController](src/controllers/AuthController.php#L124), [hasło](src/Service/AccountSecurityService.php#L13), [nginx.conf](docker/nginx/nginx.conf#L14) |
| E2 | Hasła jako hash bcrypt (`password_hash`) | [AuthController](src/controllers/AuthController.php#L141) |
| A3 | Hasła nigdy w logach: logger przepuszcza tylko pola z listy | [ApplicationLogger::safeContext](src/Service/ApplicationLogger.php#L171) |
| B3 | Regeneracja ID sesji po zalogowaniu (`session_regenerate_id(true)`) | [AuthController](src/controllers/AuthController.php#L67) |
| C3 | Ciasteczko sesji z flagą HttpOnly | [index.php](public/index.php#L52) |
| D3 | Ciasteczko sesji z flagą Secure | [index.php](public/index.php#L52) |
| E3 | Ciasteczko sesji z SameSite=Lax | [index.php](public/index.php#L52) |
| A4 | Limit prób logowania: 5 na konto z adresu IP i 100 na adres IP w 15 minut, odpowiedź 429 | [LoginThrottle](src/Service/LoginThrottle.php#L12), [AuthController](src/controllers/AuthController.php#L51) |
| B4 | Złożoność hasła: co najmniej 8 znaków, litera i cyfra, nie adres e-mail; także w przeglądarce | [isPasswordStrong](src/Service/AccountSecurityService.php#L21), [password-form.js](public/js/password-form.js#L16) |
| C4 | Sprawdzenie istniejącego e-maila bez ujawniania: ta sama odpowiedź, właściciel dostaje powiadomienie | [AuthController](src/controllers/AuthController.php#L159) |
| D4 | Escapowanie danych w widokach (`htmlspecialchars` przez `$escape`) | [header.html.php](public/views/partials/header.html.php#L3) |
| E4 | Brak stack trace dla użytkownika: `display_errors=0`, strona 500 z identyfikatorem błędu | [index.php](public/index.php#L39), [Dockerfile](docker/php/Dockerfile#L39), [index.php](public/index.php#L229) |
| A5 | Sensowne kody HTTP: 400, 401, 403, 404, 405, 409, 422, 429, 500 | [401](src/controllers/AuthController.php#L63), [405](public/index.php#L216), [400](src/controllers/AnimeController.php#L42) |
| B5 | Hasło nie trafia do widoków; test sprawdza, że nigdy nie wraca w HTML | [AuthController](src/controllers/AuthController.php#L93), [auth-http.test.cjs](tests/auth-http.test.cjs#L45) |
| C5 | Z bazy tylko potrzebne kolumny użytkownika, bez `SELECT *` | [UserRepository::findByEmail](src/repositories/UserRepository.php#L16) |
| D5 | Wylogowanie tylko przez POST z CSRF: czyszczenie sesji, wygaszenie ciasteczka, `session_destroy` | [AuthController::logout](src/controllers/AuthController.php#L184) |
| E5 | Audyt nieudanych logowań bez haseł: skróty SHA-256 konta i adresu IP w logu aplikacji | [auditSignIn](src/controllers/AuthController.php#L235) |
| + | Bezpieczny upload: rozmiar do 4 MB, rozszerzenie, prawdziwy typ MIME, ponowne zapisanie jako PNG, losowa nazwa, katalog poza `public` | [AvatarService](src/Service/AvatarService.php#L51), [AvatarStorage::save](src/Service/AvatarStorage.php#L30) |

Dodatkowo: autoryzacja wszystkich operacji po stronie serwera (role sprawdzane
w bazie przy każdym żądaniu, np. [AdminController](src/controllers/AdminController.php#L177)),
CSRF we wszystkich formularzach POST oraz limity częstotliwości komentarzy,
wiadomości i zgłoszeń.

## Zadanie CRON i wysyłka e-mail

**CRON.** Usługa `cron` (busybox `crond` w obrazie PHP) co godzinę, w 15.
minucie, uruchamia [scripts/cleanup.php](scripts/cleanup.php) zgodnie z
[docker/cron/crontab](docker/cron/crontab). Zadanie usuwa przeterminowane
próby logowania, wygasłe zmiany e-maila, stary dziennik limitów aktywności
i pliki zdjęć bez właściciela. Blokada doradcza PostgreSQL wyklucza dwa
uruchomienia naraz, a każde zapytanie można bezpiecznie powtórzyć. Wynik
z liczbą usuniętych wierszy trafia do `docker compose logs cron` i do panelu
administratora (Błędy aplikacji, moduł `maintenance`). Uruchomienie ręczne:

```cmd
docker compose exec -u www-data cron php scripts/cleanup.php
```

Szczegóły i testowanie: [docs/maintenance.md](docs/maintenance.md).

**E-mail.** [MailService](src/Service/MailService.php) (interfejs
[Mailer](src/Service/Mailer.php)) wysyła wiadomości przez SMTP: powitanie po
rejestracji, informację o próbie rejestracji istniejącego adresu, kod
potwierdzenia nowego adresu e-mail i wiadomość testową z panelu administratora.
Serwer i nadawca pochodzą ze zmiennych `MAIL_*`; lokalnie pocztę przechwytuje
Mailpit (http://localhost:8025). Błąd wysyłki jest zapisywany w logu i nie
przerywa rejestracji. Szczegóły: [docs/welcome-email.md](docs/welcome-email.md).

## Deploy

Aplikacja nie jest wdrożona pod publicznym adresem: projekt działa lokalnie
przez Docker Compose według sekcji [Uruchomienie przez Docker](#uruchomienie-przez-docker).
Wdrożenie wymagałoby serwera z Dockerem, prawdziwego certyfikatu HTTPS,
zewnętrznego serwera SMTP z uwierzytelnianiem oraz zmiany haseł kont
demonstracyjnych.

## Więcej informacji

- [Katalog anime, import i wyszukiwanie](docs/anime-catalog.md)
- [Autorzy źródeł i licencje danych](docs/anime-catalog.md#źródła-i-licencje)
- [Konta i logowanie](docs/authentication.md)
- [Profile, zdjęcia i watchlisty](docs/user-profiles.md)
- [Gablotka profilu i migracja bazy](docs/profile-showcase.md)
- [Prywatne kolekcje anime i migracja istniejącej bazy](docs/user-collections.md)
- [Własne oceny anime i migracja istniejącej bazy](docs/user-ratings.md)
- [Oceny społeczności AniVibe](docs/community-ratings.md)
- [Rankingi anime: najlepiej oceniane i najczęściej oglądane](docs/anime-rankings.md)
- [Komentarze pod anime i migracja istniejącej bazy](docs/anime-comments.md)
- [Odpowiedzi na komentarze i powiadomienia o odpowiedziach](docs/comment-replies.md)
- [Like i dislike komentarzy oraz odpowiedzi](docs/comment-reactions.md)
- [Prywatne wiadomości i migracja istniejącej bazy](docs/private-messages.md)
- [Powiadomienia, blokady, zgłoszenia i rola moderatora](docs/community-moderation.md)
- [Poziomy, EXP i ranking TOP 100](docs/user-experience.md)
- [Quiz dnia: 200 tłumaczonych pytań, serie i rankingi](docs/daily-quiz.md)
- [Osiągnięcia, odznaki i postęp użytkownika](docs/achievements.md)
- [Rozpoznaj anime: 200 tytułów, wskazówki i punktacja](docs/anime-clues.md)
- [Import listy MyAnimeList z XML/XML.GZ](docs/mal-watchlist-import.md)
- [Wiadomości powitalne i Mailpit](docs/welcome-email.md)
- [Zadanie cykliczne (cron): czyszczenie danych](docs/maintenance.md)
- [Panel administratora, uprawnienia i diagnostyka](docs/admin-panel.md)
- [Środowisko PostgreSQL i przechowywanie danych](docs/postgresql-environment.md)
