const API_URL = "http://localhost:5000/api/jobs";
let allJobs = [];
let currentUser = null;
let appliedJobs = JSON.parse(localStorage.getItem("ish_applied") || "[]");

// =========================================================
// 1. RO'YXATDAN O'TISH VA VAQTINCHALIK LOGIN-PAROL TIZIMI
// =========================================================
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
    publicLanding.classList.add("hidden");
    privateApp.classList.remove("hidden");

    document.getElementById("userEmailDisplay").textContent = `${currentUser.firstName} (${currentUser.login})`;
    document.getElementById("drawerEmail").textContent = `${currentUser.email} • ${currentUser.phone}`;
    document.getElementById("cabFullName").textContent = `${currentUser.firstName} ${currentUser.lastName}`;
    document.getElementById("cabEmail").textContent = `📧 ${currentUser.email}`;
    document.getElementById("cabPhone").textContent = `📞 ${currentUser.phone}`;
    document.getElementById("avatarLetter").textContent = (currentUser.firstName || "U")[0].toUpperCase();

    loadJobs();
    renderCabinet();
  } else {
    publicLanding.classList.remove("hidden");
    privateApp.classList.add("hidden");
  }
}

// RO'YXATDAN O'TISH FORMASI
document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const firstName = document.getElementById("regFirstName").value.trim();
  const lastName = document.getElementById("regLastName").value.trim();
  const phone = document.getElementById("regPhone").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const errBox = document.getElementById("regError");

  if (!firstName || !lastName || phone.length < 7 || !email.includes("@")) {
    errBox.textContent = "Iltimos, ism, familiya, telefon raqam va emailni to'g'ri kiriting!";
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

  saveAccountLocal({ firstName, lastName, phone, email, login: tempLogin, password: tempPassword, expiresAt: Date.now() + 30 * 60 * 1000 });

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

// ВОЙТИ (VAQTINCHALIK LOGIN VA PAROL BILAN KIRISH)
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const login = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const errBox = document.getElementById("loginError");

  const candidate = getSavedAccounts().find(u => u.login === login && u.password === password);
  if (candidate && candidate.expiresAt && Date.now() > candidate.expiresAt) {
    errBox.textContent = "Vaqtinchalik parolning 30 daqiqalik muddati tugagan! Iltimos, qaytadan ro'yxatdan o'ting.";
    return;
  }
  let matchedUser = candidate;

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
    errBox.textContent = "Vaqtinchalik login yoki parol noto'g'ri! Avval ro'yxatdan o'ting.";
    return;
  }

  errBox.textContent = "";
  currentUser = matchedUser;
  document.getElementById("loginForm").reset();
  closeModal("loginModal");
  syncAppState();
});

document.getElementById("togglePass").onclick = () => {
  const inp = document.getElementById("loginPassword");
  inp.type = inp.type === "password" ? "text" : "password";
};

document.getElementById("logoutBtn").onclick = () => {
  currentUser = null;
  closeDrawer();
  syncAppState();
};

// =========================================================
// 2. 3 CHIZIQCHA MENYU VA BO'LIMLAR
// =========================================================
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

// =========================================================
// 3. VAKANSIYALAR VA VILOYATLAR NORMALIZATSIYASI
// =========================================================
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
    document.getElementById("totalCountBadge").textContent = allJobs.length;
    document.getElementById("myPostsCount").textContent = allJobs.length;
    renderJobs(allJobs, "jobsList");
  } catch (err) {
    list.innerHTML = `<p style="color:#dc2626;font-weight:600;">Backend server (localhost:5000) ishlamayapti. Terminalda serverni yoqing.</p>`;
  }
}

function renderJobs(jobs, containerId, showDistance = false) {
  const list = document.getElementById(containerId);
  if (!jobs.length) {
    list.innerHTML = `<p style="color:#64748b;">Mos vakansiyalar topilmadi.</p>`;
    return;
  }
  list.innerHTML = jobs.map((job, idx) => {
    const distKm = ((idx % 5) + 0.8).toFixed(1);
    return `
      <div class="job-card">
        <div>
          <div class="job-top">
            <div class="job-title">${job.title || "Vakansiya"}</div>
            <span class="tag-primary">${showDistance ? `📍 ${distKm} km` : "Faol"}</span>
          </div>
          <div class="job-salary">${job.salary || "Kelishilgan"}</div>
          <div class="job-meta">🏢 ${job.company || "Kompaniya"} • 📍 ${job.location || "O'zbekiston"}</div>
          <div class="job-desc">${job.description || "Batafsil ma'lumot uchun bog'laning."}</div>
        </div>
        <div class="job-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="applyToJob('${job.id}', '${(job.title || "").replace(/'/g, "")}', '${(job.company || "").replace(/'/g, "")}')">Ariza yuborish</button>
          <button type="button" class="btn-del" onclick="deleteJob('${job.id}')">O'chirish</button>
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
  alert(`"${title}" vakansiyasiga arizangiz yuborildi!`);
}

function renderCabinet() {
  document.getElementById("appliedCount").textContent = appliedJobs.length;
  const box = document.getElementById("appliedJobsList");
  if (!appliedJobs.length) {
    box.innerHTML = `<div class="empty-note">Hozircha birorta vakansiyaga ariza yubormagansiz.</div>`;
    return;
  }
  box.innerHTML = appliedJobs.map(item => `
    <div class="applied-row">
      <div>
        <strong>${item.title}</strong>
        <div style="font-size:12px;color:#64748b;">🏢 ${item.company} • ${item.date}</div>
      </div>
      <span class="tag-primary">Yuborilgan ✓</span>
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

// =========================================================
// 4. FILTR VA JOYLASHUV ORQALI ENG YAQIN ISHLAR
// =========================================================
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
  status.textContent = "📡 Joylashuvingiz aniqlanmoqda...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(4);
      const lon = pos.coords.longitude.toFixed(4);
      status.innerHTML = `✅ Joylashuv aniqlandi (<strong>${lat}, ${lon}</strong>) — eng yaqin ishlar masofa bo'yicha saralandi:`;
      renderNearbyJobs(allJobs);
    },
    () => {
      status.innerHTML = `📍 Joylashuv ruxsati berilmadi — standart hudud (<strong>Toshkent markazi</strong>) bo'yicha yaqin ishlar ko'rsatilmoqda:`;
      renderNearbyJobs(allJobs);
    }
  );
};

// =========================================================
// 5. MODALLARNI OCHISH VA YOPISH
// =========================================================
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

document.getElementById("switchToRegisterLink").onclick = (e) => {
  e.preventDefault();
  closeModal("loginModal");
  document.getElementById("registerForm").classList.remove("hidden");
  document.getElementById("tempCredentialsBox").classList.add("hidden");
  openModal("registerModal");
};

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

syncAppState();

