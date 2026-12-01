// Начальные (тестовые) данные — как будто в БД уже что-то есть.
// user_id 1, 2, 3 — это пользователи BaaS Platform.

export const seedSurveys = [
  { id: 1, title: "Удовлетворённость рабочим местом", description: "Ежегодный опрос сотрудников", created_by: 1, created_at: "2026-11-01T09:00:00Z" },
  { id: 2, title: "Корпоратив 2026", description: "Выбираем формат новогоднего корпоратива", created_by: 2, created_at: "2026-11-15T12:00:00Z" },
  // Добавлено в Лабе №5 — больше данных для сортировки, поиска и подбора
  { id: 3, title: "Обучение и курсы", description: "Какие курсы повышения квалификации нужны", created_by: 3, created_at: "2026-10-20T08:00:00Z" },
  { id: 4, title: "Удалённая работа", description: "Сколько дней в неделю работать из дома", created_by: 1, created_at: "2026-11-20T10:00:00Z" },
  { id: 5, title: "Столовая и обеды", description: "Качество питания в офисе", created_by: 2, created_at: "2026-09-05T09:30:00Z" },
  { id: 6, title: "Английский для сотрудников", description: "Нужны ли курсы английского языка", created_by: 3, created_at: "2026-11-25T14:00:00Z" }
];

export const seedQuestions = [
  { id: 1, survey_id: 1, order_index: 1, type: "single", text: "Насколько вы довольны рабочим местом?",
    options: ["Очень доволен", "Скорее доволен", "Скорее недоволен", "Недоволен"] },
  { id: 2, survey_id: 1, order_index: 2, type: "multiple", text: "Что стоит улучшить?",
    options: ["Кресло", "Монитор", "Освещение", "Шум в офисе"] },
  { id: 3, survey_id: 1, order_index: 3, type: "text", text: "Ваши пожелания", options: null },
  { id: 4, survey_id: 2, order_index: 1, type: "single", text: "Какой формат корпоратива вам ближе?",
    options: ["Ресторан", "Загородная база", "Квест", "Не пойду"] },
  { id: 5, survey_id: 3, order_index: 1, type: "multiple", text: "Какие курсы вам интересны?",
    options: ["Программирование", "Управление проектами", "Английский язык", "Soft skills"] },
  { id: 6, survey_id: 4, order_index: 1, type: "single", text: "Сколько дней удалёнки в неделю вам удобно?",
    options: ["0", "1–2", "3–4", "Полностью удалённо"] },
  { id: 7, survey_id: 5, order_index: 1, type: "single", text: "Оцените обеды в столовой",
    options: ["Отлично", "Хорошо", "Плохо"] },
  { id: 8, survey_id: 6, order_index: 1, type: "single", text: "Пошли бы вы на курсы английского?",
    options: ["Да", "Нет", "Уже учу сам"] }
];

// Для multiple-вопроса выбранные варианты хранятся через "; "
export const seedResponses = [
  { id: 1, survey_id: 1, question_id: 1, user_id: 2, answer: "Скорее доволен", created_at: "2026-11-02T10:00:00Z" },
  { id: 2, survey_id: 1, question_id: 2, user_id: 2, answer: "Монитор; Шум в офисе", created_at: "2026-11-02T10:00:00Z" },
  { id: 3, survey_id: 1, question_id: 3, user_id: 2, answer: "Поставить кулер на этаже", created_at: "2026-11-02T10:00:00Z" },
  { id: 4, survey_id: 1, question_id: 1, user_id: 3, answer: "Недоволен", created_at: "2026-11-03T11:00:00Z" },
  { id: 5, survey_id: 1, question_id: 2, user_id: 3, answer: "Кресло; Монитор", created_at: "2026-11-03T11:00:00Z" },
  { id: 6, survey_id: 1, question_id: 3, user_id: 3, answer: "Новые кресла", created_at: "2026-11-03T11:00:00Z" },
  { id: 7, survey_id: 2, question_id: 4, user_id: 1, answer: "Квест", created_at: "2026-11-16T09:00:00Z" },
  { id: 8, survey_id: 2, question_id: 4, user_id: 3, answer: "Ресторан", created_at: "2026-11-16T10:00:00Z" },
  { id: 9, survey_id: 3, question_id: 5, user_id: 2, answer: "Программирование; Английский язык", created_at: "2026-10-21T10:00:00Z" },
  { id: 10, survey_id: 3, question_id: 5, user_id: 3, answer: "Soft skills", created_at: "2026-10-22T10:00:00Z" },
  { id: 11, survey_id: 3, question_id: 5, user_id: 4, answer: "Английский язык", created_at: "2026-10-23T10:00:00Z" },
  { id: 12, survey_id: 3, question_id: 5, user_id: 5, answer: "Управление проектами", created_at: "2026-10-24T10:00:00Z" },
  { id: 13, survey_id: 4, question_id: 6, user_id: 2, answer: "1–2", created_at: "2026-11-21T10:00:00Z" },
  { id: 14, survey_id: 4, question_id: 6, user_id: 4, answer: "3–4", created_at: "2026-11-21T11:00:00Z" },
  { id: 15, survey_id: 4, question_id: 6, user_id: 5, answer: "1–2", created_at: "2026-11-21T12:00:00Z" },
  { id: 16, survey_id: 5, question_id: 7, user_id: 3, answer: "Хорошо", created_at: "2026-09-06T10:00:00Z" },
  { id: 17, survey_id: 6, question_id: 8, user_id: 4, answer: "Да", created_at: "2026-11-26T10:00:00Z" }
];
