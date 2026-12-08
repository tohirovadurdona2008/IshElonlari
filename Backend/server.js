const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'jobs.json');
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80';

const initialJobs = [
  { id: 1, title: "Frontend Dasturchi (React)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1200 - $2000", work_type: "To'liq stavka", company: "EPAM Systems", phone: "+998 90 123 45 67", experience: "1-3 yil", image_url: DEFAULT_IMAGE, description: "React.js va TypeScript bo'yicha tajribali mutaxassis kerak.", created_at: new Date() },
  { id: 2, title: "Backend Dasturchi (Node.js)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1500 - $2500", work_type: "To'liq stavka", company: "Uzum Market", phone: "+998 90 234 56 78", experience: "2-4 yil", image_url: DEFAULT_IMAGE, description: "Yuqori yuklamali tizimlar va REST API bilan ishlash.", created_at: new Date() },
  { id: 3, title: "UI/UX Dizayner", category: "Dizayn", city: "Toshkent", salary: "$900 - $1500", work_type: "Masofaviy", company: "Payme", phone: "+998 90 345 67 89", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "Figma dasturida mobil va veb interfeyslar yaratish.", created_at: new Date() },
  { id: 4, title: "SMM Mutaxassisi", category: "Marketing", city: "Samarqand", salary: "$500 - $800", work_type: "To'liq stavka", company: "Click", phone: "+998 90 456 78 90", experience: "1 yil", image_url: DEFAULT_IMAGE, description: "Ijtimoiy tarmoqlarni yuritish va kontent reja tuzish.", created_at: new Date() },
  { id: 5, title: "Bosh Hisobchi", category: "Moliya", city: "Toshkent", salary: "$1000 - $1400", work_type: "To'liq stavka", company: "Artel Electronics", phone: "+998 90 567 89 01", experience: "3+ yil", image_url: DEFAULT_IMAGE, description: "1C dasturida ishlash va soliq hisobotlarini yuritish.", created_at: new Date() },
  { id: 6, title: "Python Dasturchi (Django)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1300 - $2200", work_type: "To'liq stavka", company: "Click", phone: "+998 90 678 90 12", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "REST API va mikroservislar ishlab chiqish.", created_at: new Date() },
  { id: 7, title: "Ingliz tili o'qituvchisi (IELTS)", category: "Ta'lim", city: "Buxoro", salary: "$600 - $1100", work_type: "Qisman stavka", company: "Cambridge Learning", phone: "+998 90 789 01 23", experience: "1-3 yil", image_url: DEFAULT_IMAGE, description: "IELTS 7.5+ sertifikatiga ega tajribali o'qituvchi.", created_at: new Date() },
  { id: 8, title: "Mobil Dasturchi (Flutter)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1400 - $2300", work_type: "To'liq stavka", company: "MyTaxi", phone: "+998 90 890 12 34", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "Android va iOS uchun kross-platforma ilovalar yaratish.", created_at: new Date() },
  { id: 9, title: "Grafik Dizayner", category: "Dizayn", city: "Toshkent", salary: "$700 - $1100", work_type: "To'liq stavka", company: "Korzinka", phone: "+998 91 111 22 33", experience: "1 yil", image_url: DEFAULT_IMAGE, description: "Adobe Photoshop va Illustrator dasturlarida reklama bannerlari tayyorlash.", created_at: new Date() },
  { id: 10, title: "Sotuv Menejeri", category: "Sotuv", city: "Farg'ona", salary: "$500 - $900", work_type: "To'liq stavka", company: "Beeline Uzbekistan", phone: "+998 91 222 33 44", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "Mijozlar bilan muzokaralar olib borish va shartnomalar tuzish.", created_at: new Date() },
  { id: 11, title: "DevOps Muhandisi", category: "IT va Dasturlash", city: "Toshkent", salary: "$1800 - $3000", work_type: "Masofaviy", company: "Uzcard", phone: "+998 91 333 44 55", experience: "3+ yil", image_url: DEFAULT_IMAGE, description: "Docker, Kubernetes va CI/CD jarayonlarini sozlash.", created_at: new Date() },
  { id: 12, title: "HR Menejer", category: "Boshqaruv", city: "Toshkent", salary: "$800 - $1300", work_type: "To'liq stavka", company: "Humans", phone: "+998 91 444 55 66", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "IT mutaxassislarni ishga qabul qilish va jamoani rivojlantirish.", created_at: new Date() },
  { id: 13, title: "QA Muhandis (Tester)", category: "IT va Dasturlash", city: "Samarqand", salary: "$800 - $1400", work_type: "Masofaviy", company: "EPAM Systems", phone: "+998 91 555 66 77", experience: "1 yil", image_url: DEFAULT_IMAGE, description: "Veb va mobil ilovalarni avtomatlashtirilgan testdan o'tkazish.", created_at: new Date() },
  { id: 14, title: "Targetolog", category: "Marketing", city: "Andijon", salary: "$600 - $1000", work_type: "Masofaviy", company: "Texnomart", phone: "+998 91 666 77 88", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "Instagram va Facebook reklama kampaniyalarini sozlash.", created_at: new Date() },
  { id: 15, title: "Matematika o'qituvchisi", category: "Ta'lim", city: "Namangan", salary: "$900 - $1500", work_type: "To'liq stavka", company: "Prezident Maktabi", phone: "+998 91 777 88 99", experience: "3+ yil", image_url: DEFAULT_IMAGE, description: "Olimpiada masalalari va oliy matematika bo'yicha dars berish.", created_at: new Date() },
  { id: 16, title: "Data Analitik", category: "IT va Dasturlash", city: "Toshkent", salary: "$1300 - $2100", work_type: "To'liq stavka", company: "Uzum Bank", phone: "+998 93 101 20 30", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "SQL, Python va Power BI yordamida ma'lumotlarni tahlil qilish.", created_at: new Date() },
  { id: 17, title: "Kuryer (Avto bilan)", category: "Logistika", city: "Toshkent", salary: "$500 - $900", work_type: "Erkin grafik", company: "Yandex Eats", phone: "+998 93 202 30 40", experience: "Tajribasiz", image_url: DEFAULT_IMAGE, description: "Buyurtmalarni o'z vaqtida mijozlarga yetkazib berish.", created_at: new Date() },
  { id: 18, title: "Loyiha Menejeri (PM)", category: "Boshqaruv", city: "Toshkent", salary: "$1200 - $1900", work_type: "To'liq stavka", company: "IT Park", phone: "+998 93 303 40 50", experience: "2-3 yil", image_url: DEFAULT_IMAGE, description: "Agile/Scrum metodologiyasi asosida IT loyihalarni boshqarish.", created_at: new Date() },
  { id: 19, title: "3D Vizualizator", category: "Dizayn", city: "Toshkent", salary: "$1000 - $1600", work_type: "To'liq stavka", company: "Golden House", phone: "+998 93 404 50 60", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "3ds Max va Corona Renderer dasturlarida interyer dizayni.", created_at: new Date() },
  { id: 20, title: "Moliyaviy Tahlilchi", category: "Moliya", city: "Toshkent", salary: "$1100 - $1700", work_type: "To'liq stavka", company: "Kapitalbank", phone: "+998 93 505 60 70", experience: "2-4 yil", image_url: DEFAULT_IMAGE, description: "Kompaniya moliyaviy ko'rsatkichlarini prognoz qilish.", created_at: new Date() },
  { id: 21, title: "Java Backend Dasturchi", category: "IT va Dasturlash", city: "Toshkent", salary: "$1600 - $2600", work_type: "To'liq stavka", company: "Ipak Yo'li Banki", phone: "+998 94 112 23 34", experience: "3+ yil", image_url: DEFAULT_IMAGE, description: "Spring Boot va mikroservis arxitekturasi bo'yicha tajriba.", created_at: new Date() },
  { id: 22, title: "Kopirayter", category: "Marketing", city: "Toshkent", salary: "$450 - $750", work_type: "Masofaviy", company: "Najot Ta'lim", phone: "+998 94 223 34 45", experience: "1 yil", image_url: DEFAULT_IMAGE, description: "Sotuvchi matnlar va maqolalar yozish.", created_at: new Date() },
  { id: 23, title: "Kiberxavfsizlik Mutaxassisi", category: "IT va Dasturlash", city: "Toshkent", salary: "$1500 - $2400", work_type: "To'liq stavka", company: "Uztelecom", phone: "+998 94 334 45 56", experience: "2-3 yil", image_url: DEFAULT_IMAGE, description: "Tarmoq xavfsizligini ta'minlash va zaifliklarni aniqlash.", created_at: new Date() },
  { id: 24, title: "Call-markaz operatori", category: "Sotuv", city: "Samarqand", salary: "$350 - $550", work_type: "To'liq stavka", company: "Ucell", phone: "+998 94 445 56 67", experience: "Tajribasiz", image_url: DEFAULT_IMAGE, description: "Mijozlar murojaatlariga xushmuomalalik bilan javob berish.", created_at: new Date() },
  { id: 25, title: "PHP / Laravel Dasturchi", category: "IT va Dasturlash", city: "Toshkent", salary: "$1100 - $1800", work_type: "To'liq stavka", company: "Olx.uz", phone: "+998 95 556 67 78", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "Veb-saytning backend qismini qo'llab-quvvatlash.", created_at: new Date() },
  { id: 26, title: "Motion Dizayner", category: "Dizayn", city: "Toshkent", salary: "$850 - $1350", work_type: "To'liq stavka", company: "MediaPark", phone: "+998 95 667 78 89", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "After Effects dasturida reklama roliklari tayyorlash.", created_at: new Date() },
  { id: 27, title: "Logistika Koordinatori", category: "Logistika", city: "Toshkent", salary: "$600 - $950", work_type: "To'liq stavka", company: "Asaxiy.uz", phone: "+998 97 778 89 90", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "Viloyatlarga yuk yetkazib berish tizimini nazorat qilish.", created_at: new Date() },
  { id: 28, title: "iOS Dasturchi (Swift)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1500 - $2400", work_type: "To'liq stavka", company: "Paynet", phone: "+998 97 889 90 01", experience: "2-3 yil", image_url: DEFAULT_IMAGE, description: "To'lov tizimi uchun iOS ilovasini rivojlantirish.", created_at: new Date() },
  { id: 29, title: "SEO Mutaxassisi", category: "Marketing", city: "Toshkent", salary: "$700 - $1200", work_type: "Masofaviy", company: "Avtoelon.uz", phone: "+998 98 123 11 22", experience: "1-3 yil", image_url: DEFAULT_IMAGE, description: "Saytni Google va Yandex qidiruv tizimlarida yuqoriga olib chiqish.", created_at: new Date() },
  { id: 30, title: "B2B Sotuv Menejeri", category: "Sotuv", city: "Toshkent", salary: "$800 - $1500", work_type: "To'liq stavka", company: "Billz", phone: "+998 99 234 22 33", experience: "2 yil", image_url: DEFAULT_IMAGE, description: "Do'konlar uchun avtomatlashtirish dasturini sotish.", created_at: new Date() },
  { id: 31, title: "System Administrator", category: "IT va Dasturlash", city: "Toshkent", salary: "$750 - $1150", work_type: "To'liq stavka", company: "Akfa Group", phone: "+998 99 345 33 44", experience: "1-2 yil", image_url: DEFAULT_IMAGE, description: "Ofis kompyuterlari va lokal tarmoqni boshqarish.", created_at: new Date() },
  { id: 32, title: "Full-Stack Dasturchi (MERN)", category: "IT va Dasturlash", city: "Toshkent", salary: "$1400 - $2200", work_type: "Masofaviy", company: "Mohirdev", phone: "+998 99 456 44 55", experience: "2-3 yil", image_url: DEFAULT_IMAGE, description: "MongoDB, Express, React va Node.js da ta'lim platformasi yaratish.", created_at: new Date() }
];

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialJobs, null, 2), 'utf8');
}

function readJobs() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

app.get('/api/jobs', (req, res) => {
  res.json(readJobs());
});

app.post('/api/jobs', (req, res) => {
  const jobs = readJobs();
  const { title, category, city, salary, work_type, company, phone, experience, image_url, description } = req.body;
  const newJob = {
    id: jobs.length > 0 ? Math.max(...jobs.map(j => j.id)) + 1 : 1,
    title,
    category,
    city,
    salary,
    work_type,
    company,
    phone,
    experience,
    image_url: image_url && image_url.trim() !== '' ? image_url.trim() : DEFAULT_IMAGE,
    description,
    created_at: new Date()
  };
  jobs.unshift(newJob);
  fs.writeFileSync(DATA_FILE, JSON.stringify(jobs, null, 2), 'utf8');
  res.status(201).json(newJob);
});

app.delete('/api/jobs/:id', (req, res) => {
  const jobs = readJobs();
  const id = Number(req.params.id);
  const filtered = jobs.filter(j => j.id !== id);
  if (filtered.length === jobs.length) {
    return res.status(404).json({ error: "Bunday e'lon topilmadi" });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(filtered, null, 2), 'utf8');
  res.json({ message: "E'lon muvaffaqiyatli o'chirildi" });
});


// --- GMAIL VA PAROL BOSHQARUVI ---
const fs = require("fs");
const path = require("path");
const dns = require("dns");
const USERS_FILE = path.join(__dirname, "users.json");

function readUsers() {
  if (!fs.existsSync(USERS_FILE)) return {};
  try { return JSON.parse(fs.readFileSync(USERS_FILE, "utf8")); } catch { return {}; }
}
function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

app.post("/api/auth/login", (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const password = (req.body.password || "").trim();

  if (!email.endsWith("@gmail.com") || email.length < 11) {
    return res.status(400).json({ ok: false, message: "Faqat haqiqiy @gmail.com manzilini kiriting!" });
  }
  if (password.length < 6) {
    return res.status(400).json({ ok: false, message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak!" });
  }

  dns.resolveMx("gmail.com", (err) => {
    if (err) return res.status(500).json({ ok: false, message: "Gmail serveri bilan aloqa yo'q." });

    const users = readUsers();
    if (users[email]) {
      if (users[email].password !== password) {
        return res.status(401).json({ ok: false, message: "Ushbu Gmail uchun parol noto'g'ri! O'zingizning parolingizni kiriting." });
      }
      return res.json({ ok: true, email, isNew: false });
    } else {
      users[email] = { password, createdAt: new Date().toISOString(),
    expiresAt: Date.now() + 30 * 60 * 1000 };
      saveUsers(users);
      return res.json({ ok: true, email, isNew: true });
    }
  });
});

// --- RO'YXATDAN O'TISH VA VAQTINCHALIK LOGIN/PAROL ---
const REG_FILE = require("path").join(__dirname, "registered_users.json");
function readRegUsers() {
  const fs = require("fs");
  if (!fs.existsSync(REG_FILE)) return [];
  try { return JSON.parse(fs.readFileSync(REG_FILE, "utf8")); } catch { return []; }
}
function saveRegUsers(list) {
  require("fs").writeFileSync(REG_FILE, JSON.stringify(list, null, 2), "utf8");
}

app.post("/api/auth/register", (req, res) => {
  const { firstName, lastName, phone, email } = req.body || {};
  if (!firstName || !lastName || !phone || !email) {
    return res.status(400).json({ ok: false, message: "Barcha maydonlarni to'ldiring!" });
  }
  const cleanName = firstName.trim().toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const tempLogin = `${cleanName}_${randNum}`;
  const tempPassword = "TMP" + Math.random().toString(36).substring(2, 7).toUpperCase() + Math.floor(10 + Math.random() * 89);

  const list = readRegUsers();
  list.push({
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: phone.trim(),
    email: email.trim().toLowerCase(),
    login: tempLogin,
    password: tempPassword,
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + 30 * 60 * 1000
  });
  saveRegUsers(list);

  res.json({
    ok: true,
    login: tempLogin,
    password: tempPassword,
    fullName: `${firstName.trim()} ${lastName.trim()}`,
    notice: "DIQQAT! Ushbu login va parol VAQTINCHALIK berildi. Tizimga kirish uchun ularni hoziroq nusxalab oling!"
  });
});

app.post("/api/auth/temp-login", (req, res) => {
  const login = (req.body.login || "").trim();
  const password = (req.body.password || "").trim();
  const list = readRegUsers();
  const found = list.find(u => u.login === login && u.password === password);
  if (!found) {
    return res.status(401).json({ ok: false, message: "Vaqtinchalik login yoki parol noto'g'ri!" });
  }
  if (found.expiresAt && Date.now() > found.expiresAt) { return res.status(401).json({ ok: false, message: "Vaqtinchalik parolning 30 daqiqalik muddati tugagan! Qaytadan ro'yxatdan o'ting." }); }`r`n  res.json({ ok: true, user: found });
});
app.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});



