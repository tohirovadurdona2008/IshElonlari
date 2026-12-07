const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'jobs.json');

const initialJobs = [
  { id: 1, title: "Frontend Dasturchi (React)", company: "EPAM Systems", location: "Toshkent", salary: "$1200 - $2000", type: "To'liq stavka", category: "IT va Dasturlash", description: "React.js va TypeScript bo'yicha tajribali mutaxassis kerak.", created_at: new Date() },
  { id: 2, title: "Backend Dasturchi (Node.js)", company: "Uzum Market", location: "Toshkent", salary: "$1500 - $2500", type: "To'liq stavka", category: "IT va Dasturlash", description: "Yuqori yuklamali tizimlar va PostgreSQL bilan ishlash.", created_at: new Date() },
  { id: 3, title: "UI/UX Dizayner", company: "Payme", location: "Toshkent", salary: "$900 - $1500", type: "Masofaviy", category: "Dizayn", description: "Figma dasturida mobil va veb interfeyslar yaratish.", created_at: new Date() },
  { id: 4, title: "SMM Mutaxassisi", company: "Click", location: "Samarqand", salary: "$500 - $800", type: "To'liq stavka", category: "Marketing", description: "Ijtimoiy tarmoqlarni yuritish va kontent reja tuzish.", created_at: new Date() },
  { id: 5, title: "Bosh Hisobchi", company: "Artel Electronics", location: "Toshkent", salary: "$1000 - $1400", type: "To'liq stavka", category: "Moliya", description: "1C dasturida ishlash va soliq hisobotlarini yuritish.", created_at: new Date() },
  { id: 6, title: "Python Dasturchi (Django)", company: "Click", location: "Toshkent", salary: "$1300 - $2200", type: "To'liq stavka", category: "IT va Dasturlash", description: "REST API va mikroservislar ishlab chiqish.", created_at: new Date() },
  { id: 7, title: "Ingliz tili o'qituvchisi (IELTS)", company: "Cambridge Learning", location: "Buxoro", salary: "$600 - $1100", type: "Qisman stavka", category: "Ta'lim", description: "IELTS 7.5+ sertifikatiga ega tajribali o'qituvchi.", created_at: new Date() },
  { id: 8, title: "Mobil Dasturchi (Flutter)", company: "MyTaxi", location: "Toshkent", salary: "$1400 - $2300", type: "To'liq stavka", category: "IT va Dasturlash", description: "Android va iOS uchun kross-platforma ilovalar yaratish.", created_at: new Date() },
  { id: 9, title: "Grafik Dizayner", company: "Korzinka", location: "Toshkent", salary: "$700 - $1100", type: "To'liq stavka", category: "Dizayn", description: "Adobe Photoshop va Illustrator dasturlarida reklama bannerlari tayyorlash.", created_at: new Date() },
  { id: 10, title: "Sotuv Menejeri", company: "Beeline Uzbekistan", location: "Farg'ona", salary: "$500 - $900", type: "To'liq stavka", category: "Sotuv", description: "Mijozlar bilan muzokaralar olib borish va shartnomalar tuzish.", created_at: new Date() },
  { id: 11, title: "DevOps Muhandisi", company: "Uzcard", location: "Toshkent", salary: "$1800 - $3000", type: "Masofaviy", category: "IT va Dasturlash", description: "Docker, Kubernetes va CI/CD jarayonlarini sozlash.", created_at: new Date() },
  { id: 12, title: "HR Menejer", company: "Humans", location: "Toshkent", salary: "$800 - $1300", type: "To'liq stavka", category: "Boshqaruv", description: "IT mutaxassislarni ishga qabul qilish va jamoani rivojlantirish.", created_at: new Date() },
  { id: 13, title: "QA Muhandis (Tester)", company: "EPAM Systems", location: "Samarqand", salary: "$800 - $1400", type: "Masofaviy", category: "IT va Dasturlash", description: "Veb va mobil ilovalarni avtomatlashtirilgan testdan o'tkazish.", created_at: new Date() },
  { id: 14, title: "Targetolog", company: "Texnomart", location: "Andijon", salary: "$600 - $1000", type: "Masofaviy", category: "Marketing", description: "Instagram va Facebook reklama kampaniyalarini sozlash.", created_at: new Date() },
  { id: 15, title: "Matematika o'qituvchisi", company: "Prezident Maktabi", location: "Namangan", salary: "$900 - $1500", type: "To'liq stavka", category: "Ta'lim", description: "Olimpiada masalalari va oliy matematika bo'yicha dars berish.", created_at: new Date() },
  { id: 16, title: "Data Analitik", company: "Uzum Bank", location: "Toshkent", salary: "$1300 - $2100", type: "To'liq stavka", category: "IT va Dasturlash", description: "SQL, Python va Power BI yordamida ma'lumotlarni tahlil qilish.", created_at: new Date() },
  { id: 17, title: "Kuryer (Avto bilan)", company: "Yandex Eats", location: "Toshkent", salary: "$500 - $900", type: "Erkin grafik", category: "Logistika", description: "Buyurtmalarni o'z vaqtida mijozlarga yetkazib berish.", created_at: new Date() },
  { id: 18, title: "Loyiha Menejeri (PM)", company: "IT Park", location: "Toshkent", salary: "$1200 - $1900", type: "To'liq stavka", category: "Boshqaruv", description: "Agile/Scrum metodologiyasi asosida IT loyihalarni boshqarish.", created_at: new Date() },
  { id: 19, title: "3D Vizualizator", company: "Golden House", location: "Toshkent", salary: "$1000 - $1600", type: "To'liq stavka", category: "Dizayn", description: "3ds Max va Corona Renderer dasturlarida interyer dizayni.", created_at: new Date() },
  { id: 20, title: "Moliyaviy Tahlilchi", company: "Kapitalbank", location: "Toshkent", salary: "$1100 - $1700", type: "To'liq stavka", category: "Moliya", description: "Kompaniya moliyaviy ko'rsatkichlarini prognoz qilish.", created_at: new Date() },
  { id: 21, title: "Java Backend Dasturchi", company: "Ipak Yo'li Banki", location: "Toshkent", salary: "$1600 - $2600", type: "To'liq stavka", category: "IT va Dasturlash", description: "Spring Boot va mikroservis arxitekturasi bo'yicha tajriba.", created_at: new Date() },
  { id: 22, title: "Kopirayter", company: "Najot Ta'lim", location: "Toshkent", salary: "$450 - $750", type: "Masofaviy", category: "Marketing", description: "Sotuvchi matnlar va maqolalar yozish.", created_at: new Date() },
  { id: 23, title: "Kiberxavfsizlik Mutaxassisi", company: "Uztelecom", location: "Toshkent", salary: "$1500 - $2400", type: "To'liq stavka", category: "IT va Dasturlash", description: "Tarmoq xavfsizligini ta'minlash va zaifliklarni aniqlash.", created_at: new Date() },
  { id: 24, title: "Call-markaz operatori", company: "Ucell", location: "Samarqand", salary: "$350 - $550", type: "To'liq stavka", category: "Sotuv", description: "Mijozlar murojaatlariga xushmuomalalik bilan javob berish.", created_at: new Date() },
  { id: 25, title: "PHP / Laravel Dasturchi", company: "Olx.uz", location: "Toshkent", salary: "$1100 - $1800", type: "To'liq stavka", category: "IT va Dasturlash", description: "Veb-saytning backend qismini qo'llab-quvvatlash.", created_at: new Date() },
  { id: 26, title: "Motion Dizayner", company: "MediaPark", location: "Toshkent", salary: "$850 - $1350", type: "To'liq stavka", category: "Dizayn", description: "After Effects dasturida reklama roliklari tayyorlash.", created_at: new Date() },
  { id: 27, title: "Logistika Koordinatori", company: "Asaxiy.uz", location: "Toshkent", salary: "$600 - $950", type: "To'liq stavka", category: "Logistika", description: "Viloyatlarga yuk yetkazib berish tizimini nazorat qilish.", created_at: new Date() },
  { id: 28, title: "iOS Dasturchi (Swift)", company: "Paynet", location: "Toshkent", salary: "$1500 - $2400", type: "To'liq stavka", category: "IT va Dasturlash", description: "To'lov tizimi uchun iOS ilovasini rivojlantirish.", created_at: new Date() },
  { id: 29, title: "SEO Mutaxassisi", company: "Avtoelon.uz", location: "Toshkent", salary: "$700 - $1200", type: "Masofaviy", category: "Marketing", description: "Saytni Google va Yandex qidiruv tizimlarida yuqoriga olib chiqish.", created_at: new Date() },
  { id: 30, title: "B2B Sotuv Menejeri", company: "Billz", location: "Toshkent", salary: "$800 - $1500", type: "To'liq stavka", category: "Sotuv", description: "Do'konlar uchun avtomatlashtirish dasturini sotish.", created_at: new Date() },
  { id: 31, title: "System Administrator", company: "Akfa Group", location: "Toshkent", salary: "$750 - $1150", type: "To'liq stavka", category: "IT va Dasturlash", description: "Ofis kompyuterlari va lokal tarmoqni boshqarish.", created_at: new Date() },
  { id: 32, title: "Full-Stack Dasturchi (MERN)", company: "Mohirdev", location: "Toshkent", salary: "$1400 - $2200", type: "Masofaviy", category: "IT va Dasturlash", description: "MongoDB, Express, React va Node.js da ta'lim platformasi yaratish.", created_at: new Date() }
];

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialJobs, null, 2), 'utf8');
}

function readJobs() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

app.get('/api/jobs', (req, res) => {
  const jobs = readJobs();
  res.json(jobs);
});

app.post('/api/jobs', (req, res) => {
  const jobs = readJobs();
  const newJob = {
    id: jobs.length > 0 ? Math.max(...jobs.map(j => j.id)) + 1 : 1,
    ...req.body,
    created_at: new Date()
  };
  jobs.unshift(newJob);
  fs.writeFileSync(DATA_FILE, JSON.stringify(jobs, null, 2), 'utf8');
  res.status(201).json(newJob);
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});