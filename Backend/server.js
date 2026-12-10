const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Frontend papkasi bo'lsa, http://localhost:5000 orqali ham to'g'ridan-to'g'ri ochish imkoniyati
const FRONTEND_DIR = path.join(__dirname, "..", "Frontend");
if (fs.existsSync(FRONTEND_DIR)) {
  app.use(express.static(FRONTEND_DIR));
}

const JOBS_FILE = path.join(__dirname, "jobs.json");
const USERS_FILE = path.join(__dirname, "registered_users.json");
const APPS_FILE = path.join(__dirname, "applications.json");

const DEFAULT_JOBS = [
  {
    id: "101",
    title: "Frontend dasturchi (React / JS)",
    company: "TechnoSoft Uzbekistan",
    location: "Toshkent shahri",
    salary: "10 000 000 so'm",
    description: "Zamonaviy veb-ilovalar yaratish, HTML/CSS/JavaScript bilimi."
  },
  {
    id: "102",
    title: "Sotuv menejeri",
    company: "Samarkand Trade Group",
    location: "Samarqand viloyati",
    salary: "5 500 000 so'm",
    description: "Mijozlar bilan ishlash va savdo hajmini oshirish."
  },
  {
    id: "103",
    title: "Buxgalter yordamchisi",
    company: "Buxoro Tekstil",
    location: "Buxoro viloyati",
    salary: "4 800 000 so'm",
    description: "1C dasturida boshlang'ich hujjatlarni yuritish."
  },
  {
    id: "104",
    title: "Haydovchi-ekspeditor",
    company: "Vodiy Logistika",
    location: "Andijon viloyati",
    salary: "6 000 000 so'm",
    description: "B, C toifali haydovchilik guvohnomasi talab etiladi."
  },
  {
    id: "105",
    title: "SMM va kontent mutaxassisi",
    company: "Farg'ona Digital",
    location: "Farg'ona viloyati",
    salary: "4 500 000 so'm",
    description: "Instagram va Telegram sahifalarini yuritish."
  }
];

function readJson(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf8").trim();
    if (!raw) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

// Boshlang'ich e'lonlarni bazaga tayyorlash
readJson(JOBS_FILE, DEFAULT_JOBS);

// 1. RO'YXATDAN O'TISH (30 DAQIQALIK VAQTINCHALIK LOGIN VA PAROL)
app.post("/api/auth/register", (req, res) => {
  const firstName = String(req.body?.firstName || "").trim();
  const lastName = String(req.body?.lastName || "").trim();
  const phone = String(req.body?.phone || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();

  if (!firstName || !lastName || !phone || !email) {
    return res.status(400).json({ ok: false, message: "Barcha maydonlarni to'ldiring" });
  }

  const clean = firstName.toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
  const login = `${clean}_${Math.floor(1000 + Math.random() * 9000)}`;
  const password = "TMP" + Math.random().toString(36).substring(2, 7).toUpperCase() + Math.floor(10 + Math.random() * 89);

  const users = readJson(USERS_FILE, []);
  const newUser = {
    id: Date.now().toString(),
    firstName,
    lastName,
    phone,
    email,
    login,
    password,
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + 30 * 60 * 1000
  };

  users.push(newUser);
  writeJson(USERS_FILE, users);

  res.json({ ok: true, login, password, expiresInMinutes: 30 });
});

// 2. KIRISH (ВОЙТИ) — 30 DAQIQALIK MUDDAT TEKSHIRUVI BILAN
app.post("/api/auth/temp-login", (req, res) => {
  const login = String(req.body?.login || "").trim().toLowerCase();
  const password = String(req.body?.password || "").trim();

  if (!login || !password) {
    return res.status(400).json({ ok: false, message: "Login va parolni kiriting!" });
  }

  const users = readJson(USERS_FILE, []);
  const found = users.find(
    u => String(u.login || "").trim().toLowerCase() === login &&
         String(u.password || "").trim() === password
  );

  if (!found) {
    return res.status(401).json({ ok: false, message: "Vaqtinchalik login yoki parol noto'g'ri!" });
  }

  if (found.expiresAt && Date.now() > found.expiresAt) {
    return res.status(401).json({
      ok: false,
      message: "Vaqtinchalik parolning 30 daqiqalik muddati tugagan! Qaytadan ro'yxatdan o'ting."
    });
  }

  res.json({ ok: true, user: found });
});

// 3. VAKANSIYALAR BILAN ISHLASH (GET, POST, DELETE)
app.get("/api/jobs", (req, res) => {
  const jobs = readJson(JOBS_FILE, DEFAULT_JOBS);
  res.json(jobs);
});

app.post("/api/jobs", (req, res) => {
  const jobs = readJson(JOBS_FILE, DEFAULT_JOBS);
  const newJob = {
    id: Date.now().toString(),
    title: String(req.body?.title || "Vakansiya").trim(),
    company: String(req.body?.company || "Kompaniya").trim(),
    location: String(req.body?.location || "Toshkent shahri").trim(),
    salary: String(req.body?.salary || "Kelishilgan").trim(),
    description: String(req.body?.description || "").trim()
  };
  jobs.unshift(newJob);
  writeJson(JOBS_FILE, jobs);
  res.status(201).json(newJob);
});

app.delete("/api/jobs/:id", (req, res) => {
  let jobs = readJson(JOBS_FILE, DEFAULT_JOBS);
  jobs = jobs.filter(j => String(j.id) !== String(req.params.id));
  writeJson(JOBS_FILE, jobs);
  res.json({ ok: true });
});

// 4. ARIZA YUBORISHNI SAQLASH
app.post("/api/applications", (req, res) => {
  const apps = readJson(APPS_FILE, []);
  const record = {
    id: Date.now().toString(),
    jobId: req.body?.jobId,
    jobTitle: req.body?.jobTitle,
    userLogin: req.body?.userLogin,
    createdAt: new Date().toISOString()
  };
  apps.unshift(record);
  writeJson(APPS_FILE, apps);
  res.status(201).json({ ok: true, application: record });
});

app.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});