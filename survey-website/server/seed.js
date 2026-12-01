// Начальные (тестовые) данные — как будто в БД уже что-то есть.
// user_id 1, 2, 3 — это пользователи BaaS Platform.

export const seedSurveys = [
  { id: 1, title: "Удовлетворённость рабочим местом", description: "Ежегодный опрос сотрудников", created_by: 1, created_at: "2026-11-01T09:00:00Z" },
  { id: 2, title: "Корпоратив 2026", description: "Выбираем формат новогоднего корпоратива", created_by: 2, created_at: "2026-11-15T12:00:00Z" }
];

export const seedQuestions = [
  { id: 1, survey_id: 1, order_index: 1, type: "single", text: "Насколько вы довольны рабочим местом?",
    options: ["Очень доволен", "Скорее доволен", "Скорее недоволен", "Недоволен"] },
  { id: 2, survey_id: 1, order_index: 2, type: "multiple", text: "Что стоит улучшить?",
    options: ["Кресло", "Монитор", "Освещение", "Шум в офисе"] },
  { id: 3, survey_id: 1, order_index: 3, type: "text", text: "Ваши пожелания", options: null },
  { id: 4, survey_id: 2, order_index: 1, type: "single", text: "Какой формат корпоратива вам ближе?",
    options: ["Ресторан", "Загородная база", "Квест", "Не пойду"] }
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
  { id: 8, survey_id: 2, question_id: 4, user_id: 3, answer: "Ресторан", created_at: "2026-11-16T10:00:00Z" }
];
