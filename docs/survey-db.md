# ER-модель базы данных Survey Website

## Сущности

### 1. surveys (опросы)

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| id | SERIAL | PK | Уникальный идентификатор |
| title | VARCHAR(200) | NOT NULL | Название опроса |
| description | TEXT | | Описание |
| created_by | INTEGER | NOT NULL | ID автора (user_id из BaaS) |
| created_at | TIMESTAMP | DEFAULT NOW() | Дата создания |

### 2. questions (вопросы)

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| id | SERIAL | PK | Уникальный идентификатор |
| survey_id | INTEGER | FK -> surveys.id, NOT NULL | К какому опросу относится |
| text | TEXT | NOT NULL | Текст вопроса |
| type | VARCHAR(20) | NOT NULL, CHECK IN ('single','multiple','text') | Тип вопроса |
| options | JSONB | NULL для text | Варианты ответа для single/multiple (добавлено в Лабе №4) |
| order_index | INTEGER | NOT NULL | Порядок отображения |

### 3. responses (ответы)

| Поле | Тип | Ограничения | Описание |
|------|-----|-------------|----------|
| id | SERIAL | PK | Уникальный идентификатор |
| survey_id | INTEGER | FK -> surveys.id, NOT NULL | Какой опрос |
| question_id | INTEGER | FK -> questions.id, NOT NULL | Какой вопрос |
| user_id | INTEGER | NOT NULL | ID пользователя (из BaaS) |
| answer | TEXT | NOT NULL | Ответ |
| created_at | TIMESTAMP | DEFAULT NOW() | Когда ответили |

## Связи между сущностями

- surveys 1 -> N questions (у опроса много вопросов)
- surveys 1 -> N responses (у опроса много ответов)
- questions 1 -> N responses (у вопроса много ответов)
- responses.user_id логически связан с users.id в БД BaaS Platform (не физический FK, т.к. другая система)

## Обоснование решений

- surveys.created_by и responses.user_id — целые числа, потому что пользователи хранятся в другой системе (BaaS). Значение приходит из JWT-токена.
- ON DELETE CASCADE у вопросов и ответов — при удалении опроса автоматически удаляются связанные данные.
- Тип вопроса ограничен CHECK — только single, multiple, text.