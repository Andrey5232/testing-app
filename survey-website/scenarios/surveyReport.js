// СЦЕНАРИЙ 3. Отчёт по опросу — ОБЪЕДИНЕНИЕ ДАННЫХ ДВУХ СИСТЕМ.
//   Survey DB:  опрос, ответы, статистика, user_id респондентов;
//   BaaS:       display_name автора и каждого респондента.
// Если BaaS недоступен — отчёт всё равно строится, но без имён.
import { verifyUser } from "./verifyUser.js";
import { getSurvey } from "../survey/SurveyService.js";
import { getSurveyStats } from "../stats/StatsService.js";
import { findResponsesBySurvey } from "../server/repository.js";
import { getProfile } from "../api-client/BaasApiClient.js";
import { BaasApiError } from "../api-client/errors.js";

export async function surveyReport(token, userId, surveyId) {
  await verifyUser(token, userId);        // отчёт видят только вошедшие
  const survey = getSurvey(surveyId);     // Survey DB (404, если нет)
  const stats = getSurveyStats(surveyId); // Survey DB

  // Уникальные user_id: автор + все, кто отвечал
  const responses = findResponsesBySurvey(surveyId);
  const ids = [...new Set([survey.created_by, ...responses.map((r) => r.user_id)])];

  // По каждому user_id спрашиваем имя у BaaS (параллельно)
  let baasAvailable = true;
  const names = new Map();
  await Promise.all(ids.map(async (id) => {
    try {
      names.set(id, (await getProfile(id, token)).display_name);
    } catch (e) {
      if (!(e instanceof BaasApiError)) throw e;
      if (e.status === 0) baasAvailable = false;
      names.set(id, e.status === 404 ? `Пользователь #${id} (нет в BaaS)` : `Пользователь #${id}`);
    }
  }));

  const respondents = ids
    .filter((id) => responses.some((r) => r.user_id === id))
    .map((id) => ({
      user_id: id,
      display_name: names.get(id),
      answered_at: responses.find((r) => r.user_id === id).created_at
    }));

  return {
    survey_id: survey.id,
    title: survey.title,
    author: { user_id: survey.created_by, display_name: names.get(survey.created_by) },
    baas_available: baasAvailable,
    respondents_count: stats.respondents,
    respondents,
    questions: stats.questions
  };
}
