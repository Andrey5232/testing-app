// Демонстрация поиска.
// Запуск: node survey-website/algorithms/demo-search.js
import { binarySearch, tokenize, stem } from "./search.js";
import { listSurveys, createSurvey } from "../survey/SurveyService.js";

console.log("=== 1. Бинарный поиск ===");
const ids = Array.from({ length: 1_000_000 }, (_, i) => i + 1); // миллион id: 1..1000000
for (const id of [777_777, 1, 2_000_000]) {
  const r = binarySearch(ids, id);
  console.log(`   id ${id}: ${r.index === -1 ? "не найден" : "найден"} за ${r.steps} шагов (перебором было бы до ${ids.length})`);
}

console.log("\n=== 2. Подготовка текста ===");
console.log("   tokenize('Ёлка в ОФИСЕ!') =", JSON.stringify(tokenize("Ёлка в ОФИСЕ!")));
console.log("   stem: английский ->", stem("английский"), "| курсы ->", stem("курсы"), "| обед ->", stem("обед"));

console.log("\n=== 3. Поиск опросов по индексу ===");
for (const q of ["английский", "курсы", "англ курс", "обед", "КОРПОРАТИВ", "удаленная", "новогодний", "монитор", "космос", "   "]) {
  const found = listSurveys({ q }).map((s) => `${s.title} [${s.relevance ?? "-"}]`);
  console.log(`   «${q}» -> ${found.length ? found.join("; ") : "ничего не найдено"}`);
}

console.log("\n=== 4. Поиск + другая сортировка ===");
console.log("   «курс», sort=popular ->", listSurveys({ q: "курс", sort: "popular" }).map((s) => `${s.title} (ответов: ${s.respondents_count})`).join("; "));

console.log("\n=== 5. Новый опрос сразу попадает в индекс ===");
console.log("   «ёлка» до:    ", listSurveys({ q: "ёлка" }).map((s) => s.title).join("; ") || "ничего не найдено");
createSurvey({ title: "Ёлка в офисе", questions: [{ text: "Ставим ёлку?", type: "single", options: ["Да", "Нет"] }] }, 1);
console.log("   «елка» после: ", listSurveys({ q: "елка" }).map((s) => s.title).join("; "));
