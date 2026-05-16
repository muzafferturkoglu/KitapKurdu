const API_URL = '/api';

let allBooks = [];
let authMode = 'login'; // 'login' | 'register'

// Koyu / Açık Mod Değişimi
function changeTheme(theme) {
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        localStorage.setItem('theme', 'dark');
    } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('theme', 'light');
    }
}

// 1. UYGULAMA BAŞLATMA (Oturum ve Ayarlar)
function initApp() {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');
    const savedTheme = localStorage.getItem('theme') || 'light';
    
    // Tema yükle
    document.getElementById('themeSelector').value = savedTheme;
    changeTheme(savedTheme);
    
    // Tarihi formatla
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('dateDisplay').innerText = new Date().toLocaleDateString('tr-TR', options);

    if (token && username) {
        document.getElementById('authScreen').classList.remove('active');
        document.getElementById('appScreen').style.display = 'flex';
        
        document.getElementById('displayUsername').innerText = username;
        document.getElementById('settingUsername').value = username;
        document.getElementById('userAvatar').src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;
        
        fetchBooks();
    } else {
        document.getElementById('appScreen').style.display = 'none';
        document.getElementById('authScreen').classList.add('active');
    }
}

// 2. AUTH EKRANI GEÇİŞ
function switchAuthTab(mode) {
    authMode = mode;
    document.getElementById('authError').style.display = 'none';
    
    if (mode === 'login') {
        document.getElementById('tabLogin').classList.add('active');
        document.getElementById('tabRegister').classList.remove('active');
        document.getElementById('authBtnText').innerText = 'Giriş Yap';
    } else {
        document.getElementById('tabRegister').classList.add('active');
        document.getElementById('tabLogin').classList.remove('active');
        document.getElementById('authBtnText').innerText = 'Kayıt Ol';
    }
}

// 3. AUTH İŞLEMİ
document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('authUsername').value;
    const password = document.getElementById('authPassword').value;
    const errorEl = document.getElementById('authError');
    const btnText = document.getElementById('authBtnText');
    
    errorEl.style.display = 'none';
    const originalText = btnText.innerText;
    btnText.innerText = 'Lütfen bekleyin...';

    const endpoint = authMode === 'login' ? '/login' : '/register';
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            if (authMode === 'register') {
                showToast('Kayıt başarılı! Lütfen giriş yapın.');
                switchAuthTab('login');
                document.getElementById('authPassword').value = '';
            } else {
                localStorage.setItem('token', data.token);
                localStorage.setItem('username', data.username);
                initApp();
                showToast(`Hoş geldiniz, ${data.username}!`);
            }
        } else {
            errorEl.innerText = data.error || 'Bir hata oluştu.';
            errorEl.style.display = 'block';
        }
    } catch (err) {
        errorEl.innerText = 'Sunucuya bağlanılamadı. Backend çalışıyor mu?';
        errorEl.style.display = 'block';
    } finally {
        btnText.innerText = originalText;
    }
});

// 4. ÇIKIŞ YAP
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    initApp();
    showToast('Başarıyla çıkış yapıldı.');
}

// =========================================================
// ANA UYGULAMA İŞLEVLERİ
// =========================================================

async function fetchWithAuth(url, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
    return fetch(url, { ...options, headers });
}

// Navigasyon
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        const tabId = item.getAttribute('data-tab');
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        
        if(tabId === 'dashboard' || tabId === 'library') {
            fetchBooks();
        }
    });
});

function showToast(message, isError = false) {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.style.background = isError ? 'var(--danger)' : 'var(--success)';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function getAvatarUrl(title) {
    return `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(title)}&backgroundColor=e2e8f0`;
}

// Kitap Ekleme (+ Yorum Özelliği)
document.getElementById('bookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Buluta Kaydediliyor...';
    btn.disabled = true;
    
    const book = {
        title: document.getElementById('title').value,
        author: document.getElementById('author').value,
        status: document.getElementById('status').value,
        rating: parseInt(document.getElementById('rating').value),
        comment: document.getElementById('comment').value // Yeni eklenen yorum alanı
    };

    try {
        const response = await fetchWithAuth(`${API_URL}/books`, {
            method: 'POST',
            body: JSON.stringify(book)
        });
        
        if (response.ok) {
            showToast('Eser başarıyla kütüphanenize eklendi.');
            e.target.reset();
            document.getElementById('ratingVal').innerText = '5';
            document.querySelector('.nav-item[data-tab="library"]').click();
        } else if (response.status === 401 || response.status === 403) {
            logout();
        } else {
            throw new Error('Server hatası');
        }
    } catch (error) {
        showToast('Bağlantı Hatası: Sunucuya ulaşılamadı.', true);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
});

// Kitapları Çekme
async function fetchBooks() {
    try {
        const response = await fetchWithAuth(`${API_URL}/books`);
        if (response.status === 401 || response.status === 403) {
            return logout();
        }
        allBooks = await response.json();
        updateDashboard(allBooks);
        renderLibrary(allBooks);
    } catch (error) {
        console.error('Fetch error:', error);
    }
}

// Kitap Silme
async function deleteBook(id) {
    if(!confirm('Bu kitabı silmek istediğinize emin misiniz?')) return;
    try {
        const response = await fetchWithAuth(`${API_URL}/books/${id}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Kitap silindi.');
            fetchBooks();
        }
    } catch (error) {
        showToast('Kitap silinemedi.', true);
    }
}

function updateDashboard(books) {
    const total = books.length;
    const read = books.filter(b => b.status === 'Okundu').length;
    const toRead = total - read;
    
    const ratedBooks = books.filter(b => b.status === 'Okundu' && b.rating);
    const avgRating = ratedBooks.length > 0 
        ? (ratedBooks.reduce((acc, curr) => acc + curr.rating, 0) / ratedBooks.length).toFixed(1)
        : '0.0';

    document.getElementById('statTotal').innerText = total;
    document.getElementById('statRead').innerText = read;
    document.getElementById('statToRead').innerText = toRead;
    document.getElementById('statAvgRating').innerText = avgRating;
}

// Kartları Render Et
function renderLibrary(books) {
    const grid = document.getElementById('libraryGrid');
    grid.innerHTML = '';

    if (books.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-box-open"></i>
                <h3>Kütüphaneniz Bomboş</h3>
                <p>Koleksiyona henüz hiçbir eser eklenmemiş.</p>
            </div>
        `;
        return;
    }

    books.forEach(book => {
        let stars = '';
        if (book.status === 'Okundu') {
            for(let i=0; i<book.rating; i++) stars += '⭐';
        }

        const badgeClass = book.status === 'Okundu' ? 'read' : 'toread';
        
        // Yorum alanı oluştur (Sadece yorum varsa render edilir)
        let commentHtml = '';
        if (book.comment && book.comment.trim() !== '') {
            commentHtml = `<div class="book-comment">"${book.comment}"</div>`;
        }
        
        const card = document.createElement('div');
        card.className = 'book-card';
        card.innerHTML = `
            <button class="btn-delete" onclick="deleteBook(${book.id})" title="Sil"><i class="fa-solid fa-trash"></i></button>
            <img src="${getAvatarUrl(book.title)}" class="book-cover" alt="Cover">
            <div class="book-details">
                <span class="status-badge ${badgeClass}"><i class="fa-solid ${book.status==='Okundu' ? 'fa-check' : 'fa-clock'}"></i> ${book.status}</span>
                <h3>${book.title}</h3>
                <p>${book.author}</p>
                <div class="book-rating-stars">${stars}</div>
                ${commentHtml}
            </div>
        `;
        grid.appendChild(card);
    });
}

// Filtreler
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        const filter = e.target.getAttribute('data-filter');
        let filteredBooks = allBooks;
        if (filter === 'read') filteredBooks = allBooks.filter(b => b.status === 'Okundu');
        if (filter === 'toread') filteredBooks = allBooks.filter(b => b.status === 'Okunacak');
        
        renderLibrary(filteredBooks);
    });
});

// Arama
document.getElementById('searchInput').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allBooks.filter(b => b.title.toLowerCase().includes(term) || b.author.toLowerCase().includes(term));
    if (!document.getElementById('library').classList.contains('active')) {
        document.querySelector('.nav-item[data-tab="library"]').click();
    }
    renderLibrary(filtered);
});

// Başlangıç
initApp();
