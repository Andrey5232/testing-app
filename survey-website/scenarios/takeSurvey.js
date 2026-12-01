// СЦЕНАРИЙ 1. Прохождение опроса.
//   1) BaaS: проверить токен и получить профиль пользователя;
//   2) Survey: проверить и сохранить ответы с user_id из BaaS.
import { verifyUser } from "./verifyUser.js";
import { submitResponses } from "../survey/ResponseService.js";

export async function takeSurvey(token, userId, surveyId, answers) {
  const profile = await verifyUser(token, userId);                // данные из BaaS
  const result = submitResponses(surveyId, profile.id, answers);  // данные в Survey DB
  return { ...result, respondent: profile.display_name };
}
