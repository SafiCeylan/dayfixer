// ============================================================
//  DayFixer — Professional Daily Tracker App
// ============================================================

// ============ STORAGE ============
const DB = {
    get(key, fallback) {
        try { const v = localStorage.getItem('dayfixer_' + key); return v ? JSON.parse(v) : fallback; }
        catch { return fallback; }
    },
    set(key, val) { localStorage.setItem('dayfixer_' + key, JSON.stringify(val)); }
};

// ============ DEFAULT CONFIG ============
const DEFAULT_GOALS = {
    ders:    { label: 'Ders',       hedef: 3, icon: '📚', color: '#818cf8', gradient: 'linear-gradient(135deg,#818cf8,#6366f1)', agirlik: 30 },
    spor:    { label: 'Spor',       hedef: 1, icon: '💪', color: '#22c55e', gradient: 'linear-gradient(135deg,#22c55e,#16a34a)', agirlik: 25 },
    uyku:    { label: 'Uyku',       hedef: 8, icon: '😴', color: '#a78bfa', gradient: 'linear-gradient(135deg,#a78bfa,#8b5cf6)', agirlik: 20 },
    bos:     { label: 'Boş Zaman',  hedef: 0, icon: '🎮', color: '#eab308', gradient: 'linear-gradient(135deg,#eab308,#ca8a04)', agirlik: 0 },
    linkedin_gonderi: { label: 'LinkedIn Gönderi', hedef: 4, icon: '📝', color: '#0ea5e9', gradient: 'linear-gradient(135deg,#0ea5e9,#0284c7)', agirlik: 15, haftalik: true },
    linkedin_yazi:    { label: 'LinkedIn Yazı',    hedef: 3, icon: '✍️', color: '#06b6d4', gradient: 'linear-gradient(135deg,#06b6d4,#0891b2)', agirlik: 10, haftalik: true },
};

// ============ STATE ============
let goals = DB.get('goals', DEFAULT_GOALS);
let days  = DB.get('days', {});
let weeks = DB.get('weeks', {});
let currentTab = 'dashboard';
let raporForm = {};
let linkedinForm = null;
let ayarForm = null;

// ============ UTILITY FUNCTIONS ============
const pad = n => String(n).padStart(2, '0');
const dateStr = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => dateStr(new Date());
const fmtDate = s => { const d = new Date(s); return `${d.getDate()}/${d.getMonth()+1}`; };
const gunAdi = s => ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'][new Date(s).getDay()];
const gunAdiFull = s => ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'][new Date(s).getDay()];

function weekStart(s) {
    const d = new Date(s);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return dateStr(d);
}

function lastNDays(n) {
    const r = [];
    for (let i = n - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        r.push(dateStr(d));
    }
    return r;
}

const gunlukGoals = () => Object.entries(goals).filter(([k, v]) => !v.haftalik);
const skorluGoals = () => Object.entries(goals).filter(([k, v]) => !v.haftalik && v.agirlik > 0);
const haftalikGoals = () => Object.entries(goals).filter(([k, v]) => v.haftalik);

// ============ SCORE CALCULATION ============
function calcScore(dayData) {
    if (!dayData || !dayData.rapor_girildi) return null;
    let totalScore = 0, totalWeight = 0;
    for (const [k, g] of skorluGoals()) {
        const val = dayData[k] || 0;
        const ratio = g.hedef > 0 ? Math.min(val / g.hedef, 1.5) : 1;
        totalScore += ratio * g.agirlik;
        totalWeight += g.agirlik;
    }
    return totalWeight === 0 ? 100 : Math.round((totalScore / totalWeight) * 100);
}

function getBadge(score) {
    if (score === null) return { emoji: '⏳', text: 'Rapor Bekleniyor', cls: 'gray' };
    if (score >= 90)    return { emoji: '🔥', text: 'Mükemmel!',       cls: 'green' };
    if (score >= 80)    return { emoji: '✅', text: 'Başarılı',        cls: 'green' };
    if (score >= 65)    return { emoji: '👍', text: 'İyi Gidiyor',     cls: 'green' };
    if (score >= 50)    return { emoji: '⚠️', text: 'Ortalama',        cls: 'yellow' };
    if (score >= 30)    return { emoji: '🦥', text: 'Tembel Gün',      cls: 'yellow' };
    return                     { emoji: '💀', text: 'Başarısız',        cls: 'red' };
}

function scoreColor(score) {
    if (score === null) return '#475569';
    if (score >= 80) return '#22c55e';
    if (score >= 50) return '#eab308';
    return '#ef4444';
}

function getStreak() {
    let streak = 0;
    const d = new Date(today());
    while (true) {
        const ds = dateStr(d);
        const sc = calcScore(days[ds]);
        if (sc !== null && sc >= 80) { streak++; d.setDate(d.getDate() - 1); }
        else break;
    }
    return streak;
}

// ============ UI HELPERS ============
function toast(msg, type = 'success') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}

function confetti() {
    const colors = ['#818cf8','#a78bfa','#6366f1','#22c55e','#f97316','#eab308','#ec4899'];
    for (let i = 0; i < 40; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        piece.style.left = Math.random() * 100 + 'vw';
        piece.style.top = '-10px';
        piece.style.background = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = Math.random() * 0.8 + 's';
        piece.style.animationDuration = (2 + Math.random()) + 's';
        piece.style.width = (6 + Math.random() * 8) + 'px';
        piece.style.height = (6 + Math.random() * 8) + 'px';
        piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
        document.body.appendChild(piece);
        setTimeout(() => piece.remove(), 3500);
    }
}

function pbar(val, max, color, big = false) {
    const pct = max > 0 ? Math.min((val / max) * 100, 100) : 0;
    return `<div class="pbar ${big ? 'pbar-lg' : ''}"><div class="pbar-fill" style="width:${pct}%;background:${color}"></div></div>`;
}

function circularProgress(value, max, size, strokeWidth, color) {
    const pct = max > 0 ? Math.min(value / max, 1) : 0;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - pct);
    return `
        <div class="circular-wrap">
            <svg width="${size}" height="${size}">
                <circle cx="${size/2}" cy="${size/2}" r="${radius}" stroke="rgba(30,41,59,0.8)" stroke-width="${strokeWidth}" fill="none"/>
                <circle cx="${size/2}" cy="${size/2}" r="${radius}" stroke="${color}" stroke-width="${strokeWidth}" fill="none"
                    stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
                    stroke-linecap="round" style="transition:stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)"/>
            </svg>
            <div class="center-text">
                <div class="num" style="color:${color}">${value !== null ? value : '—'}</div>
            </div>
        </div>`;
}

// ============ TAB SWITCHING ============
function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-' + tab).classList.add('active');
    render();
}

// ============ RENDER DISPATCHER ============
function render() {
    switch (currentTab) {
        case 'dashboard': renderDashboard(); break;
        case 'rapor':     renderRapor(); break;
        case 'hafta':     renderHafta(); break;
        case 'analiz':    renderAnaliz(); break;
        case 'ayarlar':   renderAyarlar(); break;
    }
}

// ============ DASHBOARD ============
function renderDashboard() {
    const t = today();
    const dd = days[t] || {};
    const score = calcScore(dd);
    const badge = getBadge(score);
    const streak = getStreak();

    const gk = gunlukGoals();
    const toplam = gk.reduce((s, [k]) => s + (dd[k] || 0), 0);
    const diger = Math.max(0, 24 - toplam);
    const dateDisplay = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    // 24h bar segments
    let bar24 = '';
    gk.forEach(([k, g]) => {
        const v = dd[k] || 0;
        if (v > 0) {
            const pct = (v / 24) * 100;
            bar24 += `<div class="bar24-seg" style="width:${pct}%;background:${g.gradient};min-width:${v > 0 ? '24px' : '0'}" title="${g.label}: ${v}s">
                ${pct > 8 ? g.icon : ''}<div class="tooltip">${g.label}: ${v} saat</div>
            </div>`;
        }
    });
    if (diger > 0 && toplam > 0) {
        bar24 += `<div class="bar24-seg" style="width:${(diger/24)*100}%;background:rgba(71,85,105,0.5)">${diger > 2 ? '⚙️' : ''}<div class="tooltip">Diğer: ${diger} saat</div></div>`;
    }
    if (toplam === 0) {
        bar24 = '<div class="bar24-seg" style="width:100%;background:rgba(30,41,59,0.5);color:#334155;font-size:12px;font-weight:500">Henüz veri girilmedi</div>';
    }

    let legend = gk.map(([k, g]) => `<div class="legend-item"><div class="legend-dot" style="background:${g.color}"></div>${g.label}</div>`).join('');
    legend += '<div class="legend-item"><div class="legend-dot" style="background:#475569"></div>Diğer</div>';

    // Category cards
    let cats = '';
    skorluGoals().forEach(([k, g], i) => {
        const v = dd[k] || 0;
        const ratio = g.hedef > 0 ? v / g.hedef : 1;
        let statusIcon, statusColor;
        if (!dd.rapor_girildi) { statusIcon = '⏳'; statusColor = '#475569'; }
        else if (ratio >= 1)   { statusIcon = '✅'; statusColor = '#22c55e'; }
        else if (ratio >= 0.6) { statusIcon = '⚠️'; statusColor = '#eab308'; }
        else                   { statusIcon = '❌'; statusColor = '#ef4444'; }

        cats += `
        <div class="card-sm" style="animation:slideInRight 0.3s ${i * 0.08}s both">
            <div class="cat-row">
                <div class="cat-left">
                    <div class="cat-icon" style="background:${g.gradient}">${g.icon}</div>
                    <div class="cat-info">
                        <div class="name">${g.label}</div>
                        <div class="meta">${dd.rapor_girildi ? v + 's / ' + g.hedef + 's' : 'Hedef: ' + g.hedef + ' saat'}</div>
                    </div>
                </div>
                <div class="cat-status">
                    <span class="status-icon">${statusIcon}</span>
                </div>
            </div>
            ${pbar(v, g.hedef, g.color)}
        </div>`;
    });

    const scoreClass = score !== null ? (score >= 80 ? 'green' : score >= 50 ? 'yellow' : 'red') : '';

    const el = document.getElementById('tab-dashboard');
    el.innerHTML = `
        <div class="dash-header">
            <!-- Top Row -->
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px">
                <div>
                    <div class="title">Bugün</div>
                    <div class="subtitle">${dateDisplay}</div>
                </div>
                <div style="text-align:right">
                    ${streak > 0 ? `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 12px;border-radius:99px;background:rgba(99,102,241,0.1);font-size:12px;font-weight:600;color:#a5b4fc">🔥 ${streak} gün seri</div>` : ''}
                </div>
            </div>
        </div>

        <div class="dash-left">
            <!-- Score Hero -->
            <div class="card card-glow score-hero ${score !== null && score < 50 ? 'shake' : ''}">
                <div style="font-size:48px;margin-bottom:4px">${badge.emoji}</div>
                <div class="score-number ${scoreClass}">${score !== null ? score : '—'}</div>
                <div class="score-badge ${badge.cls}">${badge.text}</div>
                ${score !== null ? `<div style="margin-top:16px;padding:0 20px">${pbar(score, 100, scoreColor(score), true)}</div>` : ''}
            </div>

            <!-- CTA Button -->
            <div>
                ${!dd.rapor_girildi
                    ? `<button class="btn btn-primary glow-pulse" onclick="switchTab('rapor')">📋 Günü Kapat — Rapor Gir</button>`
                    : `<button class="btn btn-secondary" onclick="switchTab('rapor')">✏️ Raporu Düzenle</button>`
                }
            </div>
        </div>

        <div class="dash-right">
            <!-- 24h Distribution -->
            <div class="card">
                <div class="section-title">24 Saat Dağılımı</div>
                <div class="bar24">${bar24}</div>
                <div class="legend">${legend}</div>
            </div>

            <!-- Category Details -->
            <div class="section-title" style="margin-top:10px">Kategori Detayları</div>
            ${cats}
        </div>
    `;
}

// ============ RAPOR ============
function initRaporForm() {
    const dd = days[today()] || {};
    raporForm = {};
    gunlukGoals().forEach(([k]) => { raporForm[k] = dd[k] || 0; });
}

function renderRapor() {
    if (Object.keys(raporForm).length === 0) initRaporForm();
    const dateDisplay = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
    const toplam = Object.values(raporForm).reduce((s, v) => s + v, 0);
    const diger = 24 - toplam;
    const overLimit = toplam > 24;

    let rows = '';
    gunlukGoals().forEach(([k, g]) => {
        rows += `
        <div class="card-sm form-row">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
                <div class="cat-left">
                    <div class="cat-icon" style="background:${g.gradient}">${g.icon}</div>
                    <div class="cat-info">
                        <div class="name">${g.label}</div>
                        <div class="meta">Hedef: ${g.hedef} saat</div>
                    </div>
                </div>
            </div>
            <div class="form-controls">
                <input type="range" class="slider" min="0" max="24" step="0.5" value="${raporForm[k]}"
                    oninput="raporForm['${k}']=parseFloat(this.value);renderRapor()">
                <div class="stepper">
                    <button onclick="raporForm['${k}']=Math.max(0,raporForm['${k}']-0.5);renderRapor()">−</button>
                    <span class="val">${raporForm[k]}</span>
                    <button onclick="raporForm['${k}']=Math.min(24,raporForm['${k}']+0.5);renderRapor()">+</button>
                </div>
                <span class="unit">sa</span>
            </div>
        </div>`;
    });

    document.getElementById('tab-rapor').innerHTML = `
        <div class="title">Günlük Rapor</div>
        <div class="subtitle" style="margin-bottom:20px">${dateDisplay}</div>
        ${rows}
        <div class="card-sm" style="margin-top:6px">
            <div class="summary-row">
                <span class="lbl">Toplam giriş</span>
                <span style="font-weight:700;color:${overLimit ? '#f87171' : '#e2e8f0'}">${toplam} saat</span>
            </div>
            <div class="summary-row">
                <span class="lbl">Diğer (otomatik)</span>
                <span style="color:${diger < 0 ? '#f87171' : '#64748b'}">${Math.max(0, diger)} saat</span>
            </div>
            ${overLimit ? `<div class="error-msg">⚠️ Toplam 24 saati ${(toplam - 24).toFixed(1)} saat aşıyor!</div>` : ''}
        </div>
        <div style="margin-top:16px">
            <button class="btn btn-primary" ${overLimit ? 'disabled' : ''} onclick="saveRapor()">
                💾 Kaydet ve Skoru Gör
            </button>
        </div>
    `;
}

function saveRapor() {
    const toplam = Object.values(raporForm).reduce((s, v) => s + v, 0);
    if (toplam > 24) return;

    const entry = { ...raporForm, diger: Math.max(0, 24 - toplam), rapor_girildi: true };
    days[today()] = entry;
    DB.set('days', days);

    const score = calcScore(entry);
    raporForm = {};

    if (score >= 80) {
        confetti();
        toast('Harika! Bugün başarılı bir gün! 🔥', 'success');
    } else if (score >= 50) {
        toast('Fena değil, ama daha iyisini yapabilirsin! 💪', 'info');
    } else {
        toast('Bugün pek iyi gitmedi... Yarın telafi et! 🎯', 'error');
    }

    switchTab('dashboard');
}

// ============ HAFTA ============
function renderHafta() {
    const last7 = lastNDays(7);
    const ws = weekStart(today());
    const wd = weeks[ws] || {};

    if (!linkedinForm) {
        linkedinForm = { linkedin_gonderi: wd.linkedin_gonderi || 0, linkedin_yazi: wd.linkedin_yazi || 0 };
    }

    // Weekly average
    let tot = 0, cnt = 0;
    last7.forEach(d => { const s = calcScore(days[d]); if (s !== null) { tot += s; cnt++; } });
    const avg = cnt > 0 ? Math.round(tot / cnt) : null;

    // Heat map
    let heatCells = '';
    last7.forEach(d => {
        const sc = calcScore(days[d]);
        const bg = scoreColor(sc);
        const badge = getBadge(sc);
        heatCells += `
        <div class="heat-cell">
            <div class="heat-day">${gunAdi(d)}</div>
            <div class="heat-box" style="background:${bg}15;border-color:${bg}40">
                <span class="emoji">${badge.emoji}</span>
                <span class="sc" style="color:${bg}">${sc !== null ? sc : '—'}</span>
            </div>
            <div class="heat-date">${fmtDate(d)}</div>
        </div>`;
    });

    // Stats
    let ok = 0, mid = 0, fail = 0;
    last7.forEach(d => {
        const s = calcScore(days[d]);
        if (s === null) return;
        if (s >= 80) ok++;
        else if (s >= 50) mid++;
        else fail++;
    });

    // LinkedIn
    let liRows = '';
    haftalikGoals().forEach(([k, g]) => {
        liRows += `
        <div style="margin-bottom:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <div class="cat-left">
                    <div class="cat-icon" style="background:${g.gradient};width:36px;height:36px;border-radius:10px;font-size:16px">${g.icon}</div>
                    <div>
                        <div style="font-size:13px;font-weight:600">${g.label}</div>
                        <div style="font-size:11px;color:#475569">Hedef: ${g.hedef} / hafta</div>
                    </div>
                </div>
                <div class="stepper">
                    <button onclick="linkedinForm['${k}']=Math.max(0,linkedinForm['${k}']-1);renderHafta()">−</button>
                    <span class="val">${linkedinForm[k] || 0}</span>
                    <button onclick="linkedinForm['${k}']=(linkedinForm['${k}']||0)+1;renderHafta()">+</button>
                </div>
            </div>
            ${pbar(linkedinForm[k] || 0, g.hedef, g.color)}
        </div>`;
    });

    document.getElementById('tab-hafta').innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px">
            <div>
                <div class="title">Hafta</div>
                <div class="subtitle">Son 7 günlük performans</div>
            </div>
            ${avg !== null ? `
            <div style="text-align:center">
                ${circularProgress(avg, 100, 64, 5, scoreColor(avg))}
                <div style="font-size:10px;color:#475569;margin-top:4px;font-weight:600">ORTALAMA</div>
            </div>` : ''}
        </div>

        <div class="card">
            <div class="section-title">Isı Haritası</div>
            <div class="heat-grid">${heatCells}</div>
        </div>

        <div class="card">
            <div class="section-title">Skor Trendi</div>
            <div class="chart-container"><canvas id="chart-hafta-bar"></canvas></div>
        </div>

        <div class="card">
            <div class="section-title">Haftalık Özet</div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="emoji">✅</div>
                    <div class="num" style="color:#22c55e">${ok}</div>
                    <div class="label">Başarılı</div>
                </div>
                <div class="stat-card">
                    <div class="emoji">⚠️</div>
                    <div class="num" style="color:#eab308">${mid}</div>
                    <div class="label">Orta</div>
                </div>
                <div class="stat-card">
                    <div class="emoji">❌</div>
                    <div class="num" style="color:#ef4444">${fail}</div>
                    <div class="label">Başarısız</div>
                </div>
            </div>
        </div>

        <div class="card">
            <div class="section-title">LinkedIn Takip</div>
            ${liRows}
            <button class="btn btn-accent-soft" onclick="saveLinkedin()">💾 Kaydet</button>
        </div>
    `;

    // Draw bar chart
    setTimeout(() => {
        drawBarChart('chart-hafta-bar',
            last7.map(d => gunAdi(d)),
            last7.map(d => calcScore(days[d]) || 0),
            last7.map(d => scoreColor(calcScore(days[d])))
        );
    }, 60);
}

function saveLinkedin() {
    const ws = weekStart(today());
    weeks[ws] = { ...(weeks[ws] || {}), ...linkedinForm };
    DB.set('weeks', weeks);
    toast('LinkedIn verileri kaydedildi!', 'success');
}

// ============ ANALİZ ============
function renderAnaliz() {
    const last28 = lastNDays(28);
    const streak = getStreak();

    const scored = last28.map(d => ({ d, s: calcScore(days[d]) })).filter(x => x.s !== null);
    const best  = scored.length ? scored.reduce((a, b) => a.s > b.s ? a : b) : null;
    const worst = scored.length ? scored.reduce((a, b) => a.s < b.s ? a : b) : null;

    // Average per category over last 28 days (only days with data)
    let catAvgs = '';
    skorluGoals().forEach(([k, g]) => {
        const vals = last28.map(d => days[d] && days[d].rapor_girildi ? (days[d][k] || 0) : null).filter(v => v !== null);
        const avg = vals.length > 0 ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '—';
        const pct = g.hedef > 0 && avg !== '—' ? Math.min((avg / g.hedef) * 100, 100) : 0;
        catAvgs += `
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
            <div class="cat-icon" style="background:${g.gradient};width:36px;height:36px;border-radius:10px;font-size:16px;flex-shrink:0">${g.icon}</div>
            <div style="flex:1">
                <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                    <span style="font-size:12px;font-weight:600">${g.label}</span>
                    <span style="font-size:12px;color:#64748b">${avg}s / ${g.hedef}s ort.</span>
                </div>
                ${pbar(parseFloat(avg) || 0, g.hedef, g.color)}
            </div>
        </div>`;
    });

    document.getElementById('tab-analiz').innerHTML = `
        <div class="title" style="margin-bottom:20px">Analiz</div>

        <div class="card card-glow streak-glow streak-box">
            <div class="streak-icon">${streak > 0 ? '🔥' : '❄️'}</div>
            <div class="streak-num">${streak}</div>
            <div class="streak-label">gün üst üste başarılı (80+)</div>
        </div>

        <div class="two-grid">
            <div class="card" style="text-align:center;margin-bottom:0;padding:20px">
                <div style="font-size:28px;margin-bottom:6px">🏆</div>
                <div style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px">En İyi Gün</div>
                ${best ? `
                    <div style="font-size:28px;font-weight:800;color:#22c55e;margin:4px 0">${best.s}</div>
                    <div style="font-size:11px;color:#475569">${fmtDate(best.d)} ${gunAdi(best.d)}</div>
                ` : '<div style="color:#334155;font-size:13px;margin-top:8px">Veri yok</div>'}
            </div>
            <div class="card" style="text-align:center;margin-bottom:0;padding:20px">
                <div style="font-size:28px;margin-bottom:6px">📉</div>
                <div style="font-size:10px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:1px">En Kötü Gün</div>
                ${worst ? `
                    <div style="font-size:28px;font-weight:800;color:#ef4444;margin:4px 0">${worst.s}</div>
                    <div style="font-size:11px;color:#475569">${fmtDate(worst.d)} ${gunAdi(worst.d)}</div>
                ` : '<div style="color:#334155;font-size:13px;margin-top:8px">Veri yok</div>'}
            </div>
        </div>

        <div class="card">
            <div class="section-title">Kategori Ortalamaları — Son 28 Gün</div>
            ${catAvgs}
        </div>

        <div class="card">
            <div class="section-title">Skor Trendi — Son 4 Hafta</div>
            <div class="chart-container"><canvas id="chart-skor-line"></canvas></div>
        </div>

        <div class="card">
            <div class="section-title">Kategori Trendi</div>
            <div class="chart-container"><canvas id="chart-kat-line"></canvas></div>
            <div class="legend" style="margin-top:12px">
                ${skorluGoals().map(([k, g]) => `<div class="legend-item"><div class="legend-dot" style="background:${g.color};border-radius:2px;width:12px;height:3px"></div>${g.label}</div>`).join('')}
            </div>
        </div>
    `;

    setTimeout(() => {
        const labels = last28.map(d => fmtDate(d));
        const scores = last28.map(d => calcScore(days[d]) || 0);
        drawLineChart('chart-skor-line', labels, [{ data: scores, color: '#818cf8', label: 'Skor' }], 100);

        const datasets = skorluGoals().map(([k, g]) => ({
            data: last28.map(d => (days[d] && days[d][k]) || 0),
            color: g.color,
            label: g.label
        }));
        const maxV = Math.max(12, ...datasets.flatMap(ds => ds.data));
        drawLineChart('chart-kat-line', labels, datasets, maxV);
    }, 60);
}

// ============ AYARLAR ============
function renderAyarlar() {
    if (!ayarForm) ayarForm = JSON.parse(JSON.stringify(goals));

    let gunlukRows = '', haftalikRows = '', agirlikRows = '';

    Object.entries(ayarForm).filter(([k, v]) => !v.haftalik).forEach(([k, g]) => {
        gunlukRows += `
        <div class="card-sm">
            <div style="display:flex;align-items:center;justify-content:space-between">
                <div class="cat-left">
                    <div class="cat-icon" style="background:${g.gradient};width:36px;height:36px;border-radius:10px;font-size:16px">${g.icon}</div>
                    <span style="font-weight:600;font-size:14px">${g.label}</span>
                </div>
                <div style="display:flex;align-items:center;">
                    <div class="stepper">
                        <button onclick="ayarForm['${k}'].hedef=Math.max(0,ayarForm['${k}'].hedef-0.5);renderAyarlar()">−</button>
                        <span class="val">${g.hedef}</span>
                        <button onclick="ayarForm['${k}'].hedef=Math.min(24,ayarForm['${k}'].hedef+0.5);renderAyarlar()">+</button>
                    </div>
                    <button class="btn-del" onclick="deleteGoal('${k}')" title="Sil">🗑️</button>
                </div>
            </div>
        </div>`;
    });

    Object.entries(ayarForm).filter(([k, v]) => v.haftalik).forEach(([k, g]) => {
        haftalikRows += `
        <div class="card-sm">
            <div style="display:flex;align-items:center;justify-content:space-between">
                <div class="cat-left">
                    <div class="cat-icon" style="background:${g.gradient};width:36px;height:36px;border-radius:10px;font-size:16px">${g.icon}</div>
                    <span style="font-weight:600;font-size:14px">${g.label}</span>
                </div>
                <div style="display:flex;align-items:center;">
                    <div class="stepper">
                        <button onclick="ayarForm['${k}'].hedef=Math.max(0,ayarForm['${k}'].hedef-1);renderAyarlar()">−</button>
                        <span class="val">${g.hedef}</span>
                        <button onclick="ayarForm['${k}'].hedef=ayarForm['${k}'].hedef+1;renderAyarlar()">+</button>
                    </div>
                    <button class="btn-del" onclick="deleteGoal('${k}')" title="Sil">🗑️</button>
                </div>
            </div>
        </div>`;
    });

    Object.entries(ayarForm).forEach(([k, g]) => {
        agirlikRows += `
        <div class="card-sm">
            <div style="display:flex;align-items:center;justify-content:space-between">
                <div class="cat-left">
                    <span style="font-size:16px">${g.icon}</span>
                    <span style="font-size:13px;font-weight:500">${g.label}</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px">
                    <input type="range" min="0" max="50" step="5" value="${g.agirlik}" class="slider" style="width:100px"
                        oninput="ayarForm['${k}'].agirlik=parseInt(this.value);renderAyarlar()">
                    <span style="font-size:14px;font-weight:700;color:#818cf8;width:28px;text-align:right">${g.agirlik}</span>
                </div>
            </div>
        </div>`;
    });

    // Data management
    const totalDays = Object.keys(days).length;
    const totalWeeks = Object.keys(weeks).length;

    document.getElementById('tab-ayarlar').innerHTML = `
        <div class="title" style="margin-bottom:20px">Ayarlar</div>

        <div class="section-title">Günlük Hedefler (saat)</div>
        ${gunlukRows}

        <div class="section-title" style="margin-top:20px">Haftalık Hedefler (adet)</div>
        ${haftalikRows}

        <div class="section-title" style="margin-top:20px">Skor Ağırlıkları</div>
        ${agirlikRows}

        <div class="btn-row">
            <button class="btn btn-primary" onclick="saveAyarlar()">💾 Kaydet</button>
            <button class="btn btn-secondary btn-icon" onclick="resetAyarlar()">🔄</button>
        </div>

        <div class="divider"></div>

        <div class="section-title">✨ Yeni Görev Ekle</div>
        <div class="card" style="padding:20px; border-radius:20px; margin-bottom:20px;">
            <div style="display:flex; gap:10px; margin-bottom:12px;">
                <input type="text" id="newGoalAd" placeholder="Görev (Kitap Oku vb.)" class="form-input" style="flex:1">
                <input type="text" id="newGoalIcon" placeholder="Emoji 📚" class="form-input" style="width:85px; text-align:center;">
            </div>
            <div style="display:flex; gap:10px; margin-bottom:12px;">
                <select id="newGoalTip" class="form-input" style="flex:1">
                    <option value="gunluk">Günlük (Saat)</option>
                    <option value="haftalik">Haftalık (Adet)</option>
                </select>
                <input type="number" id="newGoalHedef" placeholder="Hedef" class="form-input" style="width:80px;" value="1">
            </div>
            <div style="display:flex; gap:10px; margin-bottom:12px; align-items:center;">
                <span style="font-size:12px; color:#94a3b8; width:60px;">Ağırlık:</span>
                <input type="range" id="newGoalAgirlik" min="0" max="50" step="5" value="15" class="slider" style="flex:1" oninput="document.getElementById('agirlikVal').innerText=this.value">
                <span id="agirlikVal" style="font-weight:800; color:#818cf8; width:28px; text-align:right" class="font-display">15</span>
            </div>
            <div style="display:flex; gap:12px; margin-bottom:16px; flex-wrap:wrap; justify-content:center;">
                <label class="color-radio" style="--c:#818cf8"><input type="radio" name="newGoalColor" value="#818cf8|linear-gradient(135deg,#818cf8,#6366f1)" checked></label>
                <label class="color-radio" style="--c:#22c55e"><input type="radio" name="newGoalColor" value="#22c55e|linear-gradient(135deg,#22c55e,#16a34a)"></label>
                <label class="color-radio" style="--c:#a78bfa"><input type="radio" name="newGoalColor" value="#a78bfa|linear-gradient(135deg,#a78bfa,#8b5cf6)"></label>
                <label class="color-radio" style="--c:#f97316"><input type="radio" name="newGoalColor" value="#f97316|linear-gradient(135deg,#f97316,#ea580c)"></label>
                <label class="color-radio" style="--c:#0ea5e9"><input type="radio" name="newGoalColor" value="#0ea5e9|linear-gradient(135deg,#0ea5e9,#0284c7)"></label>
                <label class="color-radio" style="--c:#ec4899"><input type="radio" name="newGoalColor" value="#ec4899|linear-gradient(135deg,#ec4899,#db2777)"></label>
            </div>
            <button class="btn btn-accent-soft" style="padding:14px" onclick="addNewGoal()">➕ Yeni Görev Ekle</button>
        </div>

        <div class="divider"></div>

        <div class="section-title">Veri Yönetimi</div>
        <div class="card-sm" style="display:flex;justify-content:space-between;align-items:center">
            <div>
                <div style="font-size:13px;font-weight:600">Kayıtlı Veri</div>
                <div style="font-size:11px;color:#475569">${totalDays} gün, ${totalWeeks} hafta</div>
            </div>
            <button class="btn btn-secondary" style="width:auto;padding:8px 16px;font-size:12px" onclick="exportData()">📤 Dışa Aktar</button>
        </div>
        <div class="card-sm" style="display:flex;justify-content:space-between;align-items:center">
            <div>
                <div style="font-size:13px;font-weight:600">Veri İçe Aktar</div>
                <div style="font-size:11px;color:#475569">JSON dosyasından yükle</div>
            </div>
            <label class="btn btn-secondary" style="width:auto;padding:8px 16px;font-size:12px;cursor:pointer">
                📥 Yükle
                <input type="file" accept=".json" style="display:none" onchange="importData(event)">
            </label>
        </div>
        <button class="btn btn-secondary" style="margin-top:10px;color:#f87171;border-color:rgba(239,68,68,0.2)" onclick="clearAllData()">
            🗑️ Tüm Verileri Sil
        </button>
    `;
}

function addNewGoal() {
    const label = document.getElementById('newGoalAd').value.trim();
    const icon = document.getElementById('newGoalIcon').value.trim();
    if (!label || !icon) return toast('Lütfen isim ve emoji girin', 'error');

    const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Date.now();
    const tip = document.getElementById('newGoalTip').value;
    const hedef = parseFloat(document.getElementById('newGoalHedef').value) || 1;
    const agirlik = parseInt(document.getElementById('newGoalAgirlik').value) || 10;
    const colorVal = document.querySelector('input[name="newGoalColor"]:checked').value;
    const [color, gradient] = colorVal.split('|');

    ayarForm[key] = { label, icon, hedef, agirlik, color, gradient, haftalik: tip === 'haftalik' };
    saveAyarlar(); // Auto save
    render();
    toast('Görev listeye eklendi! ✨', 'success');
}

function deleteGoal(k) {
    if (confirm('Bu görevi silmek istediğinize emin misiniz?')) {
        delete ayarForm[k];
        saveAyarlar(); // Auto save
        render();
        toast('Görev silindi.', 'info');
    }
}

function saveAyarlar() {
    goals = JSON.parse(JSON.stringify(ayarForm));
    DB.set('goals', goals);
    toast('Ayarlar kaydedildi! ✨', 'success');
}

function resetAyarlar() {
    ayarForm = JSON.parse(JSON.stringify(DEFAULT_GOALS));
    renderAyarlar();
    toast('Varsayılan ayarlara sıfırlandı', 'info');
}

function exportData() {
    const data = { goals, days, weeks, exportDate: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayfixer-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Veriler dışa aktarıldı! 📤', 'success');
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.goals) { goals = data.goals; DB.set('goals', goals); }
            if (data.days)  { days = data.days;   DB.set('days', days); }
            if (data.weeks) { weeks = data.weeks;  DB.set('weeks', weeks); }
            ayarForm = null;
            toast('Veriler başarıyla içe aktarıldı! 📥', 'success');
            render();
        } catch {
            toast('Geçersiz dosya formatı!', 'error');
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm('Tüm veriler silinecek! Emin misin?')) {
        days = {};  DB.set('days', {});
        weeks = {}; DB.set('weeks', {});
        linkedinForm = null;
        raporForm = {};
        toast('Tüm veriler silindi', 'info');
        render();
    }
}

// ============ CANVAS CHART HELPERS ============
function getChartDimensions(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const parent = canvas.parentElement;
    const w = parent.clientWidth;
    const h = 180;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);
    return { canvas, ctx, w, h, padding: { top: 12, right: 12, bottom: 32, left: 38 } };
}

function drawGrid(ctx, w, h, padding, maxVal, steps = 4) {
    const cw = w - padding.left - padding.right;
    const ch = h - padding.top - padding.bottom;

    for (let i = 0; i <= steps; i++) {
        const y = padding.top + ch - (ch / steps) * i;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(99,102,241,0.06)';
        ctx.lineWidth = 1;
        ctx.moveTo(padding.left, y);
        ctx.lineTo(w - padding.right, y);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '500 10px Inter,system-ui,sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(Math.round(maxVal / steps * i), padding.left - 8, y + 3);
    }
    return { cw, ch };
}

function drawBarChart(id, labels, data, colors) {
    const dim = getChartDimensions(id);
    if (!dim) return;
    const { ctx, w, h, padding } = dim;
    const { cw, ch } = drawGrid(ctx, w, h, padding, 100);

    const gap = cw / labels.length;
    const barW = gap * 0.55;

    data.forEach((v, i) => {
        const x = padding.left + gap * i + (gap - barW) / 2;
        const barH = (v / 100) * ch;
        const y = padding.top + ch - barH;

        // Bar with rounded top
        const r = Math.min(8, barW / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + barW - r, y);
        ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
        ctx.lineTo(x + barW, padding.top + ch);
        ctx.lineTo(x, padding.top + ch);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();

        // Gradient fill
        const grad = ctx.createLinearGradient(x, y, x, padding.top + ch);
        grad.addColorStop(0, colors[i] || '#818cf8');
        grad.addColorStop(1, (colors[i] || '#818cf8') + '40');
        ctx.fillStyle = grad;
        ctx.fill();

        // Value on top
        if (v > 0) {
            ctx.fillStyle = colors[i] || '#818cf8';
            ctx.font = '700 10px Inter,system-ui,sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(v, x + barW / 2, y - 6);
        }

        // X label
        ctx.fillStyle = '#475569';
        ctx.font = '500 10px Inter,system-ui,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], padding.left + gap * i + gap / 2, h - padding.bottom + 18);
    });
}

function drawLineChart(id, labels, datasets, maxVal) {
    const dim = getChartDimensions(id);
    if (!dim) return;
    const { ctx, w, h, padding } = dim;
    const { cw, ch } = drawGrid(ctx, w, h, padding, maxVal);

    const step = cw / (labels.length - 1 || 1);

    // X labels
    ctx.fillStyle = '#334155';
    ctx.font = '500 9px Inter,system-ui,sans-serif';
    ctx.textAlign = 'center';
    labels.forEach((l, i) => {
        if (i % Math.ceil(labels.length / 7) === 0 || i === labels.length - 1) {
            ctx.fillText(l, padding.left + step * i, h - padding.bottom + 18);
        }
    });

    // Draw each dataset
    datasets.forEach(ds => {
        // Area fill
        ctx.beginPath();
        ds.data.forEach((v, i) => {
            const x = padding.left + step * i;
            const y = padding.top + ch - (v / maxVal) * ch;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.lineTo(padding.left + step * (ds.data.length - 1), padding.top + ch);
        ctx.lineTo(padding.left, padding.top + ch);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top + ch);
        grad.addColorStop(0, ds.color + '20');
        grad.addColorStop(1, ds.color + '02');
        ctx.fillStyle = grad;
        ctx.fill();

        // Line
        ctx.beginPath();
        ctx.strokeStyle = ds.color;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ds.data.forEach((v, i) => {
            const x = padding.left + step * i;
            const y = padding.top + ch - (v / maxVal) * ch;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Dots
        ds.data.forEach((v, i) => {
            const x = padding.left + step * i;
            const y = padding.top + ch - (v / maxVal) * ch;
            // Outer glow
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fillStyle = ds.color + '30';
            ctx.fill();
            // Inner dot
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = ds.color;
            ctx.fill();
        });
    });
}

// ============ INIT ============
document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// Initial render
render();
