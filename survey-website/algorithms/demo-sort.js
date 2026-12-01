// Демонстрация сортировки опросов.
// Запуск: node survey-website/algorithms/demo-sort.js
import { mergeSort } from "./sort.js";
import { listSurveys } from "../survey/SurveyService.js";
import { insertSurvey, insertResponse } from "../server/repository.js";

// Добавим опросы, чтобы было что сортировать
insertSurvey({ title: "Ёлка в офисе", description: "Ставим ёлку?", created_by: 3 });
insertSurvey({ title: "Анкета новичка", description: "Для новых сотрудников", created_by: 2 });
[4, 5, 6, 7].forEach((u) => insertResponse({ survey_id: 2, question_id: 4, user_id: u, answer: "Квест" }));

const show = (list) => list.map((s) => `${s.title} (ответов: ${s.respondents_count}, ${s.created_at.slice(0, 10)})`);

console.log("=== 1. Сортировка слиянием на числах ===");
console.log("   было:  ", JSON.stringify([38, 27, 43, 3, 9, 82, 10]));
console.log("   стало: ", JSON.stringify(mergeSort([38, 27, 43, 3, 9, 82, 10], (a, b) => a - b)));

for (const [sort, title] of [["new", "сначала новые"], ["popular", "по популярности"], ["title", "по алфавиту"]]) {
  console.log(`\n=== Опросы: ${title} (sort=${sort}) ===`);
  show(listSurveys({ sort })).forEach((line, i) => console.log(`   ${i + 1}. ${line}`));
}

console.log("\n=== Устойчивость: одинаковые ключи сохраняют порядок ===");
const people = [{ n: "Аня", g: 5 }, { n: "Борис", g: 4 }, { n: "Вера", g: 5 }, { n: "Глеб", g: 4 }];
console.log("   по оценке:", mergeSort(people, (a, b) => b.g - a.g).map((p) => `${p.n}(${p.g})`).join(", "));

console.log("\n=== Ошибка: неизвестная сортировка ===");
try { listSurveys({ sort: "abc" }); } catch (e) { console.log(`   ${e.message} (HTTP ${e.status})`); }
