# Selah Worship

Рабочее пространство команды прославления. В проект входят сайт, редактор песен,
режим служения и приложение Selah Bridge для управления Ableton Live на macOS.

## Локальный запуск

Для сборки проверены Node.js 24 и pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm exec vite --config reg-vite.config.ts --host 127.0.0.1
```

Откройте `/reg-index.html` на локальном сервере. Для входа и работы с данными
нужны PHP-прокси и Supabase. Vite сам по себе PHP не выполняет.

## Сборка

```sh
pnpm exec vite build --config reg-vite.config.ts
```

Результат находится в `reg-dist/`. На хостинге `reg-index.html` становится
`index.html`. Сначала загрузите новые файлы из assets, затем замените страницу.
Сохраните предыдущие ресурсы и отдельный каталог `/soundtrainer/`.
Исходники SoundTrainer находятся в другом проекте.

Схема базы хранится в `supabase-schema.sql`, миграции — в `supabase/migrations/`.
Рабочие данные, пароли и аудиохранилище в Git не входят. Серверный конфиг
создаётся по образцу `selah-storage-config.example.php` вне публичного каталога.

## Selah Bridge

На Mac с инструментами разработчика Apple выполните `sh bridge/build-v9.sh`
для сборки приложения или `sh bridge/build-installer.sh` для установщика.
Позиции 1–9 соответствуют клавишам 1–9, остановка — P.
