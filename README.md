# Cloud Ecosystem

Экосистема из двух независимых веб-сервисов:

- **baas-platform** — облачная платформа (BaaS): API для аутентификации и профилей.
- **survey-website** — сайт-опросник, клиент BaaS.

## Команда

- Андрей Иванов (Andrey5232) — survey-website
- Николай Вареников — baas-platform

## Взаимодействие

Сайт-опросник → API-запрос (JSON + JWT) → BaaS-платформа → БД

## Документация

- [Паспорт Survey Website](docs/survey-passport.md)
- [Паспорт BaaS Platform](docs/baas-passport.md)
- [Общая архитектура](docs/architecture.md)
- [Декомпозиция на модули](docs/modules-decomposition.md)
- [Контракт API](api-contracts.md)

## База данных (Лаба №3)

- [ER-модель Survey Website](docs/survey-db.md)
- [Общая схема БД экосистемы](docs/database-schema.md)
- [Форматы обмена данными (JSON)](docs/data-contracts.md)
- [DDL Survey Website](db/survey-schema.sql)

## Модули Survey Website (Лаба №4)

| Модуль | Назначение |
|--------|------------|
| [`api-client/`](survey-website/api-client) | Адаптер к BaaS Platform |
| [`mock-baas/`](survey-website/mock-baas) | Эмулятор BaaS Platform по контракту |
| [`server/`](survey-website/server) | HTTP-сервер и слой хранения данных |
| [`survey/`](survey-website/survey) | Опросы и ответы |
| [`stats/`](survey-website/stats) | Статистика |
| [`scenarios/`](survey-website/scenarios) | Сценарии объединения данных Survey + BaaS |
| [`algorithms/`](survey-website/algorithms) | Сортировка слиянием, бинарный и полнотекстовый поиск, подбор рекомендаций (Лаба №5) |
| [`tests/`](survey-website/tests) | Автотесты, нагрузочная и security-проверки (Лаба №5) |
| [`ui/`](survey-website/ui) | Страницы сайта |

## Запуск Survey Website

Нужен Node.js 22+. Внешние библиотеки не требуются.

1. Окно 1 — BaaS (эмулятор, порт 5000):
   ```
   node survey-website/mock-baas/server.js
   ```
2. Окно 2 — сайт (порт 3000):
   ```
   node survey-website/server/server.js
   ```
3. Открыть в браузере: http://localhost:3000

Тестовые пользователи эмулятора: `andrey@example.com`, `nikolay@example.com`, `maria@example.com`, пароль `secret123`.

## Ветки и merge-стратегия

- `main` — стабильная версия.
- `feature/*` — отдельная ветка на каждый модуль; слияние в `main` через `--no-ff`.

## Проверки (Лаба №5)

```
node --test survey-website/tests/unit.test.js     # автотесты крайних случаев
node survey-website/tests/perf-test.js            # 10 000 опросов, 50 000 ответов
node survey-website/tests/security-check.js       # нужны запущенные mock-baas и server
```

Результаты анализа устойчивости: [docs/analysis.md](docs/analysis.md).
Изменение контракта BaaS (`GET /api/auth/me`): [docs/contract-changes.md](docs/contract-changes.md).

## Тестирование экосистемы (Лаба №6)

```
cd survey-website
npm test                  # 36 автотестов + покрытие кода (серверы закрыть, тесты запускают их сами)
npm run security          # проверка безопасности (нужны запущенные mock-baas и server)
npm run perf              # нагрузочный тест
```

Запуск демонстрации одной командой: `start-demo.cmd`.

| Документ | Содержание |
|----------|------------|
| [docs/test-plan.md](docs/test-plan.md) | План тестирования и 24 интеграционных тест-кейса |
| [docs/test-report.md](docs/test-report.md) | Результаты, покрытие, выводы |
| [docs/ui-test-protocol.md](docs/ui-test-protocol.md) | Ручное тестирование интерфейса |
| [docs/defects.md](docs/defects.md) | Журнал дефектов |
| [docs/reusable-components.md](docs/reusable-components.md) | Компоненты для будущей ВКР |
| [docs/demo-scenario.md](docs/demo-scenario.md) | Сценарий демонстрации |
