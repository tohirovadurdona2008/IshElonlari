const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const JOBS_FILE = path.join(__dirname, "jobs.json");
const USERS_FILE = path.join(__dirname, "registered_users.json");

function readJson(filePath, fallback = []) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

// 1. RO'YXATDAN O'TISH (30 DAQIQALIK VAQTINCHALIK LOGIN VA PAROL)
app.post("/api/auth/register", (req, res) => {
  const { firstName, lastName, phone, email } = req.body || {};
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
  const { login, password } = req.body || {};
  const users = readJson(USERS_FILE, []);
  const found = users.find(u => u.login === login && u.password === password);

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
  const jobs = readJson(JOBS_FILE, []);
  res.json(jobs);
});

app.post("/api/jobs", (req, res) => {
  const jobs = readJson(JOBS_FILE, []);
  const newJob = {
    id: Date.now().toString(),
    title: req.body.title || "Vakansiya",
    company: req.body.company || "Kompaniya",
    location: req.body.location || "Toshkent shahri",
    salary: req.body.salary || "Kelishilgan",
    description: req.body.description || ""
  };
  jobs.unshift(newJob);
  writeJson(JOBS_FILE, jobs);
  res.status(201).json(newJob);
});

app.delete("/api/jobs/:id", (req, res) => {
  let jobs = readJson(JOBS_FILE, []);
  jobs = jobs.filter(j => String(j.id) !== String(req.params.id));
  writeJson(JOBS_FILE, jobs);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});
