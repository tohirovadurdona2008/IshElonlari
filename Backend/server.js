const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// PostgreSQL ulanishi
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'ish_elonlari_db',
    password: 'parol', // O'zingizning PostgreSQL parolingizni yozing
    port: 5432,
});

// Standart rasm (agar foydalanuvchi rasm havolasini kiritmasa)
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80';

// 1. Barcha ish e'lonlarini olish (qidiruv va filtr parametrlari bilan ham ishlaydi)
app.get('/api/jobs', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM jobs ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        console.error('Bazadan olishda xato:', err.message);
        res.status(500).json({ error: 'Serverda ichki xatolik yuz berdi' });
    }
});

// 2. Yangi ish e'lonini bazaga qo'shish
app.post('/api/jobs', async (req, res) => {
    try {
        const {
            title,
            category,
            city,
            salary,
            work_type,
            company,
            phone,
            experience,
            image_url,
            description
        } = req.body;

        // Majburiy maydonlarni tekshirish (Backend Validation)
        // if (!title  !category  !city  !salary  !company || !phone) {
        //     return res.status(400).json({ error: "Barcha majburiy maydonlar to'ldirilishi shart!" });
        // }

        const finalImage = image_url && image_url.trim() !== '' ? image_url.trim() : DEFAULT_IMAGE;

        const queryText =  `
            INSERT INTO jobs (title, category, city, salary, work_type, company, phone, experience, image_url, description)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *
        `;
        const values = [title, category, city, salary, work_type, company, phone, experience, finalImage, description];

        const newJob = await pool.query(queryText, values);
        res.status(201).json(newJob.rows[0]);
    } catch (err) {
        console.error('Saqlashda xato:', err.message);
        res.status(500).json({ error: "E'lonni saqlashda xatolik yuz berdi" });
    }
});

// 3. E'lonni ID bo'yicha o'chirish
app.delete('/api/jobs/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deleteOp = await pool.query('DELETE FROM jobs WHERE id = $1 RETURNING *', [id]);

        if (deleteOp.rowCount === 0) {
            return res.status(404).json({ error: "Bunday e'lon topilmadi" });
        }

        res.json({ message: "E'lon muvaffaqiyatli o'chirildi" });
    } catch (err) {
        console.error("O'chirishda xato:", err.message);
        res.status(500).json({ error: "E'lonni o'chirishda xatolik" });
    }
});

// app.listen(PORT, () => {
//     console.log(Server ishga tushdi: http://localhost:${PORT});
// });