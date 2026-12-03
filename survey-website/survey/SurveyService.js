// Модуль опросов: список опросов, опрос с вопросами, создание опроса.
import * as repo from "../server/repository.js";
import { ServiceError } from "./ServiceError.js";
import { mergeSort, comparators } from "../algorithms/sort.js";
import { buildIndex, searchIndex } from "../algorithms/search.js";

const TYPES = ["single", "multiple", "text"];

export const SORT_OPTIONS = [...Object.keys(comparators), "relevance"]; // new, old, popular, title, relevance

// Поисковый индекс строится один раз и перестраивается, только когда опросы изменились.
let index = null;
let indexVersion = -1;
function getIndex() {
  if (indexVersion !== repo.getSurveysVersion()) {
    const documents = repo.findAllSurveys().map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      question: repo.findQuestionsBySurvey(s.id).map((q) => [q.text, ...(q.options || [])].join(" ")).join(" ")
    }));
    index = buildIndex(documents);
    indexVersion = repo.getSurveysVersion();
  }
  return index;
}

// Сколько человек прошло каждый опрос: один проход по ответам, O(R).
function countRespondents() {
  const users = new Map(); // survey_id -> Set(user_id)
  for (const r of repo.findAllResponses()) {
    if (!users.has(r.survey_id)) users.set(r.survey_id, new Set());
    users.get(r.survey_id).add(r.user_id);
  }
  return users;
}

// Список опросов (кратко) с поиском и сортировкой.
// q:    строка поиска (необязательно)
// sort: new | old | popular | title | relevance
//       по умолчанию: relevance при поиске, иначе new
export function listSurveys({ sort, q = "" } = {}) {
  const query = String(q).trim().slice(0, 100); // слишком длинный запрос обрезаем
  sort = sort || (query ? "relevance" : "new");
  if (!SORT_OPTIONS.includes(sort)) throw new ServiceError(400, `Неизвестная сортировка «${sort}». Допустимо: ${SORT_OPTIONS.join(", ")}`);

  // Поиск: оставляем только найденные опросы и запоминаем их релевантность
  let scores = null;
  if (query) {
    scores = new Map(searchIndex(getIndex(), query).map((r) => [r.id, r.score]));
  }

  const respondents = countRespondents();
  const list = repo.findAllSurveys().filter((s) => !scores || scores.has(s.id)).map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    created_by: s.created_by,
    created_at: s.created_at,
    questions_count: repo.findQuestionsBySurvey(s.id).length,
    respondents_count: respondents.get(s.id)?.size ?? 0,
    ...(scores && { relevance: scores.get(s.id) })
  }));

  if (sort === "relevance") {
    if (!scores) return mergeSort(list, comparators.new); // без поиска релевантности нет
    // по релевантности, при равной — сначала новые (устойчивость merge sort)
    return mergeSort(mergeSort(list, comparators.new), (a, b) => b.relevance - a.relevance);
  }
  return mergeSort(list, comparators[sort]);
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

// Ограничения на входные данные (защита от мусора и перегрузки).
export const LIMITS = { title: 200, description: 1000, questions: 50, text: 500, options: 20, option: 200 };

// Создание опроса. createdBy — user_id автора из BaaS.
export function createSurvey({ title, description, questions } = {}, createdBy) {
  if (typeof title !== "string" || !title.trim()) throw new ServiceError(400, "Не указано название опроса");
  if (title.length > LIMITS.title) throw new ServiceError(400, `Название длиннее ${LIMITS.title} символов`);
  if (description != null && (typeof description !== "string" || description.length > LIMITS.description))
    throw new ServiceError(400, `Описание должно быть строкой не длиннее ${LIMITS.description} символов`);
  if (!Array.isArray(questions) || questions.length === 0) throw new ServiceError(400, "В опросе нет вопросов");
  if (questions.length > LIMITS.questions) throw new ServiceError(400, `Слишком много вопросов (максимум ${LIMITS.questions})`);

  questions.forEach((q, i) => {
    const n = i + 1;
    if (!q || typeof q.text !== "string" || !q.text.trim()) throw new ServiceError(400, `Вопрос ${n}: нет текста`);
    if (q.text.length > LIMITS.text) throw new ServiceError(400, `Вопрос ${n}: текст длиннее ${LIMITS.text} символов`);
    if (!TYPES.includes(q.type)) throw new ServiceError(400, `Вопрос ${n}: тип должен быть single, multiple или text`);
    if (q.type !== "text") {
      if (!Array.isArray(q.options) || q.options.length < 2) throw new ServiceError(400, `Вопрос ${n}: нужно минимум 2 варианта ответа`);
      if (q.options.length > LIMITS.options) throw new ServiceError(400, `Вопрос ${n}: слишком много вариантов (максимум ${LIMITS.options})`);
      if (!q.options.every((o) => typeof o === "string" && o.trim() && o.length <= LIMITS.option))
        throw new ServiceError(400, `Вопрос ${n}: варианты должны быть непустыми строками до ${LIMITS.option} символов`);
      if (new Set(q.options.map((o) => o.trim())).size !== q.options.length)
        throw new ServiceError(400, `Вопрос ${n}: варианты ответа повторяются`);
    }
  });

  const survey = repo.insertSurvey({ title: String(title).trim(), description: description || null, created_by: createdBy });
  questions.forEach((q, i) =>
    repo.insertQuestion({
      survey_id: survey.id,
      text: q.text.trim(),
      type: q.type,
      options: q.type === "text" ? null : q.options.map((o) => o.trim()),
      order_index: i + 1
    })
  );
  return getSurvey(survey.id);
}
