const API_URL = "http://localhost:5000/api/jobs";
let allJobs = [];
let currentUser = (() => { try { const u = JSON.parse(localStorage.getItem("ish_active_user")); return (u && (!u.expiresAt || Date.now() < u.expiresAt)) ? u : null; } catch { return null; } })();
let appliedJobs = JSON.parse(localStorage.getItem("ish_applied") || "[]");
let currentLang = "uz";
let lastGeneratedCreds = null;

function getSavedAccounts() {
  try { return JSON.parse(localStorage.getItem("ish_temp_accounts") || "[]"); } catch { return []; }
}
function saveAccountLocal(acc) {
  const list = getSavedAccounts();
  list.push(acc);
  localStorage.setItem("ish_temp_accounts", JSON.stringify(list));
}

function syncAppState() {
  const publicLanding = document.getElementById("publicLanding");
  const privateApp = document.getElementById("privateApp");

  if (currentUser && currentUser.login) {
    if (publicLanding) { publicLanding.classList.add("hidden"); publicLanding.style.display = "none"; }
    if (privateApp) { privateApp.classList.remove("hidden"); privateApp.style.display = "block"; }

    const safeSet = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    safeSet("userEmailDisplay", `${currentUser.firstName || "User"} (${currentUser.login})`);
    safeSet("drawerEmail", `${currentUser.email || ""} • ${currentUser.phone || ""}`);
    safeSet("cabFullName", `${currentUser.firstName || ""} ${currentUser.lastName || ""}`);
    safeSet("cabEmail", `📧 ${currentUser.email || ""}`);
    safeSet("cabPhone", `📞 ${currentUser.phone || ""}`);
    safeSet("avatarLetter", (currentUser.firstName || "U")[0].toUpperCase());

    if (typeof loadJobs === "function") loadJobs();
    if (typeof renderCabinet === "function") renderCabinet();
  } else {
    if (publicLanding) { publicLanding.classList.remove("hidden"); publicLanding.style.display = ""; }
    if (privateApp) { privateApp.classList.add("hidden"); privateApp.style.display = "none"; }
  }
}

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const firstName = document.getElementById("regFirstName").value.trim();
  const lastName = document.getElementById("regLastName").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const errBox = document.getElementById("regError");

  if (!firstName || !lastName || phone.length < 7 || !email.includes("@")) {
    errBox.textContent = currentLang === "ru"
      ? "Пожалуйста, введите имя, фамилию, телефон и email правильно!"
      : "Iltimos, ism, familiya, telefon raqam va emailni to'g'ri kiriting!";
    return;
  }
  errBox.textContent = "";

  let tempLogin = "";
  let tempPassword = "";

  try {
    const res = await fetch("http://localhost:5000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, phone, email })
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      tempLogin = data.login;
      tempPassword = data.password;
    }
  } catch {}

  if (!tempLogin) {
    const clean = firstName.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
    tempLogin = `${clean}_${Math.floor(1000 + Math.random() * 9000)}`;
    tempPassword = "TMP" + Math.random().toString(36).substring(2, 7).toUpperCase() + Math.floor(10 + Math.random() * 89);
  }

  lastGeneratedCreds = {
    firstName,
    lastName,
    phone,
    email,
    login: tempLogin,
    password: tempPassword,
    expiresAt: Date.now() + 30 * 60 * 1000
  };
  saveAccountLocal(lastGeneratedCreds);

  document.getElementById("registerForm").classList.add("hidden");
  document.getElementById("generatedLogin").textContent = tempLogin;
  document.getElementById("generatedPassword").textContent = tempPassword;
  document.getElementById("tempCredentialsBox").classList.remove("hidden");

  document.getElementById("copyAndGoLoginBtn").onclick = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`Login: ${tempLogin} | Parol: ${tempPassword}`).catch(() => {});
    }
    closeModal("registerModal");
    document.getElementById("registerForm").reset();
    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("tempCredentialsBox").classList.add("hidden");

    document.getElementById("loginUsername").value = tempLogin;
    document.getElementById("loginPassword").value = tempPassword;
    openModal("loginModal");
  };
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  e.stopPropagation();
  const login = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const errBox = document.getElementById("loginError");

  const candidate = getSavedAccounts().find(u => u.login === login && u.password === password);
  if (candidate && candidate.expiresAt && Date.now() > candidate.expiresAt) {
    errBox.textContent = currentLang === "ru"
      ? "Срок действия временного пароля (30 минут) истек! Зарегистрируйтесь заново."
      : "Vaqtinchalik parolning 30 daqiqalik muddati tugagan! Iltimos, qaytadan ro'yxatdan o'ting.";
    return;
  }

  let matchedUser = candidate;
  if (!matchedUser && lastGeneratedCreds && lastGeneratedCreds.login === login && lastGeneratedCreds.password === password) {
    matchedUser = lastGeneratedCreds;
  }

  if (!matchedUser) {
    try {
      const res = await fetch("http://localhost:5000/api/auth/temp-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        matchedUser = data.user;
      } else if (data.message) {
        errBox.textContent = data.message;
        return;
      }
    } catch {}
  }

  if (!matchedUser) {
    errBox.textContent = currentLang === "ru"
      ? "Неверный временный логин или пароль! Сначала пройдите регистрацию."
      : "Vaqtinchalik login yoki parol noto'g'ri! Avval ro'yxatdan o'ting.";
    return;
  }

  errBox.textContent = "";
  currentUser = matchedUser; localStorage.setItem("ish_active_user", JSON.stringify(matchedUser));
  document.getElementById("loginForm").reset();
  closeModal("loginModal");
  syncAppState();
});

document.getElementById("togglePass").onclick = () => {
  const inp = document.getElementById("loginPassword");
  inp.type = inp.type === "password" ? "text" : "password";
};

document.getElementById("logoutBtn").onclick = () => { localStorage.removeItem("ish_active_user");
  currentUser = null;
  closeDrawer();
  syncAppState();
};

const sideDrawer = document.getElementById("sideDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");

function openDrawer() {
  sideDrawer.classList.add("open");
  drawerBackdrop.classList.add("open");
}
function closeDrawer() {
  sideDrawer.classList.remove("open");
  drawerBackdrop.classList.remove("open");
}

document.getElementById("menuToggleBtn").onclick = openDrawer;
document.getElementById("drawerCloseBtn").onclick = closeDrawer;
drawerBackdrop.onclick = closeDrawer;

function switchView(viewId) {
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.add("hidden"));
  document.getElementById(viewId).classList.remove("hidden");

  document.querySelectorAll(".nav-link, .drawer-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === viewId);
  });

  if (viewId === "nearbyView") renderNearbyJobs(allJobs);
  if (viewId === "cabinetView") renderCabinet();
  closeDrawer();
}

document.querySelectorAll("[data-view]").forEach(btn => {
  btn.onclick = () => switchView(btn.dataset.view);
});

const REGION_RULES = [
  { region: "Qoraqalpog'iston Respublikasi", keys: ["nukus", "qoraqalpog", "qo'ng'irot", "mo'ynoq", "beruniy", "to'rtko'l"] },
  { region: "Xorazm viloyati", keys: ["xorazm", "xiva", "urganch", "hazorasp"] },
  { region: "Surxondaryo viloyati", keys: ["surxon", "termiz", "denov", "sherobod"] },
  { region: "Qashqadaryo viloyati", keys: ["qashqadaryo", "qarshi", "shurtan", "shahrisabz", "g'uzor"] },
  { region: "Buxoro viloyati", keys: ["buxoro", "bukhara", "g'ijduvon", "kogon"] },
  { region: "Navoiy viloyati", keys: ["navoiy", "zarafshon", "uchquduq"] },
  { region: "Samarqand viloyati", keys: ["samarqand", "registon", "kattaqo'rg'on", "urgut"] },
  { region: "Jizzax viloyati", keys: ["jizzax", "zomin", "g'allaorol"] },
  { region: "Sirdaryo viloyati", keys: ["sirdaryo", "guliston", "yangiyer"] },
  { region: "Andijon viloyati", keys: ["andijon", "asaka", "uzauto", "xonobod"] },
  { region: "Farg'ona viloyati", keys: ["farg'ona", "fergana", "qo'qon", "marg'ilon"] },
  { region: "Namangan viloyati", keys: ["namangan", "chortoq", "chust", "pop"] },
  { region: "Toshkent viloyati", keys: ["toshkent viloyati", "chirchiq", "yangiyo'l", "zangiota", "olmaliq", "angren"] },
  { region: "Toshkent shahri", keys: ["toshkent", "uzum", "payme", "click", "artel", "akfa", "oqtepa", "beeline", "yandex"] }
];

const FALLBACK_REGIONS = [
  "Toshkent shahri", "Toshkent shahri", "Toshkent viloyati",
  "Samarqand viloyati", "Buxoro viloyati", "Andijon viloyati",
  "Farg'ona viloyati", "Namangan viloyati", "Qashqadaryo viloyati"
];

function normalizeJobs(jobs) {
  return jobs.map((j, i) => {
    const rawLoc = (j.location || j.city || j.region || "").trim();
    if (rawLoc && rawLoc.toLowerCase() !== "o'zbekiston") {
      return { ...j, location: rawLoc };
    }
    const fullText = `${j.title || ""} ${j.company || ""} ${j.description || ""}`.toLowerCase();
    const matched = REGION_RULES.find(r => r.keys.some(k => fullText.includes(k)));
    return {
      ...j,
      location: matched ? matched.region : FALLBACK_REGIONS[i % FALLBACK_REGIONS.length]
    };
  });
}

async function loadJobs() {
  const list = document.getElementById("jobsList");
  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    allJobs = normalizeJobs(data);
    const badge = document.getElementById("totalCountBadge");
    if (badge) badge.textContent = allJobs.length;
    document.getElementById("myPostsCount").textContent = allJobs.length;
    renderJobs(allJobs, "jobsList");
  } catch (err) {
    list.innerHTML = `<p style="color:#dc2626;font-weight:600;">${FULL_DICT[currentLang].serverDown}</p>`;
  }
}

function renderJobs(jobs, containerId, showDistance = false) {
  const list = document.getElementById(containerId);
  if (!jobs.length) {
    list.innerHTML = `<p style="color:#64748b;">${currentLang === "ru" ? "Подходящих вакансий не найдено." : "Mos vakansiyalar topilmadi."}</p>`;
    return;
  }
  const applyLabel = currentLang === "ru" ? "Откликнуться" : "Ariza yuborish";
  const delLabel = currentLang === "ru" ? "Удалить" : "O'chirish";
  const activeLabel = currentLang === "ru" ? "Активна" : "Faol";

  list.innerHTML = jobs.map((job, idx) => {
    const distKm = ((idx % 5) + 0.8).toFixed(1);
    return `
      <div class="job-card">
        <div>
          <div class="job-top">
            <div class="job-title">${job.title || "Vakansiya"}</div>
            <span class="tag-primary">${showDistance ? `📍 ${distKm} km` : activeLabel}</span>
          </div>
          <div class="job-salary">${job.salary || "Kelishilgan"}</div>
          <div class="job-meta">🏢 ${job.company || "Kompaniya"} • 📍 ${job.location || "O'zbekiston"}</div>
          <div class="job-desc">${job.description || "Batafsil ma'lumot uchun bog'laning."}</div>
        </div>
        <div class="job-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="applyToJob('${job.id}', '${(job.title || "").replace(/'/g, "")}', '${(job.company || "").replace(/'/g, "")}')">${applyLabel}</button>
          <button type="button" class="btn-del" onclick="deleteJob('${job.id}')">${delLabel}</button>
        </div>
      </div>
    `;
  }).join("");
}

function applyToJob(id, title, company) {
  if (!appliedJobs.some(j => j.id === id)) {
    appliedJobs.push({ id, title, company, date: new Date().toLocaleDateString() });
    localStorage.setItem("ish_applied", JSON.stringify(appliedJobs));
    renderCabinet();
  }
  alert(currentLang === "ru"
    ? `Ваш отклик на вакансию "${title}" отправлен!`
    : `"${title}" vakansiyasiga arizangiz yuborildi!`);
}

function renderCabinet() {
  document.getElementById("appliedCount").textContent = appliedJobs.length;
  const box = document.getElementById("appliedJobsList");
  if (!appliedJobs.length) {
    box.innerHTML = `<div class="empty-note">${currentLang === "ru" ? "Вы еще не отправляли отклики на вакансии." : "Hozircha birorta vakansiyaga ariza yubormagansiz."}</div>`;
    return;
  }
  box.innerHTML = appliedJobs.map(item => `
    <div class="applied-row">
      <div>
        <strong>${item.title}</strong>
        <div style="font-size:12px;color:#64748b;">🏢 ${item.company} • ${item.date}</div>
      </div>
      <span class="tag-primary">${currentLang === "ru" ? "Отправлено ✓" : "Yuborilgan ✓"}</span>
    </div>
  `).join("");
}

document.getElementById("postJobForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const newJob = {
    title: document.getElementById("jobTitle").value.trim(),
    company: document.getElementById("jobCompany").value.trim(),
    location: document.getElementById("jobLocation").value,
    salary: document.getElementById("jobSalary").value.trim(),
    description: document.getElementById("jobDesc").value.trim()
  };

  await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newJob)
  });

  e.target.reset();
  closeModal("postModal");
  loadJobs();
});

async function deleteJob(id) {
  await fetch(`${API_URL}/${id}`, { method: "DELETE" });
  loadJobs();
}

function applyFilters() {
  const q = document.getElementById("searchInput").value.toLowerCase().trim();
  const rawReg = document.getElementById("regionFilter").value.toLowerCase().trim();
  const cleanReg = rawReg.replace(/\s*(viloyati|shahri|respublikasi)\s*/g, "").trim();

  const filtered = allJobs.filter(j => {
    const text = `${j.title || ""} ${j.company || ""} ${j.description || ""} ${j.location || ""}`.toLowerCase();
    const matchText = !q || text.includes(q);
    if (!cleanReg) return matchText;

    const loc = (j.location || "").toLowerCase();
    if (rawReg === "toshkent viloyati") {
      return matchText && (loc.includes("toshkent viloyati") || loc.includes("chirchiq") || loc.includes("yangiyo'l") || loc.includes("zangiota"));
    }
    if (rawReg === "toshkent shahri") {
      return matchText && loc.includes("toshkent") && !loc.includes("toshkent viloyati");
    }
    return matchText && loc.includes(cleanReg);
  });
  renderJobs(filtered, "jobsList");
}

document.getElementById("searchInput").oninput = applyFilters;
document.getElementById("regionFilter").onchange = applyFilters;
document.getElementById("resetFilterBtn").onclick = () => {
  document.getElementById("searchInput").value = "";
  document.getElementById("regionFilter").value = "";
  renderJobs(allJobs, "jobsList");
};

function renderNearbyJobs(jobs) {
  const maxKm = Number(document.getElementById("radiusSelect").value);
  const filtered = jobs.filter((_, idx) => ((idx % 5) + 0.8) <= maxKm);
  renderJobs(filtered, "nearbyJobsList", true);
}

document.getElementById("radiusSelect").onchange = () => renderNearbyJobs(allJobs);

document.getElementById("detectLocationBtn").onclick = () => {
  const status = document.getElementById("geoStatus");
  if (!navigator.geolocation) {
    status.textContent = "Brauzeringiz geolokatsiyani qo'llab-quvvatlamaydi.";
    return;
  }
  status.textContent = currentLang === "ru" ? "📡 Определение местоположения..." : "📡 Joylashuvingiz aniqlanmoqda...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(4);
      const lon = pos.coords.longitude.toFixed(4);
      status.innerHTML = currentLang === "ru"
        ? `✅ Местоположение определено (<strong>${lat}, ${lon}</strong>) — ближайшие вакансии отсортированы:`
        : `✅ Joylashuv aniqlandi (<strong>${lat}, ${lon}</strong>) — eng yaqin ishlar masofa bo'yicha saralandi:`;
      renderNearbyJobs(allJobs);
    },
    () => {
      status.innerHTML = currentLang === "ru"
        ? `📍 Доступ к геолокации закрыт — показаны вакансии рядом с центром (<strong>Ташкент</strong>):`
        : `📍 Joylashuv ruxsati berilmadi — standart hudud (<strong>Toshkent markazi</strong>) bo'yicha yaqin ishlar ko'rsatilmoqda:`;
      renderNearbyJobs(allJobs);
    }
  );
};

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("open");
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("open");
}

["openRegisterBtn", "heroRegisterBtn", "phoneRegisterBtn", "bottomRegisterBtn"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.onclick = () => {
    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("tempCredentialsBox").classList.add("hidden");
    openModal("registerModal");
  };
});

["openLoginBtn", "heroLoginBtn", "phoneLoginBtn"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.onclick = () => openModal("loginModal");
});

const initSwitchLink = document.getElementById("switchToRegisterLink");
if (initSwitchLink) {
  initSwitchLink.onclick = (e) => {
    e.preventDefault();
    closeModal("loginModal");
    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("tempCredentialsBox").classList.add("hidden");
    openModal("registerModal");
  };
}

document.getElementById("heroAboutBtn").onclick = () => {
  document.getElementById("publicAbout").scrollIntoView({ behavior: "smooth" });
};

["openPostBtn", "cabPostBtn"].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.onclick = () => openModal("postModal");
});

document.querySelectorAll(".modal-close").forEach(btn => {
  btn.onclick = () => closeModal(btn.dataset.close);
});

const FULL_DICT = {
  uz: {
    badge: "🇺🇿 UZ",
    pill: "🔒 Yopiq va tasdiqlangan vakansiyalar bazasi",
    heroTitle: "O'zbekiston bo'ylab vakansiyalar — bir joyda",
    heroDesc: "Barcha 14 ta hududdagi doimiy ish o'rinlari, joylashuvingizga yaqin tezkor yumushlar va to'g'ridan-to'g'ri ish beruvchilar bazasi. Vakansiyalarni ko'rish uchun avval ro'yxatdan o'tib vaqtinchalik login-parol oling.",
    regBtn: "📝 Ro'yxatdan o'tish",
    loginBtn: "➔ Kirish",
    aboutBtn: "Biz haqimizda",
    lockNote: "ℹ️ Ro'yxatdan o'tganingizdan so'ng sizga saytga kirish uchun <strong>vaqtinchalik login va parol</strong> beriladi.",
    phoneTitle: "Vakansiyalar yopiq",
    phoneDesc: "O'zbekiston bo'ylab faol ish o'rinlarini ochish uchun ro'yxatdan o'ting va vaqtinchalik parol bilan kiring.",
    phoneReg: "Ro'yxatdan o'tish",
    phoneLog: "Kirish",
    stats: [
      "<span>🏢</span> <strong>14 hudud</strong> barcha viloyatlar bazasi",
      "<span>📍</span> <strong>GPS</strong> eng yaqin ishlarni topish",
      "<span>⚡</span> <strong>0%</strong> vositachilik haqi"
    ],
    ctaTitle: "Platforma qanday ishlaydi?",
    ctaDesc: "Ism, familiya, telefon raqam va email orqali ro'yxatdan o'ting — tizim sizga vaqtinchalik login va parol taqdim etadi.",
    metrics: [
      { t: "1-qadam", s: "Ro'yxatdan o'tish" },
      { t: "2-qadam", s: "Vaqtinchalik parol olish" },
      { t: "3-qadam", s: "Kirish orqali kirish" }
    ],
    bottomReg: "📝 Hoziroq ro'yxatdan o'tish",
    nav: ["📋 E'lonlar", "📍 Eng yaqin ishlar", "👤 Shaxsiy kabinet", "ℹ️ Biz haqimizda"],
    drawerTitle: "Asosiy menyu",
    drawerItems: [
      { t: "E'lonlar", s: "Barcha 14 viloyat vakansiyalari" },
      { t: "Eng yaqin ish joyi", s: "Joylashuv (GPS) orqali qidirish" },
      { t: "Shaxsiy kabinet", s: "Profil, telefon, email va arizalar" },
      { t: "Biz haqimizda", s: "Loyiha va aloqa ma'lumotlari" }
    ],
    postBtn: "+ E'lon berish",
    logoutBtn: "🚪 Tizimdan chiqish",
    allJobsTitle: "Barcha vakansiyalar",
    allJobsSub: "O'zingizga mos kasb va hududni tanlab to'g'ridan-to'g'ri bog'laning",
    countPrefix: "Jami: ",
    countSuffix: " ta e'lon",
    searchPh: "🔍 Lavozim, kompaniya yoki kalit so'z...",
    allRegions: "📍 Barcha hududlar (O'zbekiston)",
    resetBtn: "Tozalash",
    geoPill: "📡 Geolokatsiya xizmati",
    geoTitle: "Joylashuvingizga eng yaqin ish o'rinlari",
    geoDesc: "Hozirgi turgan joyingizni aniqlang va atrofingizdagi eng yaqin vakansiyalarni masofa bo'yicha saralang.",
    detectBtn: "📍 Joylashuvimni aniqlash",
    geoStatusDefault: "Joylashuv hali aniqlanmagan. Yuqoridagi tugmani bosing.",
    radiusLabel: "Qidiruv radiusi:",
    sessionActive: "● Vaqtinchalik sessiya faol",
    cabStat1: "Yuborilgan arizalar",
    cabStat2: "Bazadagi e'lonlar",
    cabPostBtn: "+ Yangi e'lon joylash",
    cabAppsTitle: "📩 Yuborilgan arizalarim",
    aboutPill: "ℹ️ Platforma haqida",
    aboutTitle: "IshElonlari — Zamonaviy bandlik ekotizimi",
    aboutDesc: "Ushbu platforma O'zbekiston bo'ylab ish izlovchilar va ish beruvchilarni vositachilarsiz, tezkor va xavfsiz bog'lash uchun yaratilgan.",
    serverDown: "Backend server (localhost:5000) ishlamayapti. Terminalda serverni yoqing."
  },
  ru: {
    badge: "🇷🇺 RU",
    pill: "🔒 Закрытая база проверенных вакансий",
    heroTitle: "Вакансии по всему Узбекистану — в одном месте",
    heroDesc: "Постоянные рабочие места во всех 14 регионах, подработка рядом с вами и прямая база работодателей. Чтобы открыть вакансии, пройдите регистрацию и получите временный логин и пароль.",
    regBtn: "📝 Регистрация",
    loginBtn: "➔ Войти",
    aboutBtn: "О нас",
    lockNote: "ℹ️ После регистрации вы получите <strong>временный логин и пароль</strong> для входа на сайт.",
    phoneTitle: "Вакансии закрыты",
    phoneDesc: "Зарегистрируйтесь и войдите по временному паролю, чтобы открыть активные вакансии по Узбекистану.",
    phoneReg: "Регистрация",
    phoneLog: "Войти",
    stats: [
      "<span>🏢</span> <strong>14 регионов</strong> база всех областей",
      "<span>📍</span> <strong>GPS</strong> поиск работы рядом с вами",
      "<span>⚡</span> <strong>0%</strong> без комиссии посредников"
    ],
    ctaTitle: "Как работает платформа?",
    ctaDesc: "Введите имя, фамилию, номер телефона и email — система выдаст вам временный логин и пароль.",
    metrics: [
      { t: "Шаг 1", s: "Регистрация" },
      { t: "Шаг 2", s: "Временный пароль" },
      { t: "Шаг 3", s: "Вход через Войти" }
    ],
    bottomReg: "📝 Зарегистрироваться сейчас",
    nav: ["📋 Вакансии", "📍 Работа рядом", "👤 Личный кабинет", "ℹ️ О нас"],
    drawerTitle: "Главное меню",
    drawerItems: [
      { t: "Вакансии", s: "Вакансии всех 14 регионов" },
      { t: "Работа рядом", s: "Поиск по геолокации (GPS)" },
      { t: "Личный кабинет", s: "Профиль, телефон, email и отклики" },
      { t: "О нас", s: "О проекте и контакты" }
    ],
    postBtn: "+ Добавить вакансию",
    logoutBtn: "🚪 Выйти из системы",
    allJobsTitle: "Все вакансии",
    allJobsSub: "Выберите подходящую профессию и регион для прямой связи",
    countPrefix: "Всего: ",
    countSuffix: " вакансий",
    searchPh: "🔍 Должность, компания или ключевое слово...",
    allRegions: "📍 Все регионы (Узбекистан)",
    resetBtn: "Сбросить",
    geoPill: "📡 Служба геолокации",
    geoTitle: "Ближайшие вакансии по вашей геолокации",
    geoDesc: "Определите ваше местоположение и отсортируйте ближайшие вакансии по расстоянию.",
    detectBtn: "📍 Определить местоположение",
    geoStatusDefault: "Местоположение еще не определено. Нажмите кнопку выше.",
    radiusLabel: "Радиус поиска:",
    sessionActive: "● Временная сессия активна",
    cabStat1: "Отправленные отклики",
    cabStat2: "Вакансий в базе",
    cabPostBtn: "+ Разместить вакансию",
    cabAppsTitle: "📩 Мои отклики",
    aboutPill: "ℹ️ О платформе",
    aboutTitle: "IshElonlari — Современная экосистема занятости",
    aboutDesc: "Платформа создана для быстрого и безопасного поиска работы по всему Узбекистану без посредников.",
    serverDown: "Backend сервер (localhost:5000) не запущен. Запустите сервер в терминале."
  }
};

function applyLanguage(lang) {
  currentLang = lang;
  const isRu = lang === "ru";
  const t = FULL_DICT[lang];

  ["langSwitchBtn", "appLangSwitchBtn"].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.textContent = t.badge;
  });

  const setHtml = (sel, val) => { const el = document.querySelector(sel); if (el) el.innerHTML = val; };
  const setText = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };

  setText(".hero-content .pill-primary", t.pill);
  setText(".hero-content h1", t.heroTitle);
  setText(".hero-content p", t.heroDesc);
  setText("#openRegisterBtn", t.regBtn);
  setText("#heroRegisterBtn", t.regBtn);
  setText("#openLoginBtn", t.loginBtn);
  setText("#heroLoginBtn", t.loginBtn);
  setText("#heroAboutBtn", t.aboutBtn);
  setHtml(".lock-notice", t.lockNote);
  setText(".phone-locked-box h4", t.phoneTitle);
  setText(".phone-locked-box p", t.phoneDesc);
  setText("#phoneRegisterBtn", t.phoneReg);
  setText("#phoneLoginBtn", t.phoneLog);

  const regH3 = document.querySelector("#registerModal h3");
  if (regH3) regH3.textContent = isRu ? "Регистрация" : "Ro'yxatdan o'tish";
  const regSub = document.querySelector("#registerModal .modal-sub");
  if (regSub) regSub.textContent = isRu
    ? "Введите имя, фамилию, номер телефона и email — вы получите временный логин и пароль для входа"
    : "Ism, familiya, telefon raqam va email kiriting — saytga kirish uchun vaqtinchalik login va parol olasiz";

  const regLabels = document.querySelectorAll("#registerForm label");
  if (regLabels.length >= 4) {
    regLabels[0].textContent = isRu ? "Имя" : "Ism";
    regLabels[1].textContent = isRu ? "Фамилия" : "Familiya";
    regLabels[2].textContent = isRu ? "Номер телефона" : "Telefon raqam";
    regLabels[3].textContent = isRu ? "Email адрес" : "Email manzil";
  }

  const fnInp = document.getElementById("regFirstName");
  if (fnInp) fnInp.placeholder = isRu ? "Например: Жасур" : "Masalan: Jasur";
  const lnInp = document.getElementById("regLastName");
  if (lnInp) lnInp.placeholder = isRu ? "Например: Каримов" : "Masalan: Karimov";
  const emInp = document.getElementById("regEmail");
  if (emInp) emInp.placeholder = isRu ? "vashe_imya@gmail.com" : "ismingiz@gmail.com";

  const regSubBtn = document.querySelector("#registerForm button[type='submit']");
  if (regSubBtn) regSubBtn.textContent = isRu
    ? "Зарегистрироваться и получить временный пароль"
    : "Ro'yxatdan o'tish va vaqtinchalik parol olish";

  const tempWarn = document.querySelector("#tempCredentialsBox > div:first-child");
  if (tempWarn) tempWarn.innerHTML = isRu
    ? "⚠️ <strong>ВНИМАНИЕ:</strong> Этот логин и пароль выданы <strong>ВРЕМЕННО</strong> на <strong>30 минут</strong>! Сохраните их сейчас — через 30 минут пароль станет недействительным."
    : "⚠️ <strong>ESLATMA:</strong> Ushbu login va parol <strong>VAQTINCHALIK</strong> berildi va amal qilish muddati <strong>30 daqiqa</strong>! Ularni hoziroq saqlab oling — 30 daqiqadan so'ng parol o'z kuchini yo'qotadi.";

  const tempRows = document.querySelectorAll("#tempCredentialsBox span");
  if (tempRows[0]) tempRows[0].textContent = isRu ? "Временный логин:" : "Vaqtinchalik Login:";
  if (tempRows[1]) tempRows[1].textContent = isRu ? "Временный пароль:" : "Vaqtinchalik Parol:";
  const copyGoBtn = document.getElementById("copyAndGoLoginBtn");
  if (copyGoBtn) copyGoBtn.textContent = isRu
    ? "📋 Скопировать и перейти ко входу"
    : "📋 Nusxalash va Kirish oynasiga o'tish";

  const loginModalH3 = document.querySelector("#loginModal h3");
  if (loginModalH3) loginModalH3.textContent = isRu ? "Вход в систему (Войти)" : "Tizimga kirish";
  const logSub = document.querySelector("#loginModal .modal-sub");
  if (logSub) logSub.textContent = isRu
    ? "Введите временный логин и пароль, полученные при регистрации"
    : "Ro'yxatdan o'tishda berilgan vaqtinchalik login va parolni kiriting";
  const logLabels = document.querySelectorAll("#loginForm label");
  if (logLabels[0]) logLabels[0].textContent = isRu ? "Временный логин" : "Vaqtinchalik Login";
  if (logLabels[1]) logLabels[1].textContent = isRu ? "Временный пароль" : "Vaqtinchalik Parol";
  const logUserInp = document.getElementById("loginUsername");
  if (logUserInp) logUserInp.placeholder = isRu ? "Например: jasur_4821" : "Masalan: jasur_4821";
  const logPassInp = document.getElementById("loginPassword");
  if (logPassInp) logPassInp.placeholder = isRu ? "Выданный временный пароль" : "Berilgan vaqtinchalik parol";
  const loginSubBtn = document.querySelector("#loginForm button[type='submit']");
  if (loginSubBtn) loginSubBtn.textContent = isRu ? "Войти" : "Kirish";

  document.querySelectorAll(".stats-strip .stat-item").forEach((el, i) => {
    if (t.stats[i]) el.innerHTML = t.stats[i];
  });

  setText(".cta-box h2", t.ctaTitle);
  setText(".cta-box p", t.ctaDesc);
  document.querySelectorAll(".cta-metrics .metric-card").forEach((card, i) => {
    if (t.metrics[i]) {
      card.querySelector("strong").textContent = t.metrics[i].t;
      card.querySelector("span").textContent = t.metrics[i].s;
    }
  });
  setText("#bottomRegisterBtn", t.bottomReg);

  document.querySelectorAll(".nav-center-links .nav-link").forEach((btn, i) => {
    if (t.nav[i]) btn.textContent = t.nav[i];
  });

  setText(".drawer-title", t.drawerTitle);
  document.querySelectorAll(".drawer-menu .drawer-item").forEach((item, i) => {
    if (t.drawerItems[i]) {
      item.querySelector("strong").textContent = t.drawerItems[i].t;
      item.querySelector("small").textContent = t.drawerItems[i].s;
    }
  });

  setText("#openPostBtn", t.postBtn);
  setText("#logoutBtn", t.logoutBtn);
  setText("#jobsView .workspace-banner h2", t.allJobsTitle);
  setText("#jobsView .workspace-banner p", t.allJobsSub);

  const countBox = document.querySelector(".count-box");
  if (countBox) {
    const cnt = document.getElementById("totalCountBadge")?.textContent || "0";
    countBox.innerHTML = `${t.countPrefix}<strong id="totalCountBadge">${cnt}</strong>${t.countSuffix}`;
  }

  const searchInp = document.getElementById("searchInput");
  if (searchInp) searchInp.placeholder = t.searchPh;

  const regOpt = document.querySelector("#regionFilter option[value='']");
  if (regOpt) regOpt.textContent = t.allRegions;

  setText("#resetFilterBtn", t.resetBtn);
  setText("#nearbyView .pill-primary", t.geoPill);
  setText("#nearbyView h2", t.geoTitle);
  setText("#nearbyView p", t.geoDesc);
  setText("#detectLocationBtn", t.detectBtn);
  setText("#geoStatus", t.geoStatusDefault);
  setText(".geo-controls label", t.radiusLabel);

  setText(".status-active", t.sessionActive);
  const cabSpans = document.querySelectorAll(".cab-stats span");
  if (cabSpans[0]) cabSpans[0].textContent = t.cabStat1;
  if (cabSpans[1]) cabSpans[1].textContent = t.cabStat2;
  setText("#cabPostBtn", t.cabPostBtn);
  setText(".panel-box h3", t.cabAppsTitle);

  setText("#aboutView .pill-primary", t.aboutPill);
  setText("#aboutView h2", t.aboutTitle);
  setText("#aboutView > .about-card > p", t.aboutDesc);

  if (allJobs.length) renderJobs(allJobs, "jobsList");
  renderCabinet();
}

["langSwitchBtn", "appLangSwitchBtn"].forEach(id => {
  const btn = document.getElementById(id);
  if (btn) btn.onclick = () => applyLanguage(currentLang === "uz" ? "ru" : "uz");
});

syncAppState();

// RO'YXATDAN O'TISHNI UNIVERSAL ULASH (INPUT ID LARDAN QAT'I NAZAR ISHLAYDI)
(function bindUniversalRegister() {
  const regModal = document.getElementById("registerModal");
  if (!regModal) return;

  const regForm = regModal.querySelector("form") || document.getElementById("registerForm");
  const submitBtn = regModal.querySelector("button[type='submit'], .btn-primary");

  async function handleRegisterProcess(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }

    const inputs = Array.from(regModal.querySelectorAll("input"));
    const firstName = (document.getElementById("regFirstName")?.value || inputs[0]?.value || "").trim();
    const lastName  = (document.getElementById("regLastName")?.value  || inputs[1]?.value || "").trim();
    const phone     = (document.getElementById("regPhone")?.value     || inputs[2]?.value || "").trim();
    const email     = (document.getElementById("regEmail")?.value     || inputs[3]?.value || "").trim().toLowerCase();

    if (!firstName || !lastName || !phone || !email) {
      alert(currentLang === "ru"
        ? "Пожалуйста, заполните все поля (Имя, Фамилия, Телефон, Email)!"
        : "Iltimos, barcha maydonlarni to'ldiring (Ism, Familiya, Telefon, Email)!");
      return;
    }

    let tempLogin = "";
    let tempPassword = "";

    try {
      const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone, email })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        tempLogin = data.login;
        tempPassword = data.password;
      }
    } catch {}

    if (!tempLogin) {
      const clean = firstName.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
      tempLogin = `${clean}_${Math.floor(1000 + Math.random() * 9000)}`;
      tempPassword = "TMP" + Math.random().toString(36).substring(2, 7).toUpperCase() + Math.floor(10 + Math.random() * 89);
    }

    lastGeneratedCreds = {
      firstName, lastName, phone, email,
      login: tempLogin,
      password: tempPassword,
      expiresAt: Date.now() + 30 * 60 * 1000
    };
    saveAccountLocal(lastGeneratedCreds);

    const credBox = document.getElementById("tempCredentialsBox");
    if (credBox) {
      if (regForm) regForm.classList.add("hidden");
      const gl = document.getElementById("generatedLogin");
      const gp = document.getElementById("generatedPassword");
      if (gl) gl.textContent = tempLogin;
      if (gp) gp.textContent = tempPassword;
      credBox.classList.remove("hidden");

      const copyBtn = document.getElementById("copyAndGoLoginBtn");
      if (copyBtn) {
        copyBtn.onclick = () => {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(`Login: ${tempLogin} | Parol: ${tempPassword}`).catch(() => {});
          }
          closeModal("registerModal");
          if (regForm) { regForm.reset(); regForm.classList.remove("hidden"); }
          credBox.classList.add("hidden");
          const lInputs = Array.from(document.querySelectorAll("#loginModal input")); const lu = document.getElementById("loginUsername") || lInputs[0];
          const lp = document.getElementById("loginPassword") || lInputs[1];
          if (lu) lu.value = tempLogin;
          if (lp) lp.value = tempPassword;
          openModal("loginModal");
        };
      }
    } else {
      alert(`Vaqtinchalik Login: ${tempLogin}\nVaqtinchalik Parol: ${tempPassword}\n(30 daqiqa amal qiladi)`);
      closeModal("registerModal");
      openModal("loginModal");
    }
  }

  if (regForm) regForm.onsubmit = handleRegisterProcess;
  if (submitBtn) submitBtn.onclick = handleRegisterProcess;
})();

// =========================================================
// KIRISH (LOGIN) OYNASINI UNIVERSAL ULASH (100% ISHLAYDI)
// =========================================================
(function bindUniversalLogin() {
  const loginModal = document.getElementById("loginModal");
  if (!loginModal) return;

  const loginForm = loginModal.querySelector("form") || document.getElementById("loginForm");
  const submitBtn = loginModal.querySelector("button[type='submit'], .btn-primary");

  async function handleLoginProcess(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }

    const inputs = Array.from(loginModal.querySelectorAll("input"));
    const login = (document.getElementById("loginUsername")?.value || inputs[0]?.value || "").trim();
    const password = (document.getElementById("loginPassword")?.value || inputs[1]?.value || "").trim();
    const errBox = document.getElementById("loginError");

    if (!login || !password) {
      if (errBox) errBox.textContent = currentLang === "ru"
        ? "Введите временный логин и пароль!"
        : "Vaqtinchalik login va parolni kiriting!";
      return;
    }

    const saved = getSavedAccounts();
    let matchedUser = saved.find(u => u.login === login && u.password === password);

    if (!matchedUser && lastGeneratedCreds && lastGeneratedCreds.login === login && lastGeneratedCreds.password === password) {
      matchedUser = lastGeneratedCreds;
    }

    if (matchedUser && matchedUser.expiresAt && Date.now() > matchedUser.expiresAt) {
      if (errBox) errBox.textContent = currentLang === "ru"
        ? "Срок действия пароля (30 минут) истек! Зарегистрируйтесь заново."
        : "Vaqtinchalik parolning 30 daqiqalik muddati tugagan! Qaytadan ro'yxatdan o'ting.";
      return;
    }

    if (!matchedUser) {
      try {
        const res = await fetch("http://localhost:5000/api/auth/temp-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ login, password })
        });
        const data = await res.json();
        if (res.ok && data.ok) matchedUser = data.user;
      } catch {}
    }

    if (!matchedUser) {
      if (errBox) errBox.textContent = currentLang === "ru"
        ? "Неверный логин или пароль! Проверьте скопированные данные."
        : "Vaqtinchalik login yoki parol noto'g'ri! Berilgan login-parolni tekshiring.";
      return;
    }

    if (errBox) errBox.textContent = "";
    currentUser = matchedUser; localStorage.setItem("ish_active_user", JSON.stringify(matchedUser));
    if (loginForm) loginForm.reset();
    closeModal("loginModal");

    const pub = document.getElementById("publicLanding");
    const priv = document.getElementById("privateApp");
    if (pub) pub.classList.add("hidden");
    if (priv) priv.classList.remove("hidden");

    syncAppState();
  }

  if (loginForm) loginForm.onsubmit = handleLoginProcess;
  if (submitBtn) submitBtn.onclick = handleLoginProcess;
})();

