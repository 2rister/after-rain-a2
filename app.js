const app = document.querySelector("main"),
  nav = document.querySelector("nav"),
  key = "after-rain-v2";
const names = [
  "Vocabulary",
  "Grammar",
  "Use of English",
  "Listening",
  "Reading",
  "Writing",
];
const desc = [
  "Лексика",
  "Грамматика",
  "Текст с пропусками",
  "Аудирование",
  "Чтение",
  "Рассказ о поездке",
];
const criteria = [
  "Написано не менее 50 слов.",
  "Указаны время, место и способ передвижения.",
  "Описаны два события и неожиданная проблема.",
  "Есть решение проблемы и личное мнение с объяснением.",
  "Есть абзацы, связки и правильные формы Past Simple.",
];
const fresh = () => ({
  answers: {},
  retry: {},
  checked: [],
  essay: "",
  marks: [],
  last: 0,
});
let s = fresh(),
  groups = [],
  page,
  storage = true;
try {
  s = JSON.parse(localStorage.getItem(key)) || s;
} catch {
  storage = false;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    storage = false;
  }
  if (!storage && !document.querySelector("aside"))
    app.insertAdjacentHTML(
      "beforebegin",
      "<aside>Хранилище недоступно. Не закрывай вкладку до конца теста.</aside>",
    );
}
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const norm = (v) =>
  String(v ?? "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ");
const correct = (i, j) => {
  let item = groups[i].items[j];
  return [item.answer, ...(item.accept || [])].some(
    (a) => norm(a) === norm(s.answers[i]?.[j]),
  );
};
const done = (i) => s.checked.includes(i);
const size = (i) => groups[i].items?.length || 5;
const score = (i) =>
  !done(i)
    ? (s.retry[i] ?? 0)
    : i === 12
      ? s.marks.filter(Boolean).length
      : groups[i].items.filter((_, j) => correct(i, j)).length;
const sum = (f) => groups.reduce((n, _, i) => n + f(i), 0);
const next = () => groups.findIndex((_, i) => !done(i));
const go = (id, label, cls = "primary") =>
  `<button data-go="${id}" class="${cls}">${label}</button>`;
const row = (i, name, info, n) =>
  go(
    i,
    `<span class="num">${String(n).padStart(2, "0")}</span><span class="fill"><b>${name}</b><span class="sub">${info}</span></span>`,
    "row",
  );
const meter = (n, max) =>
  `<progress value="${n}" max="${max}" aria-label="Прогресс"></progress>`;
function home() {
  const n = sum((i) => (done(i) ? size(i) : 0)),
    target = done(s.last) ? next() : s.last;
  return `<div class="hero"><small>ВАРИАНТ 02　/　MID-YEAR TEST</small><h1>After Rain</h1>
 <p>${n === 80 ? "Тест завершён" : n ? "Проверено " + n + " из 80 баллов" : "6 разделов　·　80 баллов"}</p>
 ${go(target < 0 ? "results" : target, target < 0 ? "К результатам →" : s.checked.length || Object.keys(s.answers).length || s.essay ? "Продолжить →" : "Начать тест →")}</div>
 <div class="spread"><h2>Разделы теста</h2><small>${s.checked.length} / 13</small></div>
 <div class="grid">${names
   .map((name, k) => {
     const ids = groups
       .map((g, i) => (g.section === name ? i : -1))
       .filter((i) => i >= 0);
     const first = ids.find((i) => !done(i)),
       max = ids.reduce((a, i) => a + size(i), 0);
     return row(
       first ?? ids[0],
       name,
       desc[k] +
         " · " +
         (first === undefined
           ? ids.reduce((a, i) => a + score(i), 0) + "/"
           : "") +
         max +
         " б.",
       k + 1,
     );
   })
   .join(
     "",
   )}</div><h2>Как заниматься</h2><p>Проверяй ответы после каждого задания. Ошибки можно разобрать и решить заново. Прогресс хранится только в этом браузере.</p>`;
}
function results(errors) {
  let auto = sum(score) - score(12),
    wrong = groups.flatMap((g, i) =>
      i < 12 && (done(i) || i in s.retry) && score(i) < size(i) ? [i] : [],
    );
  let ids = errors ? wrong : groups.map((_, i) => i);
  return `<section><small>MID-YEAR　/　02</small><h1>${errors ? "Работа над ошибками" : "Результаты"}</h1>
 ${errors ? "<p>Повтори задания, где остались ошибки. Верные ответы сохранятся.</p>" : `<div class="card"><small>${next() < 0 ? "ИТОГО" : "НАБРАНО СЕЙЧАС"}</small><h1>${sum(score)} / 80</h1>${meter(sum(score), 80)}<p>Автопроверка　${auto} / 75<br>Письмо · самооценка　${done(12) ? score(12) : "—"} / 5</p></div>`}
 ${!ids.length ? "<h2>Ошибок пока нет</h2>" : ""}
 <div class="actions">${next() >= 0 ? go(next(), "Продолжить →") : go(errors ? "results" : "errors", errors ? "Итоги" : "Разобрать ошибки", "secondary")}</div>
 ${ids.map((i) => row(i, groups[i].title, groups[i].section + " · " + (done(i) ? score(i) + " / " + size(i) : i in s.retry ? "Повтор · " + score(i) + " / " + size(i) : "не проверено"), i + 1)).join("")}
 ${errors ? "" : '<div class="actions"><button data-reset class="bad">Сбросить весь прогресс</button></div>'}</section>`;
}
function question(i, t, j) {
  const a = s.answers[i]?.[j],
    checked = done(i),
    ok = correct(i, j),
    lock = checked ? "disabled" : "";
  return `<div class="card ${checked && !ok ? "wrong" : ""}"><div class="question" id="q${j}"><small>0${j + 1}　</small>${esc(t.q)}</div>
 ${t.options ? `<div class="options" role="group" aria-labelledby="q${j}">${t.options.map((o, k) => `<button class="option" data-j="${j}" data-k="${k}" aria-pressed="${a === o}" ${lock}><span>${String.fromCharCode(65 + k)}</span>${esc(o)}</button>`).join("")}</div>` : `<input type="text" data-j="${j}" aria-labelledby="q${j}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ответ на английском" value="${esc(a)}" ${lock}>`}
 ${checked ? `<div class="${ok ? "good" : "bad"}">${ok ? "✓ Верно" : "Верный ответ · " + esc(t.answer)}</div><p>${esc(t.why)}</p>` : ""}</div>`;
}
const words = () => s.essay.match(/[a-z]+(?:['’-][a-z]+)*/gi)?.length || 0;
function writing() {
  return `<div class="card"><div class="question">Write about a trip that didn’t go as planned. Write at least 50 words.</div>
 <ul><li>Where and when did you go? How did you travel?</li><li>What two things did you do? What went wrong?</li><li>How did you solve the problem? Did you enjoy the trip? Why or why not?</li></ul>
 <p>Use the past simple. Organise your ideas into paragraphs. Try first, but, so, because and finally.</p></div>
 <div class="card"><textarea aria-label="Your story" placeholder="Last summer…" ${done(12) ? "readonly" : ""}>${esc(s.essay)}</textarea><small id="count">${words()} / 50 слов</small></div>
 <h2>Самопроверка</h2><p>Отметь выполненные пункты. Каждый даёт один балл.</p>
 ${criteria.map((c, j) => `<label><input type="checkbox" data-mark="${j}" ${s.marks[j] ? "checked" : ""} ${!j || done(12) ? "disabled" : ""}>${c}</label>`).join("")}`;
}
function task(i) {
  const g = groups[i],
    checked = done(i),
    dest = next() < 0 ? "results" : !done(i + 1) && i < 12 ? i + 1 : next();
  return `<section>${go("home", "‹　Все разделы", "back")}<div class="spread"><small>${g.section.toUpperCase()}</small><small>${i + 1} / 13</small></div>
 ${meter(i + 1, 13)}<h1>${g.title}</h1><p>${g.instruction || ""}</p>
 ${checked ? `<div class="spread"><h2>${score(i)} / ${size(i)} баллов</h2>${go(dest, "Дальше →", "secondary")}</div>` : ""}
 ${g.passage ? `<details open><summary>${i === 2 ? "Word bank" : "Текст"}</summary><div class="passage">${esc(g.passage)}</div></details>` : ""}
 ${g.audio ? `<div class="card player"><audio controls preload="metadata" src="${g.audio}"></audio></div>` : ""}
 ${i === 12 ? writing() : g.items.map((t, j) => question(i, t, j)).join("")}
 ${g.transcript && done(8) && done(9) ? `<details><summary>Текст записи</summary><div class="passage">${esc(g.transcript)}</div></details>` : ""}
 <div id="notice" role="alert" class="bad"></div><div class="actions">
 ${checked ? (score(i) < size(i) || i === 12 ? '<button class="secondary" data-retry>' + (i === 12 ? "Изменить рассказ" : "Повторить ошибки") + "</button>" : "") + go(dest, dest === "results" ? "К итогам →" : "Дальше →") : (i ? go(i - 1, "Назад", "secondary") : "") + '<button class="primary" data-check>' + (i === 12 ? "Сохранить оценку" : "Проверить") + "</button>"}</div></section>`;
}
function render(id) {
  page = id;
  if (typeof id === "number" && !done(id)) s.last = id;
  app.innerHTML =
    id === "home"
      ? home()
      : typeof id === "number"
        ? task(id)
        : results(id === "errors");
  nav.innerHTML = [
    ["home", "Главная", "M3 10L12 3l9 7v11h-7v-7h-4v7H3Z"],
    ["errors", "Ошибки", "M4 11a8 8 0 1 1 2 7M4 4v7h7"],
    ["results", "Итоги", "M5 20V10m7 10V4m7 16v-7"],
  ]
    .map(
      ([to, label, path]) =>
        `<button data-go="${to}" ${id === to || (to === "home" && typeof id === "number") ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${path}"/></svg>${label}</button>`,
    )
    .join("");
  save();
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function visit(id) {
  if (page !== id) history.pushState(id, "", "#" + id);
  render(id);
}
function route() {
  const id = location.hash.slice(1);
  render(
    /^(?:[0-9]|1[0-2])$/.test(id)
      ? +id
      : ["results", "errors"].includes(id)
        ? id
        : "home",
  );
}
function answer(j, value) {
  s.answers[page] ??= {};
  s.answers[page][j] = value;
  save();
}
app.oninput = ({ target: t }) => {
  if (t.type === "text") answer(t.dataset.j, t.value);
  if (t.tagName === "TEXTAREA") {
    s.essay = t.value;
    s.marks = [words() >= 50];
    document
      .querySelectorAll("[data-mark]")
      .forEach((el) => (el.checked = false));
    document.querySelector("#count").textContent = words() + " / 50 слов";
    document.querySelector('[data-mark="0"]').checked = s.marks[0];
  }
  if (t.type === "checkbox") s.marks[t.dataset.mark] = t.checked;
  save();
};
document.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    i = page,
    g = groups[i];
  if ("go" in d) return visit(/^\d+$/.test(d.go) ? +d.go : d.go);
  if ("reset" in d) {
    if (confirm("Удалить все ответы и рассказ из этого браузера?")) {
      s = fresh();
      visit("home");
    }
    return;
  }
  if ("k" in d) {
    answer(d.j, g.items[d.j].options[d.k]);
    for (const o of b.parentNode.children)
      o.setAttribute("aria-pressed", o === b);
  }
  if ("check" in d) {
    const missing =
      i === 12
        ? words() < 50
        : g.items.some((_, j) => !norm(s.answers[i]?.[j]));
    if (missing) {
      document.querySelector("#notice").textContent =
        i === 12
          ? "Напиши не менее 50 слов на английском."
          : "Заполни все ответы перед проверкой.";
      return;
    }
    delete s.retry[i];
    s.checked.push(i);
    render(i);
  }
  if ("retry" in d) {
    if (i < 12) s.retry[i] = score(i);
    s.checked = s.checked.filter((n) => n !== i);
    g.items?.forEach((_, j) => {
      if (!correct(i, j)) delete s.answers[i][j];
    });
    render(i);
  }
};
fetch("test.json")
  .then((r) => r.json())
  .then((data) => {
    groups = data.map((g) => ({ ...g, title: g.title.replace(/^\d+ · /, "") }));
    groups.push({ section: "Writing", title: "A change of plan" });
    window.onpopstate = route;
    route();
  })
  .catch(
    () => (app.textContent = "Не удалось загрузить тест. Обнови страницу."),
  );
