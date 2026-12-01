// Модуль опросов: список опросов, опрос с вопросами, создание опроса.
import * as repo from "../server/repository.js";
import { ServiceError } from "./ServiceError.js";

const TYPES = ["single", "multiple", "text"];

// Список опросов (кратко, с количеством вопросов).
export function listSurveys() {
  return repo.findAllSurveys().map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    created_by: s.created_by,
    created_at: s.created_at,
    questions_count: repo.findQuestionsBySurvey(s.id).length
  }));
}

// Опрос целиком: вопросы в порядке order_index.
export function getSurvey(id) {
  const survey = repo.findSurveyById(id);
  if (!survey) throw new ServiceError(404, `Опрос ${id} не найден`);
  const questions = repo
    .findQuestionsBySurvey(id)
    .sort((a, b) => a.order_index - b.order_index)
    .map(({ id, text, type, options, order_index }) => ({ id, text, type, options, order_index }));
  return { ...survey, questions };
}

// Создание опроса. createdBy — user_id автора из BaaS.
export function createSurvey({ title, description, questions }, createdBy) {
  if (!title || !String(title).trim()) throw new ServiceError(400, "Не указано название опроса");
  if (String(title).length > 200) throw new ServiceError(400, "Название длиннее 200 символов");
  if (!Array.isArray(questions) || questions.length === 0) throw new ServiceError(400, "В опросе нет вопросов");

  questions.forEach((q, i) => {
    if (!q.text) throw new ServiceError(400, `Вопрос ${i + 1}: нет текста`);
    if (!TYPES.includes(q.type)) throw new ServiceError(400, `Вопрос ${i + 1}: тип должен быть single, multiple или text`);
    if (q.type !== "text" && (!Array.isArray(q.options) || q.options.length < 2))
      throw new ServiceError(400, `Вопрос ${i + 1}: нужно минимум 2 варианта ответа`);
  });

  const survey = repo.insertSurvey({ title: String(title).trim(), description: description || null, created_by: createdBy });
  questions.forEach((q, i) =>
    repo.insertQuestion({
      survey_id: survey.id,
      text: q.text,
      type: q.type,
      options: q.type === "text" ? null : q.options,
      order_index: i + 1
    })
  );
  return getSurvey(survey.id);
}
