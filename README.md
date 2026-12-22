# Pleer

Локальный музыкальный плеер.

В репозитории две версии:
- **`native-rust/` — основная нативная версия на Rust** (eframe/egui + rodio), без WebView и фронтенд-бандла.
- **Tauri-версия (legacy)** — старый вариант (`src/` + `src-tauri/`) на Tauri + React.

## Нативная версия (Rust)

Папка: `native-rust/`

### Возможности
- Импорт аудиофайлов и папок (mp3, wav, flac, m4a, ogg, aac, opus и др.)
- Библиотека с поиском и сортировкой
- Воспроизведение: play/pause/next/prev, громкость
- Плейлисты: создание, добавление треков (кнопка + 3 случайных предложения по поиску), удаление
- Избранное (лайки)
- Рекомендации по вайбу (артист/жанр/альбом/лайки/прослушивания) + случайный микс
- Сохранение библиотеки локально в JSON (`%AppData%/local/pleer-native/data/library.json`)

### Запуск / сборка

```bash
cd native-rust
cargo run --release
```

Готовый бинарник после сборки:

```text
native-rust/target/release/pleer_native.exe
```

## Tauri-версия (legacy)

Старая версия оставлена в репозитории.

```bash
npm install
npm run tauri dev
```

Сборка:

```bash
npm run tauri build
```

## Отчёт до/после

Подробные замеры: [REPORT.md](./REPORT.md)

## Структура

```text
.
├── native-rust/      # Нативный плеер на Rust (основной)
├── src/              # Legacy frontend (React)
├── src-tauri/        # Legacy Tauri backend
├── public/           # Статика
├── screenshots/      # Скриншоты (если есть)
└── REPORT.md         # Отчёт до/после
```

## Примечание

Лишние временные prompt/txt файлы из корня были удалены как ненужные (в репозитории оставлены только рабочие файлы проекта и документация).
