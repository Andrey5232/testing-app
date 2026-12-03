// Модуль подбора: собирает данные из хранилища и вызывает алгоритм recommend().
import * as repo from "../server/repository.js";
import { listSurveys } from "./SurveyService.js";
import { recommend } from "../algorithms/recommend.js";

const REASONS = {
  similar: "Это проходили участники, похожие на вас",
  popular: "Популярный опрос"
};

export function getRecommendations(userId, limit = 5) {
  // Кто какие опросы прошёл: один проход по таблице ответов, O(R)
  const taken = new Map();
  for (const r of repo.findAllResponses()) {
    if (!taken.has(r.user_id)) taken.set(r.user_id, new Set());
    taken.get(r.user_id).add(r.survey_id);
  }

  const surveys = listSurveys({ sort: "popular" });
  const byId = new Map(surveys.map((s) => [s.id, s]));

  return recommend({ userId, taken, surveys, limit }).map((r) => ({
    id: r.survey_id,
    title: byId.get(r.survey_id).title,
    description: byId.get(r.survey_id).description,
    respondents_count: byId.get(r.survey_id).respondents_count,
    score: r.score,
    reason: REASONS[r.reason]
  }));
}
