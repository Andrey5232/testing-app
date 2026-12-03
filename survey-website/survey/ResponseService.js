// Модуль ответов: проверка и сохранение ответов пользователя на опрос.
import * as repo from "../server/repository.js";
import { getSurvey } from "./SurveyService.js";
import { ServiceError } from "./ServiceError.js";

// answers: [{ question_id, answer }]
//   single   -> answer: "Вариант"
//   multiple -> answer: ["Вариант 1", "Вариант 2"]
//   text     -> answer: "Свободный текст"
export function submitResponses(surveyId, userId, answers) {
  const survey = getSurvey(surveyId); // 404, если опроса нет

  if (repo.findResponsesBySurvey(surveyId).some((r) => r.user_id === userId))
    throw new ServiceError(409, "Вы уже проходили этот опрос");
  if (!Array.isArray(answers)) throw new ServiceError(400, "Ответы должны быть списком");

  // Сначала проверяем ВСЕ ответы, и только потом сохраняем —
  // чтобы при ошибке в БД не осталась половина ответов.
  const rows = survey.questions.map((q) => {
    const a = answers.find((x) => x && x.question_id === q.id);
    if (!a || a.answer === undefined || a.answer === "" || (Array.isArray(a.answer) && a.answer.length === 0))
      throw new ServiceError(400, `Нет ответа на вопрос «${q.text}»`);

    let value;
    if (q.type === "single") {
      if (!q.options.includes(a.answer)) throw new ServiceError(400, `Недопустимый вариант в вопросе «${q.text}»`);
      value = a.answer;
    } else if (q.type === "multiple") {
      const list = Array.isArray(a.answer) ? a.answer : [a.answer];
      if (!list.every((v) => q.options.includes(v))) throw new ServiceError(400, `Недопустимый вариант в вопросе «${q.text}»`);
      value = [...new Set(list)].join("; ");
    } else {
      value = String(a.answer).trim().slice(0, 2000);
      if (!value) throw new ServiceError(400, `Пустой ответ на вопрос «${q.text}»`);
    }
    return { survey_id: surveyId, question_id: q.id, user_id: userId, answer: value };
  });

  const saved = rows.map((r) => repo.insertResponse(r));
  return { survey_id: surveyId, user_id: userId, saved_answers: saved.length };
}
