// ---------- Safety check: are all 4 files the new version? ----------
(function checkFiles() {
  const needed = ["splash", "loginScreen", "app", "rows", "semGrid", "prevForm", "calcWrap", "cgpaCard", "gaugeArc", "themeBtn", "scrollBar", "confetti"];
  const missing = needed.filter(function (id) { return !document.getElementById(id); });
  const noData = !window.CURRICULUM || !window.ELECTIVES;
  if (missing.length === 0 && !noData) return;

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99;padding:14px 18px;background:#b42318;color:#fff;font:600 15px Arial,sans-serif;text-align:center";
  box.textContent = noData
    ? "subjects.js was not found. Upload it to the same folder as index.html, then press Ctrl + F5."
    : "Your files do not match (index.html is an old version). Upload all 4 new files together, then press Ctrl + F5.";
  document.body.appendChild(box);
  if (missing.length) throw new Error("Missing elements: " + missing.join(", "));
})();

const GRADE_POINTS = { "O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "U": 0 };
const GRADE_COLORS = { "O": "#15803d", "A+": "#16a34a", "A": "#65a30d", "B+": "#ca8a04", "B": "#ea580c", "C": "#dc2626", "U": "#7f1d1d" };
const STORAGE_KEY = "cgpahub_user";
const THEME_KEY = "cgpahub_theme";

const splash = document.getElementById("splash");
const loginScreen = document.getElementById("loginScreen");
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const nameInput = document.getElementById("userName");
const rollInput = document.getElementById("rollNo");
const nameError = document.getElementById("nameError");
const rollError = document.getElementById("rollError");
const app = document.getElementById("app");
const rowsBox = document.getElementById("rows");
const gpaValue = document.getElementById("gpaValue");
const gpaNote = document.getElementById("gpaNote");
const gaugeArc = document.getElementById("gaugeArc");
const moodEl = document.getElementById("mood");
const confettiCanvas = document.getElementById("confetti");
const themeBtn = document.getElementById("themeBtn");
const gaugeEl = document.querySelector(".gauge");
const scrollBar = document.getElementById("scrollBar");
const toast = document.getElementById("toast");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Saved user (so a returning student skips the login) ----------
function getUser() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); }
  catch (e) { return null; }
}
function saveUser(user) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)); } catch (e) {}
}
function clearUser() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
}

// ---------- Small helpers ----------
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2800);
}

function initialsOf(name) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0][0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// ---------- Page navigation (browser Back goes login -> splash) ----------
// Page 1 = splash, page 2 = login, page 3 = app
history.replaceState({ page: "splash" }, "");

function showSplash() {
  splashClicked = false;
  clearTimeout(appTimer);
  app.hidden = true;
  app.classList.remove("entered");
  loginScreen.hidden = true;
  loginScreen.classList.remove("show", "leaving");
  document.body.classList.add("locked");
  window.scrollTo(0, 0);
  splash.hidden = false;
  splash.classList.remove("slide-up");
}

let splashClicked = false;
let appTimer;

splash.addEventListener("click", function () {
  if (splashClicked) return;
  splashClicked = true;
  splash.classList.add("slide-up");

  const user = getUser();
  if (user) {
    history.pushState({ page: "app" }, "");
    showApp(user, 450);
  } else {
    history.pushState({ page: "login" }, "");
    showLogin();
  }
});

splash.addEventListener("transitionend", function (event) {
  if (event.target === splash && event.propertyName === "transform" && splash.classList.contains("slide-up")) {
    splash.hidden = true;
  }
});

window.addEventListener("popstate", function (event) {
  const page = event.state && event.state.page;
  if (page === "login") {
    // Coming back to the login page
    app.hidden = true;
    app.classList.remove("entered");
    document.body.classList.add("locked");
    splash.hidden = true;
    showLogin();
  } else if (page === "app") {
    const user = getUser();
    if (user) {
      splash.hidden = true;
      loginScreen.hidden = true;
      showApp(user, 0);
    } else {
      history.replaceState({ page: "login" }, "");
      splash.hidden = true;
      showLogin();
    }
  } else {
    showSplash();
  }
});

function showLogin() {
  loginScreen.classList.remove("leaving", "show");
  loginScreen.hidden = false;
  // Wait a frame so the entrance animation plays from the start
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { loginScreen.classList.add("show"); });
  });
  setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 1100);
}

// ---------- Login form ----------
function setError(input, errorEl, message) {
  errorEl.textContent = message;
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

function validateName(value) {
  if (!value) return "Enter your name.";
  if (!/^[A-Za-z][A-Za-z .'-]{1,39}$/.test(value)) return "Use letters only, at least 2 characters.";
  return "";
}

function validateRoll(value) {
  if (!value) return "Enter your roll number.";
  if (!/^[A-Z0-9-]{3,20}$/.test(value)) return "Use 3 to 20 letters, numbers or hyphens.";
  return "";
}

nameInput.addEventListener("input", function () { setError(nameInput, nameError, ""); });
rollInput.addEventListener("input", function () {
  rollInput.value = rollInput.value.toUpperCase();
  setError(rollInput, rollError, "");
});

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = nameInput.value.trim().replace(/\s+/g, " ");
  const roll = rollInput.value.trim().toUpperCase();
  const nameMsg = validateName(name);
  const rollMsg = validateRoll(roll);

  setError(nameInput, nameError, nameMsg);
  setError(rollInput, rollError, rollMsg);

  if (nameMsg || rollMsg) {
    loginForm.classList.remove("shake");
    void loginForm.offsetWidth; // restart the animation
    loginForm.classList.add("shake");
    (nameMsg ? nameInput : rollInput).focus();
    return;
  }

  const user = { name: name, roll: roll };
  saveUser(user);

  // Short "signing in" moment, then fade the login out and bring the app in
  loginBtn.classList.add("loading");
  loginBtn.querySelector(".btn-text").textContent = "Signing in";
  setTimeout(function () {
    loginScreen.classList.add("leaving");
    history.replaceState({ page: "app" }, "");
    showApp(user, 250);
    setTimeout(function () {
      loginScreen.hidden = true;
      loginBtn.classList.remove("loading");
      loginBtn.querySelector(".btn-text").textContent = "Continue";
    }, 550);
  }, 900);
});

// ---------- 3. App ----------
function showApp(user, delay) {
  startCalculator(user.roll);
  document.getElementById("userAvatar").textContent = initialsOf(user.name);
  document.getElementById("userNameShown").textContent = user.name;
  document.getElementById("userRollShown").textContent = user.roll;
  document.getElementById("greeting").textContent = "Hi, " + user.name.split(" ")[0] + ".";

  clearTimeout(appTimer);
  appTimer = setTimeout(function () {
    app.hidden = false;
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    // Restart the entrance animations each time
    app.classList.remove("entered");
    void app.offsetWidth;
    app.classList.add("entered");
    setupReveal();
    showToast("Welcome, " + user.name.split(" ")[0] + "!");
  }, delay);
}

document.getElementById("logoutBtn").addEventListener("click", function () {
  clearUser();
  app.hidden = true;
  app.classList.remove("entered");
  document.body.classList.add("locked");
  document.querySelectorAll(".reveal").forEach(function (el) { el.classList.remove("in"); });
  loginForm.reset();
  setError(nameInput, nameError, "");
  setError(rollInput, rollError, "");
  stopCalculator();
  history.replaceState({ page: "login" }, "");
  showLogin();
  showToast("You are logged out.");
});

// ---------- Scroll reveal ----------
let revealObserver;
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  if (revealObserver) revealObserver.disconnect();
  revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(function (el) { revealObserver.observe(el); });
}

// ---------- Button ripple ----------
document.addEventListener("click", function (event) {
  const btn = event.target.closest(".btn");
  if (!btn || reduceMotion) return;
  const rect = btn.getBoundingClientRect();
  const dot = document.createElement("span");
  dot.className = "ripple";
  dot.style.left = (event.clientX - rect.left) + "px";
  dot.style.top = (event.clientY - rect.top) + "px";
  btn.appendChild(dot);
  setTimeout(function () { dot.remove(); }, 650);
});

const ARC_LENGTH = 326.73;
let wasHigh = false;

function setGauge(gpa) {
  gaugeArc.style.strokeDashoffset = ARC_LENGTH * (1 - Math.min(gpa, 10) / 10);
}

function moodFor(gpa) {
  if (gpa >= 9) return "🤩";
  if (gpa >= 8) return "😎";
  if (gpa >= 7) return "😊";
  if (gpa >= 6) return "🙂";
  if (gpa >= 5) return "😅";
  return "😬";
}

// ---------- Confetti (when GPA reaches 9 or more) ----------
function launchConfetti() {
  if (reduceMotion) return;
  const ctx = confettiCanvas.getContext("2d");
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  const colors = ["#facc15", "#1e3a8a", "#22c55e", "#ef4444", "#38bdf8", "#f97316"];
  const pieces = [];
  for (let i = 0; i < 140; i++) {
    pieces.push({
      x: confettiCanvas.width / 2,
      y: confettiCanvas.height * 0.35,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 4,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: colors[i % colors.length]
    });
  }
  const start = performance.now();
  function frame(now) {
    const age = now - start;
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    pieces.forEach(function (p) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - age / 2600);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    });
    if (age < 2600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
  requestAnimationFrame(frame);
}

// ---------- Dark mode ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  themeBtn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
themeBtn.addEventListener("click", function () {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}

  // New browsers: the new theme spreads out like a circle from the button
  if (!document.startViewTransition || reduceMotion) {
    applyTheme(next);
    return;
  }
  const box = themeBtn.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document.documentElement.classList.add("vt");
  const transition = document.startViewTransition(function () { applyTheme(next); });
  transition.ready.then(function () {
    document.documentElement.animate(
      { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
      { duration: 650, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
    );
  });
  transition.finished.then(function () { document.documentElement.classList.remove("vt"); });
});
(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  applyTheme(saved === "dark" ? "dark" : "light");
})();

function remarkFor(gpa) {
  if (gpa >= 9) return "Outstanding work!";
  if (gpa >= 8) return "Excellent. Keep it up.";
  if (gpa >= 7) return "Very good.";
  if (gpa >= 6) return "Good. There is room to climb.";
  if (gpa >= 5) return "Passing. A few better grades will lift this.";
  return "Low for now. Check your grades again.";
}

// ---------- Curriculum and saved marks ----------
const CURR = window.CURRICULUM || {};
const ELECTIVES = window.ELECTIVES || {};
const SEM_COUNT = 8;

const pickPage = document.getElementById("pickPage");
const prevPage = document.getElementById("prevPage");
const calcWrap = document.getElementById("calcWrap");
const semGrid = document.getElementById("semGrid");
const semInfo = document.getElementById("semInfo");
const gpaLabel = document.getElementById("gpaLabel");
const prevForm = document.getElementById("prevForm");
const prevInput = document.getElementById("prevCgpa");
const prevError = document.getElementById("prevError");
const prevChip = document.getElementById("prevChip");
const cgpaCard = document.getElementById("cgpaCard");
const cgpaValue = document.getElementById("cgpaValue");
const cgpaDelta = document.getElementById("cgpaDelta");
const cgpaNote = document.getElementById("cgpaNote");

// state.data[semester] = { grades, electives, extras }; state.prev[semester] = CGPA before it
let state = { sem: null, prev: {}, data: {} };
let currentRoll = null;

function semData(n) {
  if (!state.data[n]) state.data[n] = { grades: {}, electives: {}, extras: [] };
  return state.data[n];
}

function storageKey() { return "cgpahub_marks_" + currentRoll; }

function loadMarks(roll) {
  currentRoll = roll;
  state = { sem: null, prev: {}, data: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey()));
    if (saved && saved.data) state = { sem: null, prev: saved.prev || {}, data: saved.data };
  } catch (e) {}
}

function saveMarks() {
  if (!currentRoll) return;
  try { localStorage.setItem(storageKey(), JSON.stringify(state)); } catch (e) {}
}

function semCredits(n) {
  return (CURR[n] || []).reduce(function (sum, c) { return sum + c.credits; }, 0);
}

// Credits of all semesters before semester n
function creditsBefore(n) {
  let total = 0;
  for (let i = 1; i < n; i++) total += semCredits(i);
  return total;
}

// ---------- Numbers that count up ----------
function countTo(el, target, decimals) {
  cancelAnimationFrame(el._frame);
  const from = el._shown || 0;
  if (reduceMotion) {
    el._shown = target;
    el.textContent = target.toFixed(decimals);
    return;
  }
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / 650, 1);
    el._shown = from + (target - from) * (1 - Math.pow(1 - t, 3));
    el.textContent = el._shown.toFixed(decimals);
    if (t < 1) el._frame = requestAnimationFrame(step);
  }
  el._frame = requestAnimationFrame(step);
}

function showNumber(el, value) {
  const text = value.toFixed(2);
  countTo(el, value, 2);
  if (el._last !== text) {
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
    el._last = text;
  }
}

function clearNumber(el) {
  cancelAnimationFrame(el._frame);
  el._shown = 0;
  el._last = "";
  el.textContent = "–";
}

// ---------- GPA maths (same formula as your Python code) ----------
function semStats(n) {
  const out = { points: 0, credits: 0, count: 0, total: semCredits(n) };
  const sd = state.data[n];
  if (!sd) return out;
  (CURR[n] || []).forEach(function (course) {
    const grade = sd.grades[course.id];
    if (course.credits > 0 && grade) {
      out.points += course.credits * GRADE_POINTS[grade];
      out.credits += course.credits;
      out.count++;
    }
  });
  sd.extras.forEach(function (extra) {
    if (extra.grade) {
      const credits = Number(extra.credits);
      out.points += credits * GRADE_POINTS[extra.grade];
      out.credits += credits;
      out.count++;
    }
  });
  return out;
}

// ---------- Rows ----------
function makePills(selected) {
  const box = document.createElement("div");
  box.className = "pills";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Choose grade");
  Object.keys(GRADE_POINTS).forEach(function (g) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pill" + (g === selected ? " active" : "");
    b.dataset.grade = g;
    b.style.setProperty("--pc", GRADE_COLORS[g]);
    b.setAttribute("aria-pressed", g === selected ? "true" : "false");
    b.textContent = g;
    box.appendChild(b);
  });
  return box;
}

function courseRow(course, sd, order) {
  const row = document.createElement("div");
  row.className = "row course" + (course.credits === 0 ? " nocredit" : "");
  row.dataset.id = course.id;
  row.style.setProperty("--n", order);

  const info = document.createElement("div");
  info.className = "course-info";
  const code = document.createElement("span");
  code.className = "code";
  code.textContent = course.code;
  info.appendChild(code);

  if (course.pool) {
    const select = document.createElement("select");
    select.className = "elective-select";
    select.setAttribute("aria-label", course.name);
    const first = document.createElement("option");
    first.value = "";
    first.textContent = course.name + ": choose your course";
    select.appendChild(first);
    (ELECTIVES[course.pool] || []).forEach(function (e) {
      const opt = document.createElement("option");
      opt.value = e.code;
      opt.textContent = e.name + " (" + e.code + ")";
      select.appendChild(opt);
    });
    select.value = sd.electives[course.id] || "";
    info.appendChild(select);
  } else {
    const name = document.createElement("span");
    name.className = "cname";
    name.textContent = course.name;
    info.appendChild(name);
  }

  const badge = document.createElement("span");
  badge.className = "credit-badge";
  badge.textContent = course.credits === 0 ? "Non-credit" : course.credits + (course.credits === 1 ? " credit" : " credits");
  row.appendChild(info);
  row.appendChild(badge);

  if (course.credits > 0) {
    const grade = sd.grades[course.id] || "";
    if (grade) row.style.setProperty("--gc", GRADE_COLORS[grade]);
    row.appendChild(makePills(grade));
  } else {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "Not counted in GPA.";
    row.appendChild(note);
  }
  return row;
}

function extraRow(extra, index, order) {
  const row = document.createElement("div");
  row.className = "row extra";
  row.dataset.index = index;
  row.style.setProperty("--n", order);
  row.innerHTML = `
    <input type="text" class="subject-name" placeholder="Extra subject name" aria-label="Subject name">
    <select class="credits" aria-label="Credits">
      <option>1</option><option>2</option><option>3</option><option>4</option>
    </select>
    <button type="button" class="btn-remove" aria-label="Remove subject">✕</button>
  `;
  row.querySelector(".subject-name").value = extra.name || "";
  row.querySelector(".credits").value = String(extra.credits || 3);
  if (extra.grade) row.style.setProperty("--gc", GRADE_COLORS[extra.grade]);
  row.appendChild(makePills(extra.grade || ""));
  return row;
}

function buildRows() {
  rowsBox.innerHTML = "";
  const sd = semData(state.sem);
  const list = CURR[state.sem] || [];
  list.forEach(function (course, i) { rowsBox.appendChild(courseRow(course, sd, i)); });
  sd.extras.forEach(function (extra, i) { rowsBox.appendChild(extraRow(extra, i, list.length + i)); });
}

// ---------- The three steps ----------
const views = { pick: pickPage, prev: prevPage, calc: calcWrap };

function showView(name, scroll) {
  Object.keys(views).forEach(function (key) {
    const el = views[key];
    if (key === name) {
      el.hidden = false;
      el.classList.remove("in");
      void el.offsetWidth;
      el.classList.add("in");
    } else {
      el.hidden = true;
    }
  });
  if (scroll) {
    document.getElementById("steps").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }
}

function buildPick() {
  semGrid.innerHTML = "";
  for (let n = 1; n <= SEM_COUNT; n++) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "sem-card" + (semStats(n).count > 0 ? " saved" : "");
    card.dataset.sem = n;
    card.style.setProperty("--n", n - 1);
    const subjects = (CURR[n] || []).length;
    card.innerHTML = '<span class="sem-num">' + n + '</span><span class="sem-name">Semester ' + n +
      '</span><span class="sem-meta">' + semCredits(n) + " credits, " + subjects + (subjects === 1 ? " subject" : " subjects") + "</span>";
    semGrid.appendChild(card);
  }
}

function openPick(scroll) {
  state.sem = null;
  buildPick();
  showView("pick", scroll);
}

function openPrev() {
  const n = state.sem;
  document.getElementById("prevTitle").textContent = "What is your CGPA up to Semester " + (n - 1) + "?";
  document.getElementById("prevHelp").textContent =
    (n === 2 ? "Semester 1" : "Semesters 1 to " + (n - 1)) + " have " + creditsBefore(n) +
    " credits in total. We combine your CGPA with this semester's GPA to find your new CGPA.";
  const saved = state.prev[n];
  prevInput.value = typeof saved === "number" ? String(saved) : "";
  prevError.textContent = "";
  prevInput.removeAttribute("aria-invalid");
  showView("prev", true);
  setTimeout(function () { prevInput.focus({ preventScroll: true }); }, 500);
}

function openCalc() {
  document.getElementById("calcTitle").textContent = "Semester " + state.sem;
  buildRows();
  refresh(false);
  showView("calc", true);
}

function chooseSemester(n) {
  state.sem = n;
  saveMarks();
  if (n === 1) openCalc();
  else openPrev();
}

function startCalculator(roll) {
  loadMarks(roll);
  openPick(false);
}

function stopCalculator() {
  saveMarks();
  currentRoll = null;
  state = { sem: null, prev: {}, data: {} };
  rowsBox.innerHTML = "";
  semGrid.innerHTML = "";
  Object.keys(views).forEach(function (key) { views[key].hidden = key !== "pick"; });
}

// ---------- Show the numbers ----------
function setFill(id, value) {
  document.getElementById(id).style.width = value === null ? "0%" : Math.min(value, 10) * 10 + "%";
}

function refresh(celebrate) {
  const n = state.sem;
  const s = semStats(n);
  gpaLabel.textContent = "Semester " + n + " GPA";
  const gpa = s.credits > 0 ? s.points / s.credits : null;

  if (gpa === null) {
    clearNumber(gpaValue);
    setGauge(0);
    moodEl.textContent = "🎯";
    wasHigh = false;
    gaugeEl.classList.add("idle");
    gaugeEl.classList.remove("high");
    gpaNote.textContent = "Pick a grade for at least one subject.";
  } else {
    showNumber(gpaValue, gpa);
    setGauge(gpa);
    const mood = moodFor(gpa);
    if (moodEl.textContent !== mood) {
      moodEl.textContent = mood;
      moodEl.classList.remove("bounce");
      void moodEl.offsetWidth;
      moodEl.classList.add("bounce");
    }
    if (celebrate && gpa >= 9 && !wasHigh) launchConfetti();
    wasHigh = gpa >= 9;
    gaugeEl.classList.remove("idle");
    gaugeEl.classList.toggle("high", gpa >= 9);
    gpaNote.textContent = remarkFor(gpa);
  }
  setStat(document.getElementById("countValue"), s.count);
  setStat(document.getElementById("creditValue"), s.credits);
  semInfo.textContent = "This semester has " + s.total + " credits. Graded so far: " + s.credits + " credits.";

  // Previous CGPA chip
  const prev = state.prev[n];
  const hasPrev = n > 1 && typeof prev === "number";
  if (n === 1) {
    prevChip.hidden = true;
  } else {
    prevChip.hidden = false;
    prevChip.innerHTML = hasPrev ? "Previous CGPA <b>" + prev.toFixed(2) + "</b> · Edit" : "+ Add previous CGPA";
  }

  // New CGPA = (previous CGPA x earlier credits + this semester's points) / (all credits)
  cgpaCard.hidden = !hasPrev;
  if (!hasPrev) return;

  const before = creditsBefore(n);
  document.getElementById("cgpaLabel").textContent = "CGPA till Semester " + n;
  document.getElementById("prevCreditsNum").textContent = before;
  document.getElementById("thisCreditsNum").textContent = s.credits;
  document.getElementById("prevNum").textContent = prev.toFixed(2);
  setFill("prevFill", prev);

  if (gpa === null) {
    clearNumber(cgpaValue);
    cgpaDelta.hidden = true;
    cgpaNote.textContent = "Pick grades to see your new CGPA.";
    document.getElementById("gpaNum").textContent = "–";
    document.getElementById("newNum").textContent = "–";
    setFill("gpaFill", null);
    setFill("newFill", null);
    return;
  }

  const newCgpa = (prev * before + s.points) / (before + s.credits);
  const change = newCgpa - prev;
  showNumber(cgpaValue, newCgpa);
  cgpaDelta.hidden = false;
  cgpaDelta.className = "delta" + (Math.abs(change) < 0.005 ? " same" : change < 0 ? " down" : "");
  cgpaDelta.textContent = Math.abs(change) < 0.005 ? "No change" : (change > 0 ? "▲ +" : "▼ ") + change.toFixed(2) + " from before";
  cgpaNote.textContent = "Calculated from " + (before + s.credits) + " credits.";
  document.getElementById("gpaNum").textContent = gpa.toFixed(2);
  document.getElementById("newNum").textContent = newCgpa.toFixed(2);
  setFill("gpaFill", gpa);
  setFill("newFill", newCgpa);
}

// ---------- Events ----------
semGrid.addEventListener("click", function (event) {
  const card = event.target.closest(".sem-card");
  if (card) chooseSemester(Number(card.dataset.sem));
});

document.getElementById("prevBack").addEventListener("click", function () { openPick(true); });
document.getElementById("calcBack").addEventListener("click", function () { openPick(true); });
prevChip.addEventListener("click", openPrev);

prevInput.addEventListener("input", function () {
  prevError.textContent = "";
  prevInput.removeAttribute("aria-invalid");
});

prevForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const text = prevInput.value.trim().replace(",", ".");
  let message = "";
  if (text === "") message = "Enter your CGPA, for example 8.45.";
  else if (!/^\d{1,2}(\.\d{1,2})?$/.test(text) || Number(text) > 10) message = "CGPA must be a number from 0 to 10.";

  if (message) {
    prevError.textContent = message;
    prevInput.setAttribute("aria-invalid", "true");
    prevForm.classList.remove("shake");
    void prevForm.offsetWidth;
    prevForm.classList.add("shake");
    return;
  }
  state.prev[state.sem] = Math.round(Number(text) * 100) / 100;
  saveMarks();
  openCalc();
});

document.getElementById("prevSkip").addEventListener("click", function () {
  state.prev[state.sem] = null;
  saveMarks();
  openCalc();
});

document.getElementById("addRow").addEventListener("click", function () {
  const sd = semData(state.sem);
  const extra = { name: "", credits: 3, grade: "" };
  sd.extras.push(extra);
  const row = extraRow(extra, sd.extras.length - 1, 0);
  rowsBox.appendChild(row);
  row.querySelector(".subject-name").focus();
  saveMarks();
  refresh(false);
});

document.getElementById("resetAll").addEventListener("click", function () {
  delete state.data[state.sem];
  saveMarks();
  buildRows();
  refresh(false);
  showToast("Semester " + state.sem + " cleared.");
});

rowsBox.addEventListener("input", function (event) {
  const row = event.target.closest(".row.extra");
  if (row && event.target.classList.contains("subject-name")) {
    semData(state.sem).extras[Number(row.dataset.index)].name = event.target.value;
    saveMarks();
  }
});

rowsBox.addEventListener("change", function (event) {
  const sd = semData(state.sem);
  if (event.target.classList.contains("elective-select")) {
    sd.electives[event.target.closest(".row").dataset.id] = event.target.value;
    saveMarks();
  } else if (event.target.classList.contains("credits")) {
    const row = event.target.closest(".row.extra");
    sd.extras[Number(row.dataset.index)].credits = Number(event.target.value);
    saveMarks();
    refresh(false);
  }
});

rowsBox.addEventListener("click", function (event) {
  const sd = semData(state.sem);

  // Choosing a grade
  const pill = event.target.closest(".pill");
  if (pill) {
    const row = pill.closest(".row");
    const wasActive = pill.classList.contains("active");
    const grade = wasActive ? "" : pill.dataset.grade;

    row.querySelectorAll(".pill").forEach(function (p) {
      p.classList.remove("active");
      p.setAttribute("aria-pressed", "false");
    });
    if (grade) {
      pill.classList.add("active");
      pill.setAttribute("aria-pressed", "true");
      row.style.setProperty("--gc", GRADE_COLORS[grade]);
      const box = pill.getBoundingClientRect();
      sparkle(box.left + box.width / 2, box.top + box.height / 2, GRADE_COLORS[grade]);
    } else {
      row.style.removeProperty("--gc");
    }

    if (row.classList.contains("course")) {
      if (grade) sd.grades[row.dataset.id] = grade;
      else delete sd.grades[row.dataset.id];
    } else {
      sd.extras[Number(row.dataset.index)].grade = grade;
    }
    saveMarks();
    refresh(true);
    return;
  }

  // Removing an extra subject
  const removeBtn = event.target.closest(".btn-remove");
  if (!removeBtn) return;
  const row = removeBtn.closest(".row.extra");
  row.classList.add("removing");
  setTimeout(function () {
    sd.extras.splice(Number(row.dataset.index), 1);
    row.remove();
    rowsBox.querySelectorAll(".row.extra").forEach(function (r, i) { r.dataset.index = i; });
    saveMarks();
    refresh(false);
  }, reduceMotion ? 0 : 250);
});

// ---------- Extra animation helpers ----------
// Little burst of dots when a grade is chosen
function sparkle(x, y, color) {
  if (reduceMotion) return;
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement("span");
    dot.className = "spark";
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    dot.style.background = color;
    document.body.appendChild(dot);
    const angle = (Math.PI * 2 * i) / 8;
    const dist = 28 + Math.random() * 16;
    const move = "translate(calc(-50% + " + Math.cos(angle) * dist + "px), calc(-50% + " + Math.sin(angle) * dist + "px)) scale(0)";
    const anim = dot.animate(
      [{ transform: "translate(-50%, -50%) scale(1)", opacity: 1 }, { transform: move, opacity: 0 }],
      { duration: 550, easing: "ease-out" }
    );
    anim.onfinish = function () { dot.remove(); };
  }
}

// Numbers pop when they change
function setStat(el, value) {
  if (el.textContent === String(value)) return;
  el.textContent = value;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

// Glow that follows the mouse inside the panels
document.addEventListener("pointermove", function (event) {
  const panel = event.target.closest && event.target.closest(".subjects-panel, .result-panel");
  if (!panel) return;
  const box = panel.getBoundingClientRect();
  panel.style.setProperty("--mx", (event.clientX - box.left) + "px");
  panel.style.setProperty("--my", (event.clientY - box.top) + "px");
});

// Progress line at the top while scrolling
window.addEventListener("scroll", function () {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollBar.style.transform = "scaleX(" + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ")";
}, { passive: true });

// Split the headline into words so they can fly in one by one
(function splitHeadline() {
  const title = document.getElementById("heroTitle");
  const text = title.textContent.trim();
  title.setAttribute("aria-label", text);
  title.textContent = "";
  text.split(" ").forEach(function (word, i, all) {
    const span = document.createElement("span");
    span.className = "w";
    span.style.setProperty("--i", i);
    span.setAttribute("aria-hidden", "true");
    span.textContent = word;
    title.appendChild(span);
    if (i < all.length - 1) title.appendChild(document.createTextNode(" "));
  });
})();

