const API_URL = 'http://localhost:5000/api/jobs';
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80';

let allJobs = [];

// DOM elementlari
const jobsGrid = document.getElementById('jobsGrid');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const typeFilter = document.getElementById('typeFilter');
const resetBtn = document.getElementById('resetBtn');
const visibleCount = document.getElementById('visibleCount');
const totalCount = document.getElementById('totalCount');
const addJobForm = document.getElementById('addJobForm');

// Modal elementlari
const jobModal = document.getElementById('jobModal');
const modalBody = document.getElementById('modalBody');
const closeModalBtn = document.querySelector('.close-modal');

// 1. Backend'dan barcha e'lonlarni yuklash
async function fetchJobs() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Serverdan javob olinmadi');
        allJobs = await response.json();
        applyFilters();
    } catch (error) {
        console.error('Xatolik:', error);
        jobsGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 30px; background: #fff; border-radius: 10px; color: #dc2626;">
                <h3>Serverga ulanib bo'lmadi!</h3>
                <p style="margin-top: 8px; color: #475569;">Terminalda <b>Backend</b> papkasida <code>node server.js</code> ishlab turganini tekshiring.</p>
            </div>
        `;
    }
}

// 2. Kartochkalarni ekranga chizish
function renderJobs(jobs) {
    visibleCount.textContent = jobs.length;
    totalCount.textContent = allJobs.length;

    if (jobs.length === 0) {
        jobsGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 30px; background: #fff; border-radius: 10px; color: #64748b;">
                Hech qanday mos vakansiya topilmadi.
            </div>
        `;
        return;
    }

    jobsGrid.innerHTML = jobs.map(job => {
        const imageSrc = job.image_url && job.image_url.trim() !== '' ? job.image_url : DEFAULT_IMAGE;
        const phoneClean = (job.phone || '').replace(/\s+/g, '');

        return `
            <article class="job-card">
                <div class="card-image-wrapper">
                    <img src="${imageSrc}" alt="${job.title}" onerror="this.src='${DEFAULT_IMAGE}'">
                    <button class="delete-icon" title="E'lonni o'chirish" onclick="deleteJob(${job.id})">&times;</button>
                </div>
                <div class="card-body">
                    <div class="card-tags">
                        <span class="badge-category">${job.category || 'Umumiy'}</span>
                        <span class="city-label">${job.city || job.location || 'O\'zbekiston'}</span>
                    </div>
                    <div class="job-salary">${job.salary || 'Kelishiladi'}</div>
                    <h3 class="job-title" onclick="openJobModal(${job.id})">${job.title}</h3>
                    <div class="job-specs">${job.work_type || job.type || "To'liq stavka"} • ${job.experience || 'Tajribasiz'}</div>
                    <div class="job-company">🏢 ${job.company || 'Kompaniya'}</div>
                    <a href="tel:${phoneClean}" class="btn-call">📞 Qo'ng'iroq qilish<br>${job.phone || '+998 90 000 00 00'}</a>
                </div>
            </article>
        `;
    }).join('');
}

// 3. Qidiruv va Filtrlash
function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;
    const selectedType = typeFilter.value;

    const filtered = allJobs.filter(job => {
        const title = (job.title || '').toLowerCase();
        const company = (job.company || '').toLowerCase();
        const city = (job.city || job.location || '').toLowerCase();
        const category = job.category || '';
        const workType = job.work_type || job.type || '';

        const matchesSearch =
            title.includes(searchTerm) ||
            company.includes(searchTerm) ||
            city.includes(searchTerm);

        const matchesCategory =
            !selectedCategory ||
            category === selectedCategory ||
            selectedCategory.startsWith(category);

        const matchesType =
            !selectedType ||
            workType === selectedType ||
            (selectedType.includes('Masofaviy') && workType.includes('Masofaviy')) ||
            (selectedType.includes('Yarim') && (workType.includes('Yarim') || workType.includes('Qisman')));

        return matchesSearch && matchesCategory && matchesType;
    });

    renderJobs(filtered);
}

// 4. Yangi e'lon qo'shish (POST)
addJobForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const newJobData = {
        title: document.getElementById('title').value.trim(),
        category: document.getElementById('category').value,
        city: document.getElementById('city').value.trim(),
        salary: document.getElementById('salary').value.trim(),
        work_type: document.getElementById('work_type').value,
        company: document.getElementById('company').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        experience: document.getElementById('experience').value.trim(),
        image_url: document.getElementById('image_url').value.trim(),
        description: document.getElementById('description').value.trim()
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newJobData)
        });

        if (!response.ok) throw new Error("Saqlashda xatolik");

        const createdJob = await response.json();
        allJobs.unshift(createdJob);
        addJobForm.reset();
        applyFilters();
        alert("Yangi ish e'loni muvaffaqiyatli qo'shildi!");
    } catch (error) {
        console.error(error);
        alert("E'lonni qo'shishda xatolik yuz berdi. Backend server yoniqligini tekshiring.");
    }
});

// 5. E'lonni o'chirish (DELETE)
async function deleteJob(id) {
    if (!confirm("Rostdan ham bu e'lonni o'chirmoqchimisiz?")) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (!response.ok) throw new Error("O'chirishda xatolik");

        allJobs = allJobs.filter(job => job.id !== id);
        applyFilters();
    } catch (error) {
        console.error(error);
        alert("E'lonni o'chirib bo'lmadi.");
    }
}

// 6. Batafsil ma'lumot oynasini (Modal) ochish
function openJobModal(id) {
    const job = allJobs.find(j => j.id === id);
    if (!job) return;

    const imageSrc = job.image_url && job.image_url.trim() !== '' ? job.image_url : DEFAULT_IMAGE;
    const phoneClean = (job.phone || '').replace(/\s+/g, '');

    modalBody.innerHTML = `
        <img src="${imageSrc}" alt="${job.title}" style="width:100%; height:200px; object-fit:cover; border-radius:8px; margin-bottom:15px;" onerror="this.src='${DEFAULT_IMAGE}'">
        <span class="badge-category">${job.category || 'Umumiy'}</span>
        <h2 style="margin: 10px 0 6px; color: #1e3a5f;">${job.title}</h2>
        <p style="font-size: 1.2rem; font-weight: 700; color: #1e293b; margin-bottom: 12px;">${job.salary}</p>
        <p style="margin-bottom: 6px;"><strong>Kompaniya:</strong> ${job.company}</p>
        <p style="margin-bottom: 6px;"><strong>Shahar:</strong> ${job.city || job.location}</p>
        <p style="margin-bottom: 6px;"><strong>Ish turi:</strong> ${job.work_type || job.type}</p>
        <p style="margin-bottom: 12px;"><strong>Talab etiladigan tajriba:</strong> ${job.experience || 'Ko\'rsatilmagan'}</p>
        <p style="background: #f8fafc; padding: 12px; border-radius: 6px; color: #334155; line-height: 1.5; margin-bottom: 16px;">${job.description || ''}</p>
        <a href="tel:${phoneClean}" class="btn-call">📞 Qo'ng'iroq qilish: ${job.phone || ''}</a>
    `;

    jobModal.style.display = 'flex';
}

// Modalni yopish hodisalari
closeModalBtn.addEventListener('click', () => {
    jobModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === jobModal) {
        jobModal.style.display = 'none';
    }
});

// Filtrlash hodisalari
searchInput.addEventListener('input', applyFilters);
categoryFilter.addEventListener('change', applyFilters);
typeFilter.addEventListener('change', applyFilters);

resetBtn.addEventListener('click', () => {
    searchInput.value = '';
    categoryFilter.value = '';
    typeFilter.value = '';
    applyFilters();
});

// Sahifa ochilganda ma'lumotlarni yuklash
fetchJobs();