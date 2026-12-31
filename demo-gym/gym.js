// Bản mẫu giao diện: dữ liệu lưu trong localStorage, chưa nối với app.

const EXERCISES = [
  { id: "squat", name: "Squat với đòn tạ", muscle: "Chân", steps: ["Đặt đòn trên cơ cầu vai, chân rộng bằng vai.", "Đẩy hông ra sau, hạ đến khi đùi song song sàn.", "Đạp cả bàn chân để đứng lên."], note: "Không để gối đổ vào trong, giữ lưng thẳng." },
  { id: "deadlift", name: "Deadlift", muscle: "Lưng", steps: ["Đòn sát ống chân, nắm ngay ngoài gối.", "Siết bụng, ưỡn nhẹ ngực.", "Đẩy sàn ra xa, kéo đòn sát người."], note: "Lưng cong là dừng và giảm tạ." },
  { id: "bench", name: "Đẩy ngực ngang", muscle: "Ngực", steps: ["Nằm, ép hai bả vai xuống ghế.", "Hạ đòn chạm giữa ngực.", "Đẩy lên đến khi tay gần thẳng."], note: "Tạ nặng cần người đỡ." },
  { id: "incline", name: "Đẩy tạ đơn ghế dốc", muscle: "Ngực", steps: ["Ghế dốc 30 độ.", "Hạ tạ ngang ngực trên.", "Đẩy lên, không va hai tạ."], note: "Ghế càng dốc thì vai càng phải làm nhiều." },
  { id: "ohp", name: "Đẩy vai đứng", muscle: "Vai", steps: ["Đòn ngang xương đòn.", "Siết mông và bụng.", "Đẩy thẳng qua đầu."], note: "Không ngửa lưng để lấy đà." },
  { id: "lateral", name: "Nâng tạ ngang vai", muscle: "Vai", steps: ["Đứng, tạ hai bên hông.", "Nâng đến ngang vai, khuỷu hơi cong.", "Hạ chậm."], note: "Dùng tạ nhẹ, không giật người." },
  { id: "row", name: "Kéo tạ đòn gập người", muscle: "Lưng", steps: ["Gập người khoảng 45 độ.", "Kéo đòn về bụng dưới.", "Hạ có kiểm soát."], note: "Giữ lưng cố định suốt hiệp." },
  { id: "pulldown", name: "Kéo xô trên máy", muscle: "Lưng", steps: ["Nắm rộng hơn vai.", "Kéo khuỷu xuống sát sườn.", "Thả lên chậm."], note: "Không kéo thanh ra sau gáy." },
  { id: "curl", name: "Cuốn tạ tay trước", muscle: "Tay", steps: ["Khuỷu sát thân.", "Cuốn tạ lên.", "Hạ chậm đến thẳng tay."], note: "Không đung đưa lưng." },
  { id: "pushdown", name: "Đè cáp tay sau", muscle: "Tay", steps: ["Khuỷu kẹp sát sườn.", "Đè đến thẳng tay.", "Trả về ngang ngực."], note: "Chỉ cẳng tay chuyển động." },
  { id: "legpress", name: "Đạp đùi", muscle: "Chân", steps: ["Chân rộng bằng vai trên bàn đạp.", "Hạ đến khi gối gập khoảng 90 độ.", "Đạp lên."], note: "Không khóa cứng gối khi đạp hết." },
  { id: "plank", name: "Plank", muscle: "Bụng", steps: ["Chống khuỷu dưới vai.", "Siết bụng và mông.", "Giữ, thở đều (số rep tính bằng giây)."], note: "Hông võng là kết thúc hiệp." },
];
const DAY_NAMES = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
const LOOKS = { a: "A · Gốc", b: "B · Sổ tập", c: "C · Tập trung", d: "D · Thẻ hình" };
const FILES = { month: "thang.html", week: "tuan.html", day: "ngay.html", library: "bai-tap.html" };
const STORE_KEY = "demo-gym-v1";
const exerciseById = (id) => EXERCISES.find((exercise) => exercise.id === id);

/* Ngày tháng */
const toIso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fromIso = (iso) => new Date(`${iso}T00:00:00`);
const addDays = (iso, count) => { const date = fromIso(iso); date.setDate(date.getDate() + count); return toIso(date); };
const weekdayOf = (iso) => (fromIso(iso).getDay() + 6) % 7; // 0 = Thứ 2
const mondayOf = (iso) => addDays(iso, -weekdayOf(iso));
const shortDate = (iso) => `${fromIso(iso).getDate()}/${fromIso(iso).getMonth() + 1}`;
const TODAY = toIso(new Date());

/* Trạng thái
   weekly[thứ]: các luật lặp hằng tuần, mỗi luật có ngày bắt đầu nên đổi lịch không làm mất lịch sử
   dates[ngày]: lịch riêng của một ngày, ưu tiên hơn luật lặp
   done[ngày][mã bài]: số set đã tích */
const item = (id, sets, reps, kg) => ({ id, sets, reps, kg });
function sampleState() {
  const from = addDays(TODAY, -45);
  const weekly = [[], [], [], [], [], [], []];
  weekly[0] = [{ from, items: [item("bench", 4, 8, 40), item("ohp", 3, 10, 25), item("pushdown", 3, 12, 20)] }];
  weekly[2] = [{ from, items: [item("deadlift", 3, 5, 70), item("pulldown", 3, 10, 40), item("curl", 3, 12, 10)] }];
  weekly[4] = [{ from, items: [item("squat", 4, 8, 50), item("legpress", 3, 12, 80), item("plank", 3, 40, 0)] }];
  const done = {};
  for (let day = addDays(TODAY, -40); day < TODAY; day = addDays(day, 1)) {
    const rule = weekly[weekdayOf(day)][0];
    if (rule) done[day] = Object.fromEntries(rule.items.map((entry) => [entry.id, entry.sets]));
  }
  return { weekly, dates: {}, done };
}
// Một số khung xem trước chặn localStorage: khi đó trang vẫn chạy, chỉ không nhớ thay đổi
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
  } catch (error) {
    console.warn("Không đọc được dữ liệu đã lưu:", error);
    return null;
  }
}
const state = loadState() ?? sampleState();
function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Không lưu được dữ liệu:", error);
  }
}

const ruleFor = (iso) => state.weekly[weekdayOf(iso)].findLast((rule) => rule.from <= iso);
const planFor = (iso) => state.dates[iso] ?? ruleFor(iso)?.items ?? [];
const isRepeating = (iso) => !state.dates[iso] && (ruleFor(iso)?.items.length ?? 0) > 0;
const setsDone = (iso, entry) => Math.min(state.done[iso]?.[entry.id] ?? 0, entry.sets);
const isComplete = (iso) => planFor(iso).length > 0 && planFor(iso).every((entry) => setsDone(iso, entry) === entry.sets);
const sessionName = (items) => [...new Set(items.map((entry) => exerciseById(entry.id).muscle))].join(", ");

function setRule(iso, items) {
  const rules = state.weekly[weekdayOf(iso)].filter((rule) => rule.from < iso);
  state.weekly[weekdayOf(iso)] = [...rules, { from: iso, items }];
}
function savePlan(iso, items, repeat) {
  if (repeat) {
    setRule(iso, items);
    delete state.dates[iso];
  } else {
    if (isRepeating(iso)) setRule(iso, []); // tắt lặp: các tuần sau để trống
    state.dates[iso] = items;
  }
  save();
}
// Sửa riêng một ngày, không đụng đến luật lặp
function overrideDay(iso, items) {
  state.dates[iso] = items;
  save();
}
function moveDay(from, to) {
  if (from === to) return;
  const merged = [...planFor(to).filter((entry) => !planFor(from).some((moved) => moved.id === entry.id)), ...planFor(from)];
  overrideDay(to, merged);
  overrideDay(from, []);
}

/* Giao diện chung */
const view = document.body.dataset.view;
const params = new URLSearchParams(location.search);
let cursor = params.get("d") ?? TODAY;
let libraryOpen = false;
let picked = null; // bài đang chọn bằng nút cộng, dùng được trên điện thoại và bàn phím
let muscleFilter = "Tất cả";
let freshPlate = "";
let focusId = ""; // bài đang mở to ở mẫu C
const skin = ["b", "c", "d"].includes(params.get("m")) ? params.get("m") : "a";
document.body.dataset.skin = skin;
const pageUrl = (file, iso, look = skin) => `${file}?d=${iso}&m=${look}`;

const icon = (name) => `<i data-lucide="${name}"></i>`;
const app = document.getElementById("app");

/* Ô chèn hình: đặt tệp vào thư mục hinh/ là hình tự hiện, chưa có tệp thì còn khung trống */
function figure(exercise, step) {
  const file = step ? `${exercise.id}-${step}` : exercise.id;
  const label = step ? `Hình bước ${step}` : "Hình minh họa";
  return `<span class="slot"><span class="slot-label">${icon("image")}${label}<small>hinh/${file}.jpg</small></span>
    <img src="hinh/${file}.jpg" alt="${exercise.name}, ${label.toLowerCase()}" loading="lazy" onerror="this.remove()"></span>`;
}
const guide = (exercise) => `<ol class="steps">${exercise.steps.map((text, index) => `<li>${figure(exercise, index + 1)}<span><b>Bước ${index + 1}.</b> ${text}</span></li>`).join("")}</ol>
  <p class="note">${icon("triangle-alert")}${exercise.note}</p>`;

function header() {
  const tab = (key, file, iconName, label) => `<a href="${pageUrl(file, cursor)}" ${view === key ? 'aria-current="page"' : ""}>${icon(iconName)}${label}</a>`;
  return `<header class="top"><h1>Tập gym</h1><nav class="tabs" aria-label="Chế độ xem">
    ${tab("month", "thang.html", "calendar", "Tháng")}${tab("week", "tuan.html", "calendar-range", "Tuần")}
    ${tab("day", "ngay.html", "dumbbell", "Ngày")}${tab("library", "bai-tap.html", "book-open", "Bài tập")}</nav>
    <nav class="tabs looks" aria-label="Mẫu thiết kế">${Object.entries(LOOKS).map(([key, label]) => `<a href="${pageUrl(FILES[view], cursor, key)}" ${key === skin ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav></header>`;
}

function exerciseCard(exercise, canPick) {
  return `<article class="exercise ${picked === exercise.id ? "picked" : ""}">
    <div class="exercise-head" draggable="${canPick}" data-exercise="${exercise.id}">
      ${canPick ? icon("grip-vertical") : ""}<div><h3>${exercise.name}</h3><p class="muted">${exercise.muscle}</p></div>
      ${canPick ? `<button class="btn ghost icon" data-pick="${exercise.id}" aria-pressed="${picked === exercise.id}" aria-label="Chọn ${exercise.name} để xếp vào ngày">${icon("plus")}</button>` : ""}
    </div>
    ${canPick ? "" : figure(exercise)}
    <details><summary>Hình từng bước và lưu ý</summary>${canPick ? figure(exercise) : ""}${guide(exercise)}</details></article>`;
}

function exerciseList(canPick) {
  const muscles = ["Tất cả", ...new Set(EXERCISES.map((exercise) => exercise.muscle))];
  const shown = EXERCISES.filter((exercise) => muscleFilter === "Tất cả" || exercise.muscle === muscleFilter);
  return `<div class="chips">${muscles.map((name) => `<button class="btn" data-muscle="${name}" aria-pressed="${name === muscleFilter}">${name}</button>`).join("")}</div>
    <div class="exercises ${canPick ? "" : "grid"}">${shown.map((exercise) => exerciseCard(exercise, canPick)).join("")}</div>`;
}

function toolbar(title, extra = "") {
  return `<div class="toolbar">
    <button class="btn icon" data-shift="-1" aria-label="Trước">${icon("chevron-left")}</button><h2>${title}</h2>
    <button class="btn icon" data-shift="1" aria-label="Sau">${icon("chevron-right")}</button>
    <button class="btn" data-today>Hôm nay</button>
    <div class="end">${extra}<button class="btn" data-library aria-pressed="${libraryOpen}">${icon("panel-right")}Thư viện bài tập</button></div></div>`;
}

function calendarShell(content) {
  const library = libraryOpen
    ? `<aside class="library"><h2>Bài tập</h2><p class="muted">Kéo vào một ngày, hoặc bấm dấu cộng rồi bấm ngày</p>${exerciseList(true)}</aside>`
    : "";
  return `<main class="layout ${libraryOpen ? "split" : ""}"><section>${content}</section>${library}</main>`;
}

/* Lịch tháng */
function monthCell(iso, month) {
  const items = planFor(iso);
  const complete = isComplete(iso);
  const classes = ["cell", items.length && (complete ? "done" : "planned"), iso === TODAY && "today", fromIso(iso).getMonth() !== month && "outside"].filter(Boolean).join(" ");
  const status = complete ? "đã tập xong" : items.length ? "có lịch tập" : "ngày nghỉ";
  return `<button class="${classes}" data-date="${iso}" draggable="${items.length > 0}" aria-label="${shortDate(iso)}, ${status}">
    <span class="num">${fromIso(iso).getDate()}</span>
    ${items.length ? `<span class="name">${sessionName(items)}</span><span class="meta">${complete ? icon("check") : ""}${items.length} bài${isRepeating(iso) ? icon("repeat") : ""}</span>` : ""}</button>`;
}

function monthView() {
  const date = fromIso(cursor);
  const first = toIso(new Date(date.getFullYear(), date.getMonth(), 1));
  const start = mondayOf(first);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const cellCount = Math.ceil((weekdayOf(first) + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => monthCell(addDays(start, index), date.getMonth()));
  const completed = Array.from({ length: daysInMonth }, (_, index) => addDays(first, index)).filter(isComplete).length;
  return calendarShell(`${toolbar(`Tháng ${date.getMonth() + 1}/${date.getFullYear()}`)}
    <p><strong>${completed}</strong> buổi đã tập xong trong tháng</p>
    <div class="month">${DAY_NAMES.map((name) => `<div class="weekday">${name.replace("Chủ nhật", "CN")}</div>`).join("")}${cells.join("")}</div>
    <div class="legend"><span><i style="background:var(--primary)"></i>Đã tập xong</span><span><i style="background:color-mix(in oklab,var(--primary) 16%,var(--card))"></i>Đã lên lịch</span><span>Kéo một ô sang ngày khác để rời lịch</span></div>`);
}

/* Bảng tuần */
function weekColumn(iso) {
  const items = planFor(iso).map((entry, index) => `<div class="item-wrap">
    <button class="item ${setsDone(iso, entry) === entry.sets ? "done" : ""}" draggable="true" data-entry="${index}" data-from="${iso}">
      <h3>${exerciseById(entry.id).name}</h3><span class="muted">${entry.sets} × ${entry.reps}${entry.kg ? `, ${entry.kg} kg` : ""}</span></button>
    <button class="btn ghost icon remove" data-remove="${index}" data-from="${iso}" aria-label="Xóa ${exerciseById(entry.id).name}">${icon("x")}</button></div>`);
  return `<div class="day ${iso === TODAY ? "today" : ""}" data-date="${iso}">
    <a href="${pageUrl("ngay.html", iso)}"><span>${DAY_NAMES[weekdayOf(iso)]}</span><span class="muted">${shortDate(iso)}</span></a>
    ${items.join("") || '<p class="empty">Nghỉ. Kéo bài tập vào đây</p>'}</div>`;
}

function weekView() {
  const monday = mondayOf(cursor);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const trained = days.filter((iso) => planFor(iso).length);
  const locked = trained.length > 0 && trained.every(isRepeating);
  const lockButton = `<button class="btn" data-lock aria-pressed="${locked}">${icon("repeat")}${locked ? "Đang lặp hằng tuần" : "Lặp tuần này hằng tuần"}</button>`;
  return calendarShell(`${toolbar(`${shortDate(monday)} - ${shortDate(days[6])}`, lockButton)}<div class="week">${days.map(weekColumn).join("")}</div>`);
}

/* Trang ngày */
function liftCard(iso, entry) {
  const exercise = exerciseById(entry.id);
  const count = setsDone(iso, entry);
  const complete = count === entry.sets;
  const plateHeight = Math.min(64, 28 + entry.kg / 2);
  const plates = Array.from({ length: count }, (_, index) => `<span class="plate ${freshPlate === entry.id && index === count - 1 ? "fresh" : ""}" style="height:${plateHeight}px"></span>`);
  const sets = Array.from({ length: entry.sets }, (_, index) => `<button class="btn set" data-set="${index}" data-id="${entry.id}" aria-pressed="${index < count}">
    <span>Set ${index + 1}</span><span>${entry.reps} rep</span>${icon(index < count ? "check" : "circle")}</button>`);
  return `<article class="lift ${complete ? "done" : ""}">
    <div class="lift-head"><div><h2>${exercise.name}</h2><p class="muted">${entry.sets} set × ${entry.reps} rep${entry.kg ? `, ${entry.kg} kg` : ""}</p></div>
    ${complete ? `<span class="badge">${icon("circle-check")}Hoàn thành</span>` : `<span class="muted">${count}/${entry.sets}</span>`}</div>
    <div class="barbell" aria-hidden="true">${plates.join("")}</div><div class="sets">${sets.join("")}</div>
    <details><summary class="muted">Hình minh họa, cách tập và lưu ý</summary>${figure(exercise)}${guide(exercise)}</details></article>`;
}

function dayView() {
  const items = planFor(cursor);
  const total = items.reduce((sum, entry) => sum + entry.sets, 0);
  const count = items.reduce((sum, entry) => sum + setsDone(cursor, entry), 0);
  const body = items.length
    ? `<div><p class="progress">${count}/${total} set</p><p class="muted">${isComplete(cursor) ? "Xong buổi hôm nay" : sessionName(items)}</p></div>${items.map((entry) => liftCard(cursor, entry)).join("")}`
    : `<p class="empty">Ngày này chưa có lịch. Mở Thư viện bài tập để thêm</p>`;
  return calendarShell(`<div class="session">${toolbar(`${DAY_NAMES[weekdayOf(cursor)]}, ${shortDate(cursor)}`)}<div class="session" data-date="${cursor}">${body}</div></div>`);
}

const libraryView = () => `<main class="layout"><section><h2>Bài tập phổ biến</h2>${exerciseList(false)}</section></main>`;
const VIEWS = { month: monthView, week: weekView, day: dayView, library: libraryView };

function render() {
  app.innerHTML = header() + (SKINS[skin]?.[view] ?? VIEWS[view])();
  window.lucide?.createIcons();
}

/* Hộp thoại set, rep, tạ */
const dialog = document.getElementById("editor");
function openEditor(iso, exerciseId) {
  const items = planFor(iso);
  const current = items.find((entry) => entry.id === exerciseId) ?? item(exerciseId, 3, 10, 0);
  const field = (name, label, value, min, max) => `<label>${label}<input name="${name}" type="number" inputmode="decimal" step="${name === "kg" ? 0.5 : 1}" min="${min}" max="${max}" value="${value}" required></label>`;
  dialog.innerHTML = `<form method="dialog"><h2>${exerciseById(exerciseId).name}</h2><p class="muted">${DAY_NAMES[weekdayOf(iso)]}, ${shortDate(iso)}</p>
    <div class="fields">${field("sets", "Số set", current.sets, 1, 10)}${field("reps", "Số rep", current.reps, 1, 100)}${field("kg", "Tạ (kg)", current.kg, 0, 500)}</div>
    <label class="check"><input type="checkbox" name="repeat" ${isRepeating(iso) ? "checked" : ""}>Lặp vào ${DAY_NAMES[weekdayOf(iso)].toLowerCase()} hằng tuần</label>
    <div class="actions"><button class="btn" value="cancel" formnovalidate>Hủy</button><button class="btn primary" value="save">Lưu</button></div></form>`;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue !== "save") return;
    const form = new FormData(dialog.querySelector("form"));
    const next = item(exerciseId, Number(form.get("sets")), Number(form.get("reps")), Number(form.get("kg")));
    const exists = items.some((entry) => entry.id === exerciseId);
    savePlan(iso, exists ? items.map((entry) => (entry.id === exerciseId ? next : entry)) : [...items, next], form.has("repeat"));
    render();
  };
  dialog.showModal();
}

/* Sự kiện */
function shiftCursor(direction) {
  if (view === "month") {
    const date = fromIso(cursor);
    cursor = toIso(new Date(date.getFullYear(), date.getMonth() + direction, 1));
  } else {
    cursor = addDays(cursor, direction * (view === "week" ? 7 : 1));
  }
}
function toggleWeekRepeat(isLocked) {
  const monday = mondayOf(cursor);
  for (let index = 0; index < 7; index++) {
    const iso = addDays(monday, index);
    savePlan(iso, planFor(iso), !isLocked); // ngày trống cũng là một phần của mẫu tuần
  }
}
function tickSet(exerciseId, index) {
  const count = state.done[cursor]?.[exerciseId] ?? 0;
  const next = index < count ? index : index + 1;
  freshPlate = next > count ? exerciseId : "";
  (state.done[cursor] ??= {})[exerciseId] = next;
  save();
}

app.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  const zone = event.target.closest("[data-date]");
  const data = target?.dataset ?? {};
  if (picked && zone && !event.target.closest("a")) {
    openEditor(zone.dataset.date, picked);
    picked = null;
    return render();
  }
  if (!target) return;
  if (data.select) cursor = data.select;
  else if (data.focus) focusId = data.focus;
  else if (data.shift) shiftCursor(Number(data.shift));
  else if ("today" in data) cursor = TODAY;
  else if ("library" in data) libraryOpen = !libraryOpen;
  else if ("lock" in data) toggleWeekRepeat(target.getAttribute("aria-pressed") === "true");
  else if (data.muscle) muscleFilter = data.muscle;
  else if (data.pick) picked = picked === data.pick ? null : data.pick;
  else if (data.set) tickSet(data.id, Number(data.set));
  else if (data.remove) overrideDay(data.from, planFor(data.from).filter((_, index) => index !== Number(data.remove)));
  else if (data.entry) return openEditor(data.from, planFor(data.from)[data.entry].id);
  else if (data.date) return void (location.href = pageUrl("ngay.html", data.date));
  render();
});

app.addEventListener("dragstart", (event) => {
  const source = event.target.closest("[draggable='true']");
  if (!source) return;
  const { exercise, date, from, entry } = source.dataset;
  event.dataTransfer.setData("text/plain", JSON.stringify({ exercise, day: date, from, entry }));
});
const dropZone = (event) => event.target.closest("[data-date]");
app.addEventListener("dragover", (event) => {
  if (!dropZone(event)) return;
  event.preventDefault();
  dropZone(event).classList.add("over");
});
app.addEventListener("dragleave", (event) => dropZone(event)?.classList.remove("over"));
app.addEventListener("drop", (event) => {
  const zone = dropZone(event);
  if (!zone) return;
  event.preventDefault();
  zone.classList.remove("over");
  let dragged;
  try {
    dragged = JSON.parse(event.dataTransfer.getData("text/plain"));
  } catch {
    return; // kéo thứ khác từ ngoài vào thì bỏ qua
  }
  const to = zone.dataset.date;
  if (dragged.exercise) return openEditor(to, dragged.exercise);
  if (dragged.day) moveDay(dragged.day, to);
  if (dragged.from && dragged.from !== to) {
    const moved = planFor(dragged.from)[dragged.entry];
    overrideDay(to, [...planFor(to).filter((entry) => entry.id !== moved.id), moved]);
    overrideDay(dragged.from, planFor(dragged.from).filter((entry) => entry.id !== moved.id));
  }
  render();
});

render();
