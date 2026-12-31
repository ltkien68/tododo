// Ba mẫu thiết kế khác. Mỗi mẫu chỉ viết lại phần hiển thị, dữ liệu và thao tác dùng chung ở gym.js.

const range = (length) => Array.from({ length }, (_, index) => index);
const weekDates = () => range(7).map((index) => addDays(mondayOf(cursor), index));
const shortDay = (iso) => DAY_NAMES[weekdayOf(iso)].replace("Thứ ", "T").replace("Chủ nhật", "CN");
const load = (entry) => (entry.kg ? `${entry.kg} kg` : "Tự trọng");
const totalSets = (iso) => planFor(iso).reduce((sum, entry) => sum + entry.sets, 0);
const doneSets = (iso) => planFor(iso).reduce((sum, entry) => sum + setsDone(iso, entry), 0);
const statusClass = (iso) => (isComplete(iso) ? "done" : planFor(iso).length ? "planned" : "rest");
const dayTitle = () => `${DAY_NAMES[weekdayOf(cursor)]}, ${shortDate(cursor)}`;
const monthTitle = () => `Tháng ${fromIso(cursor).getMonth() + 1}/${fromIso(cursor).getFullYear()}`;
const emptyDay = () => `<p class="empty">Ngày này chưa có lịch. Mở Thư viện bài tập để thêm</p>`;
const dayLabel = (iso) => `${shortDate(iso)}, ${isComplete(iso) ? "đã tập xong" : planFor(iso).length ? "có lịch tập" : "ngày nghỉ"}`;

// Các tuần phủ kín tháng đang xem, mỗi tuần 7 ngày
function monthWeeks() {
  const date = fromIso(cursor);
  const first = toIso(new Date(date.getFullYear(), date.getMonth(), 1));
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const start = mondayOf(first);
  return range(Math.ceil((weekdayOf(first) + days) / 7)).map((week) => range(7).map((day) => addDays(start, week * 7 + day)));
}
const inMonth = (iso) => fromIso(iso).getMonth() === fromIso(cursor).getMonth();
const dayAttrs = (iso) => `data-date="${iso}" draggable="${planFor(iso).length > 0}" aria-label="${dayLabel(iso)}"`;
const dayFlags = (iso) => `${statusClass(iso)} ${iso === TODAY ? "today" : ""} ${inMonth(iso) ? "" : "outside"}`;

// Số buổi liền nhau đã tập xong, ngày nghỉ không làm đứt chuỗi
function streak() {
  let count = 0;
  for (let back = 0; back < 120; back++) {
    const iso = addDays(TODAY, -back);
    if (isComplete(iso)) count++;
    else if (planFor(iso).length && iso !== TODAY) break;
  }
  return count;
}

const entryButton = (iso, entry, index, inner) =>
  `<button class="entry ${setsDone(iso, entry) === entry.sets ? "done" : ""}" draggable="true" data-entry="${index}" data-from="${iso}">${inner}</button>`;

const setButton = (entry, index, pressed, inner, label) =>
  `<button class="tick" data-set="${index}" data-id="${entry.id}" aria-pressed="${pressed}" aria-label="${label}">${inner}</button>`;

/* ===== Mẫu B: sổ tập, kẻ dòng, đọc như bảng số ===== */
function ledgerMonth() {
  const rows = monthWeeks().map((week) => {
    const cells = week.map((iso) => `<button class="box ${dayFlags(iso)}" ${dayAttrs(iso)}><b>${fromIso(iso).getDate()}</b><span>${sessionName(planFor(iso))}</span></button>`);
    const planned = week.reduce((sum, iso) => sum + totalSets(iso), 0);
    const done = week.reduce((sum, iso) => sum + doneSets(iso), 0);
    return `${cells.join("")}<div class="week-total"><b>${done}</b><span>/${planned} set</span></div>`;
  });
  const heads = [...DAY_NAMES.map((name) => name.replace("Chủ nhật", "CN")), "Cả tuần"];
  return calendarShell(`${toolbar(monthTitle())}<div class="ledger">${heads.map((name) => `<div class="head">${name}</div>`).join("")}${rows.join("")}</div>`);
}

function ledgerWeek() {
  const days = weekDates();
  const ids = [...new Set(days.flatMap((iso) => planFor(iso).map((entry) => entry.id)))];
  const cell = (iso, id) => {
    const index = planFor(iso).findIndex((entry) => entry.id === id);
    const entry = planFor(iso)[index];
    return `<td data-date="${iso}">${entry ? entryButton(iso, entry, index, `<b>${entry.sets}×${entry.reps}</b><span>${load(entry)}</span>`) : ""}</td>`;
  };
  const rows = ids.map((id) => `<tr><th scope="row">${exerciseById(id).name}<span>${exerciseById(id).muscle}</span></th>${days.map((iso) => cell(iso, id)).join("")}</tr>`);
  const heads = days.map((iso) => `<th scope="col" class="${iso === TODAY ? "today" : ""}"><a href="${pageUrl("ngay.html", iso)}">${shortDay(iso)}<span>${shortDate(iso)}</span></a></th>`);
  return calendarShell(`${toolbar(`${shortDate(days[0])} - ${shortDate(days[6])}`)}<div class="scroll"><table class="matrix">
    <thead><tr><th scope="col">Bài tập</th>${heads.join("")}</tr></thead>
    <tbody>${rows.join("")}<tr><th scope="row" class="muted">Thả bài mới</th>${days.map((iso) => `<td data-date="${iso}" class="drop">${icon("plus")}</td>`).join("")}</tr></tbody></table></div>`);
}

function ledgerDay() {
  const tables = planFor(cursor).map((entry) => {
    const exercise = exerciseById(entry.id);
    const count = setsDone(cursor, entry);
    const rows = range(entry.sets).map((index) => `<tr class="${index < count ? "done" : ""}"><td>${index + 1}</td><td>${load(entry)}</td><td>${entry.reps}</td>
      <td>${setButton(entry, index, index < count, icon(index < count ? "check" : "minus"), `Set ${index + 1}`)}</td></tr>`);
    return `<article class="record"><header><h2>${exercise.name}</h2><span class="${count === entry.sets ? "badge" : "muted"}">${count === entry.sets ? "Hoàn thành" : `${count}/${entry.sets}`}</span></header>
      <table><thead><tr><th>Set</th><th>Tạ</th><th>Rep</th><th>Xong</th></tr></thead><tbody>${rows.join("")}</tbody></table>
      <details><summary>Hình minh họa và cách tập</summary>${guide(exercise)}</details></article>`;
  });
  return calendarShell(`${toolbar(dayTitle())}<div class="records" data-date="${cursor}">${tables.join("") || emptyDay()}</div>`);
}

function ledgerLibrary() {
  const rows = EXERCISES.map((exercise) => `<article class="manual"><header><h2>${exercise.name}</h2><span class="muted">${exercise.muscle}</span></header>
    <div class="manual-body">${figure(exercise)}<ol class="steps">${exercise.steps.map((text, index) => `<li>${figure(exercise, index + 1)}<span><b>${index + 1}.</b> ${text}</span></li>`).join("")}</ol></div>
    <p class="note">${icon("triangle-alert")}${exercise.note}</p></article>`);
  return `<main class="layout"><section class="manuals">${rows.join("")}</section></main>`;
}

/* ===== Mẫu C: tối, chữ lớn, mỗi lúc một bài ===== */
function focusMonth() {
  const cells = monthWeeks().flat().map((iso) => {
    const percent = totalSets(iso) ? Math.round((doneSets(iso) / totalSets(iso)) * 100) : 0;
    return `<button class="ring ${dayFlags(iso)}" style="--percent:${percent}" ${dayAttrs(iso)}><span>${fromIso(iso).getDate()}</span></button>`;
  });
  return calendarShell(`${toolbar(monthTitle())}<div class="streak"><strong>${streak()}</strong><p>buổi liên tiếp chưa bỏ lỡ</p></div>
    <div class="rings">${DAY_NAMES.map((name) => `<div class="head">${name.replace("Thứ ", "T").replace("Chủ nhật", "CN")}</div>`).join("")}${cells.join("")}</div>`);
}

function focusWeek() {
  const days = weekDates();
  const rows = days.map((iso) => {
    const tiles = planFor(iso).map((entry, index) => entryButton(iso, entry, index, `${figure(exerciseById(entry.id))}<b>${exerciseById(entry.id).name}</b><span>${entry.sets}×${entry.reps} · ${load(entry)}</span>`));
    return `<div class="lane ${dayFlags(iso).replace("outside", "")}" data-date="${iso}"><a href="${pageUrl("ngay.html", iso)}"><b>${shortDay(iso)}</b><span>${shortDate(iso)}</span></a>
      <div class="tiles">${tiles.join("") || '<p class="muted">Nghỉ</p>'}</div></div>`;
  });
  return calendarShell(`${toolbar(`${shortDate(days[0])} - ${shortDate(days[6])}`)}<div class="lanes">${rows.join("")}</div>`);
}

function focusDay() {
  const items = planFor(cursor);
  const current = items.find((entry) => entry.id === focusId) ?? items.find((entry) => setsDone(cursor, entry) < entry.sets) ?? items.at(-1);
  if (!current) return calendarShell(`${toolbar(dayTitle())}<div data-date="${cursor}">${emptyDay()}</div>`);
  const exercise = exerciseById(current.id);
  const count = setsDone(cursor, current);
  const complete = count === current.sets;
  const bars = range(current.sets).map((index) => `<i class="${index < count ? "on" : ""}"></i>`).join("");
  const queue = items.map((entry) => `<button class="entry ${setsDone(cursor, entry) === entry.sets ? "done" : ""}" data-focus="${entry.id}" aria-pressed="${entry === current}">
    <b>${exerciseById(entry.id).name}</b><span>${setsDone(cursor, entry)}/${entry.sets} set</span></button>`);
  const action = complete
    ? `<p class="badge">${icon("circle-check")}Hoàn thành bài này</p>`
    : `<button class="big" data-set="${count}" data-id="${current.id}">Xong set ${count + 1}</button>`;
  const undo = count ? `<button class="btn ghost" data-set="${count - 1}" data-id="${current.id}">${icon("undo-2")}Bỏ set vừa tích</button>` : "";
  return calendarShell(`${toolbar(dayTitle())}<div class="stage" data-date="${cursor}">
    <article>${figure(exercise)}<h2>${exercise.name}</h2><p class="load">${load(current)} × ${current.reps} rep</p><div class="bars" aria-label="${count}/${current.sets} set">${bars}</div>${action}${undo}
      <details><summary>Cách tập từng bước</summary>${guide(exercise)}</details></article>
    <aside class="queue">${queue.join("")}</aside></div>`);
}

function focusLibrary() {
  const posters = EXERCISES.map((exercise) => `<article class="poster">${figure(exercise)}<h2>${exercise.name}</h2><p class="muted">${exercise.muscle}</p>
    <details><summary>Xem từng bước</summary>${guide(exercise)}</details></article>`);
  return `<main class="layout"><section class="posters">${posters.join("")}</section></main>`;
}

/* ===== Mẫu D: thẻ hình, bo tròn, kiểu ứng dụng điện thoại ===== */
function cardMonth() {
  const cells = monthWeeks().flat().map((iso) => `<button class="bubble ${dayFlags(iso)}" ${dayAttrs(iso)}>${isComplete(iso) ? icon("check") : fromIso(iso).getDate()}</button>`);
  const upcoming = range(14).map((ahead) => addDays(TODAY, ahead)).filter((iso) => planFor(iso).length && !isComplete(iso)).slice(0, 3);
  const cards = upcoming.map((iso) => `<a class="next" href="${pageUrl("ngay.html", iso)}">${figure(exerciseById(planFor(iso)[0].id))}
    <div><h3>${sessionName(planFor(iso))}</h3><p class="muted">${DAY_NAMES[weekdayOf(iso)]}, ${shortDate(iso)} · ${planFor(iso).length} bài</p></div></a>`);
  return calendarShell(`<div class="phone">${toolbar(monthTitle())}<div class="bubbles">${DAY_NAMES.map((name) => `<div class="head">${name.replace("Thứ ", "T").replace("Chủ nhật", "CN")}</div>`).join("")}${cells.join("")}</div>
    <h2>Buổi sắp tới</h2>${cards.join("") || '<p class="muted">Chưa có buổi nào trong 2 tuần tới</p>'}</div>`);
}

function cardList(iso) {
  return planFor(iso).map((entry, index) => {
    const exercise = exerciseById(entry.id);
    const count = setsDone(iso, entry);
    const dots = range(entry.sets).map((set) => setButton(entry, set, set < count, set < count ? icon("check") : set + 1, `Set ${set + 1}, ${entry.reps} rep`));
    return `<article class="card-lift ${count === entry.sets ? "done" : ""}">${figure(exercise)}<div>
      ${entryButton(iso, entry, index, `<b>${exercise.name}</b><span>${entry.sets} set × ${entry.reps} rep · ${load(entry)}</span>`)}
      <div class="dots">${dots.join("")}</div>${count === entry.sets ? '<p class="badge">Hoàn thành</p>' : ""}</div>
      <details><summary>Cách tập từng bước</summary>${guide(exercise)}</details></article>`;
  }).join("") || emptyDay();
}

function cardWeek() {
  const strip = weekDates().map((iso) => `<button class="pill ${dayFlags(iso).replace("outside", "")}" data-select="${iso}" data-date="${iso}" aria-pressed="${iso === cursor}" aria-label="${dayLabel(iso)}">
    <span>${shortDay(iso)}</span><b>${fromIso(iso).getDate()}</b></button>`);
  return calendarShell(`<div class="phone">${toolbar(monthTitle())}<div class="strip">${strip.join("")}</div><h2>${dayTitle()}</h2><div class="stack" data-date="${cursor}">${cardList(cursor)}</div></div>`);
}

function cardDay() {
  const percent = totalSets(cursor) ? Math.round((doneSets(cursor) / totalSets(cursor)) * 100) : 0;
  return calendarShell(`<div class="phone">${toolbar(dayTitle())}<div class="meter" role="progressbar" aria-valuenow="${percent}" aria-label="Tiến độ buổi tập"><i style="width:${percent}%"></i></div>
    <p class="muted">${doneSets(cursor)}/${totalSets(cursor)} set</p><div class="stack" data-date="${cursor}">${cardList(cursor)}</div></div>`);
}

function cardLibrary() {
  return `<main class="layout"><section class="phone wide"><h2>Bài tập phổ biến</h2>${exerciseList(false)}</section></main>`;
}

const SKINS = {
  b: { month: ledgerMonth, week: ledgerWeek, day: ledgerDay, library: ledgerLibrary },
  c: { month: focusMonth, week: focusWeek, day: focusDay, library: focusLibrary },
  d: { month: cardMonth, week: cardWeek, day: cardDay, library: cardLibrary },
};
