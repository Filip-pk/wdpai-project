# Panel administratora

Panel `/admin` obejmuje przegląd aplikacji, ręczną diagnostykę usług,
ostatnie błędy, użytkowników i uprawnienia moderatorów, zgłoszenia
prywatnych wiadomości, braki danych w katalogu oraz historię operacji
administracyjnych.

## Przygotowanie

Polecenia wykonuj w Windows CMD w katalogu projektu, przy uruchomionych
usługach `db`, `php`, `server` i `mailpit`.

Na istniejącej bazie po migracji `28` zastosuj migrację `29`:

```cmd
docker compose exec -T php php scripts/migrate-admin.php
docker compose exec -T php php scripts/prepare-admin-logs.php
```

Migracja jest transakcyjna i może zostać wykonana ponownie. Dodaje flagę
`users.is_admin`, tabelę `admin_actions` i indeksy, zachowując dotychczasowe
dane i role. Nowa pusta baza wykonuje ją automatycznie podczas inicjalizacji.
Kontener `php` przygotowuje katalog logów przy każdym starcie
([entrypoint.sh](../docker/php/entrypoint.sh)), więc drugie polecenie jest
potrzebne tylko po ręcznej zmianie praw. Skrypt ustawia prawa tylko
`storage/logs` i rozpoznanych plików logów; w kontenerze uruchomionym jako
root przypisuje je procesowi `www-data`. Nie zmienia uprawnień innych katalogów.

## Pierwszy administrator i role

Utwórz zwykłe konto w aplikacji i odczytaj jego ID z adresu publicznego
profilu. Następnie nadaj mu rolę; `123` zastąp właściwym ID:

```cmd
docker compose exec -T php php scripts/set-admin.php 123
```

Przy kolejnym wejściu na stronę pojawi się pozycja „Administracja” w menu.
Nie ma domyślnego loginu ani hasła administratora. Rejestracja, profil
i formularze HTTP nie pozwalają nadać sobie tej roli. Odebranie roli:

```cmd
docker compose exec -T php php scripts/set-admin.php 123 --revoke
```

Nie można odebrać uprawnień ostatniemu aktywnemu administratorowi ani
nadać ich zbanowanemu kontu. Rola jest odczytywana z bazy przy każdym
żądaniu, więc odebranie działa również w już otwartej sesji.

Administrator i moderator to osobne uprawnienia. Admin może w panelu
nadać lub odebrać rolę moderatora innemu, niezbanowanemu użytkownikowi,
podając powód. Operacja oraz jej historia są zapisywane w jednej transakcji.
Nie może w ten sposób zmieniać swojej roli ani roli innego administratora.
Przycisk „Moderacja” pojawia się wyłącznie przy osobno nadanej roli moderatora.
Dotychczasowe zasady prywatności wiadomości pozostają w mocy.
Administratora nie można banować, ostrzegać ani blokować jako użytkownika.
Nie można zgłaszać jego komentarzy, odpowiedzi ani prywatnych wiadomości;
moderator nie może również usuwać jego treści. Ochrona dotyczy aktualnej
roli zapisanej w bazie i obowiązuje także przy ręcznym podaniu adresu
operacji lub wysłaniu starego formularza otwartego przed nadaniem roli.
Przyciski tych operacji są ukryte w profilu, komentarzach, rozmowach
i panelu moderacji. Zasada jest utrwalona również w [AGENTS.md](../AGENTS.md).

Historyczne zgłoszenia i blokady nie są usuwane. Dawne zgłoszenie można
oddalić, zachowując historię, ale nie można na jego podstawie ukarać
administratora. Istniejąca blokada skierowana do administratora jest
pomijana w liście blokad i przy wysyłaniu wiadomości; po odebraniu roli
znów obowiązuje. Blokady nałożone przez administratora na zwykłe konta
działają nadal. Administrator zachowuje możliwość edycji i usuwania
własnych komentarzy, a zwykłe reakcje i odpowiedzi na jego wpisy pozostają
dostępne. Rola admina nadal nie daje wglądu w cudze prywatne rozmowy;
widzi wyłącznie kopie wiadomości, które odbiorca sam zgłosił (niżej).

## Zarządzanie kontami przez Fetch API

Strona `/admin/users` (link „Otwórz zarządzanie kontami” w zakładce
„Użytkownicy i role”) to pusty szkielet. Listę kont buduje skrypt
`public/js/users.js`, dołączany przez `defer` tylko na tej stronie. Pobiera
dane przez `fetch()` i tworzy elementy metodami DOM (`textContent`), więc
nazwa konta nigdy nie jest interpretowana jako HTML.

| Metoda i endpoint | Działanie | Odpowiedzi |
| --- | --- | --- |
| `GET /api/users?page=N` | strona listy kont (20 na stronę, najnowsze pierwsze) | `200` JSON, `401`, `403` |
| `DELETE /api/users/{id}` | usuwa zwykłe konto | `204` bez treści, `401`, `403`, `404`, `422` |

Odpowiedź listy zawiera wyłącznie `id`, `name`, `email`, `role`
(`admin`/`moderator`/`user`), `bannedUntil` (koniec aktywnego bana w ISO 8601
lub `null`) i `canDelete`, bez hasła i jego skrótu. Błędy mają postać
`{"error": "…"}` w języku konta.

- Rola administratora jest sprawdzana w bazie przy każdym wywołaniu API,
  nie tylko przez ukrycie przycisku.
- `DELETE` wymaga nagłówka `X-CSRF-Token` z tokenem sesji (z
  `<meta name="csrf-token">`); bez niego zwraca `403`.
- Usunąć można tylko zwykłe konto. Własne konto, administrator i moderator
  dają `422` (moderatorowi trzeba najpierw odebrać rolę, co wymaga powodu).
  Role są sprawdzane ponownie pod blokadą wierszy, jak przy zmianie roli.
- Usunięcie zapisuje wpis „Usunięcie konta użytkownika” w historii operacji
  (z migawką nazwy konta). Dane konta znikają kaskadowo, a historia moderacji
  i administracji zostaje.
- Wiersz znika z listy dopiero po odpowiedzi `204`. Przy błędzie API lub sieci
  zostaje na ekranie, przycisk wraca do użytku, a region `role="status"`
  ogłasza komunikat.

Blokowanie kont nie ma osobnego endpointu: służą do tego istniejące bany
czasowe w panelu moderacji.

## Zgłoszenia prywatnych wiadomości

Odbiorca może zgłosić otrzymaną wiadomość. Moderatorzy nie mają dostępu
do prywatnych wiadomości, dlatego takie zgłoszenia rozpatruje wyłącznie
administrator w zakładce „Zgłoszenia wiadomości” (`/admin?tab=reports`).
Formularz zgłoszenia informuje o tym zgłaszającego.

Karta zgłoszenia pokazuje zgłaszającego, autora, datę, powód oraz kopię
wiadomości zapisaną w chwili zgłoszenia. Panel nie pokazuje rozmowy ani
innych wiadomości jej uczestników. Decyzja wymaga uzasadnienia od 1 do 1000
znaków:

- „Oddal zgłoszenie” zamyka zgłoszenie i zostawia wiadomość bez zmian.
- „Ukryj wiadomość” ukrywa ją w rozmowie obu uczestników (jak dotąd:
  „Wiadomość ukryta przez moderację”) i zamyka jej otwarte zgłoszenia.

Wiadomości administratora nie są moderowane: dawne zgłoszenie z czasu
przed nadaniem roli można tylko oddalić, a rola autora jest sprawdzana
ponownie pod blokadą konta w transakcji. Zamknięte zgłoszenia pozostają
w bazie. Decyzja trafia do historii działań z uzasadnieniem i numerem
zgłoszenia, bez treści wiadomości. Autor ukrytej wiadomości nie dostaje
osobnego powiadomienia. Przegląd pokazuje liczbę otwartych zgłoszeń wiadomości.

## Diagnostyka

Wejście do panelu nie uruchamia testów ani wysyłki. „Sprawdź usługi”
wykonuje cztery niezależne próby i zapisuje wyniki w bieżącej sesji:

- PostgreSQL: połączenie, `SELECT 1`, wszystkie tabele tworzone przez
  migracje z katalogu `database` oraz kolumny dodane do istniejących tabel.
  Brakujący element pojawia się z nazwą w szczegółach karty, np.
  `login_attempts`, gdy na istniejącej bazie nie zastosowano migracji `32`.
  Listy są w `DiagnosticService::REQUIRED_TABLES` i `REQUIRED_COLUMNS`;
  test diagnostyki porównuje je z plikami migracji, więc nowa migracja
  bez aktualizacji listy nie przejdzie testu. Zapytania kontrolne mają limit
  czasu i nie zapisują danych.
- Poczta: połączenie SMTP, powitanie serwera i `EHLO`, bez wysyłki wiadomości.
- Ollama: żądanie `/api/tags`, ograniczony rozmiar odpowiedzi, brak
  przekierowań i limit czasu. Karta sprawdza, czy pobrany jest model czatu
  katalogu z `OLLAMA_CHAT_MODEL` (domyślnie `qwen3:4b`); nazwa bez tagu
  oznacza `:latest`, tak jak w Ollamie. Niedostępna usługa, pusta lista
  modeli albo brak modelu czatu są ostrzeżeniem: nie działa wtedy tylko
  czat `/chat`, pozostała część aplikacji działa normalnie. Brakujący model
  pobierzesz poleceniem z [catalog-chat.md](catalog-chat.md).
- Środowisko: PHP, wymagane rozszerzenia, autoloader, zapis logów i katalog
  zdjęć profilowych `storage/uploads/avatars`.

Każda karta pokazuje status tekstowy, czas odpowiedzi, czas sprawdzenia
i szczegóły. Wynik pochodzi z ostatniego ręcznego testu w danej sesji,
nie stanowi ciągłego monitoringu. Daty są wyświetlane w strefie używanej
przez aplikację. Awaria jednego testu nie zatrzymuje pozostałych.

Domyślny adres Ollamy to `http://ollama:11434`; opcjonalne `OLLAMA_URL`
jest odczytywane wyłącznie z konfiguracji procesu serwera. Panel nie pozwala
wpisać dowolnego adresu testowanego serwera.

„Wyślij wiadomość testową” wysyła pocztę wyłącznie na aktualny adres
zalogowanego administratora. Podane w żądaniu inne adresy są ignorowane.
Sukces oznacza przyjęcie przez SMTP, a nie potwierdzone dostarczenie
do skrzynki. W środowisku lokalnym wiadomość przechwytuje Mailpit.
Ponowienie wysyłki w tej samej sesji wymaga 60 sekund odstępu,
a ponowienie diagnostyki 10 sekund. Formularze wymagają poprawnego CSRF.

Pełna awaria PostgreSQL uniemożliwia zweryfikowanie uprawnień i wejście
do panelu; system nie obchodzi wtedy autoryzacji. Do takiej diagnozy
pozostają logi aplikacji oraz `docker compose logs`.

## Błędy i historia

Logi JSONL znajdują się w `storage/logs`, poza katalogiem publicznym,
i są ignorowane przez Git. Obejmują wyjątki obsługi żądań, błędy poczty
i diagnostyki, ostrzeżenia i błędy krytyczne PHP po uruchomieniu obsługi
błędów oraz wyniki [zadania czyszczącego](maintenance.md) w module
`maintenance` (poziom „Informacja”, z liczbą usuniętych wierszy i plików).
Nie importują wcześniejszych logów kontenerów Nginx/PHP.

Wpis zawiera losowy identyfikator, czas UTC, poziom, moduł, stały komunikat
i ograniczone metadane: klasę wyjątku oraz zanonimizowaną ścieżkę.
Pomijane są treść wyjątku, SQL, stos wywołań, parametry URL, hasła,
tokeny, adresy e-mail i treści prywatnych wiadomości. Identyfikator błędu
jest pokazywany również na ekranie 500, jeśli obsługa żądania mogła go zapisać.

Domyślnie zachowujemy maksymalnie 8 plików po około 1 MB przez 7 dni.
Rotacja i usuwanie starych plików następują przy kolejnym zapisie;
odczyt pomija przeterminowane pliki i ma ograniczony rozmiar.
Listy mają filtrowanie i paginację po 20 pozycji. Moduł wybierasz z listy
stałych modułów loggera (`ApplicationLogger::MODULES`, np. `auth`, `mail`,
`database`); nieznana wartość w adresie oznacza wszystkie moduły. Brak prawa zapisu lub
chwilowo zajęta blokada nie zastępuje pierwotnej odpowiedzi aplikacji
innym błędem; w takiej sytuacji wpis może nie powstać.

Historia administracyjna w bazie jest oddzielna od technicznych logów.
Zawiera zmiany ról, wykonanie diagnostyki, wynik testu poczty i decyzje
w sprawie zgłoszeń wiadomości, z autorem, czasem i uzasadnieniem.
CLI jest oznaczone jako osobny wykonawca. Awaria zapisu historii po teście
poczty lub po sprawdzeniu usług nie zmienia ich wyniku; panel pokazuje
dodatkowy komunikat, a aplikacja próbuje zapisać log.

## Katalog

Zakładka katalogu wyszukuje po tytule lub ID, pokazuje liczbę brakujących
opisów i okładek oraz pozwala odfiltrować te pozycje. To podgląd obecnych
danych. Edycja metadanych, historia importów i uruchamianie importów
z przeglądarki pozostają poza obecną wersją; dotychczasowy import CLI działa
bez zmian.

## Weryfikacja

Testy HTTP łączą się przez HTTPS, więc najpierw wskaż Node lokalne CA
(zob. [authentication.md](authentication.md)):

```cmd
set NODE_EXTRA_CA_CERTS=%cd%\docker\nginx\certs\anivibe-ca.crt
docker compose exec -T php php tests/admin-repository.test.php
docker compose exec -T php php tests/admin-diagnostics.test.php
docker compose exec -T php php tests/application-logger.test.php
docker compose exec -T php php tests/application-error-handler.test.php
docker compose exec -T php php tests/translations.test.php
node --test tests/admin-http.test.cjs
node --test tests/admin-protection-http.test.cjs
node --test tests/admin-responsive.test.cjs
```

Test repozytorium używa tabel tymczasowych; testy usług tworzą własne
lokalne serwery i tymczasowe pliki. Testy HTTP i przeglądarkowe tworzą
własne konta, anime, rozmowy i zgłoszenia wiadomości oraz usuwają je wraz
z własnymi wpisami audytu w sekcji kończącej. Test HTTP wysyła jedną wiadomość do lokalnego Mailpit;
wiadomość pozostaje w jego skrzynce. Nie nadają uprawnień istniejącym kontom.
Testy wymagające bazy uruchamiaj po migracji `29`.
