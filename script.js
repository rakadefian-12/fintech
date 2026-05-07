/* ============================================================
   FinTrack — Pure JavaScript Application
   Features: LocalStorage, Charts, CRUD, Export/Import, Themes
   ============================================================ */

'use strict';

/* ============================================================
   STATE & CONFIG
   ============================================================ */
const DEFAULT_CATEGORIES = [
  { id: 'c1', name: 'Gaji', type: 'income' },
  { id: 'c2', name: 'Freelance', type: 'income' },
  { id: 'c3', name: 'Investasi', type: 'income' },
  { id: 'c4', name: 'Bisnis', type: 'income' },
  { id: 'c5', name: 'Makanan', type: 'expense' },
  { id: 'c6', name: 'Transport', type: 'expense' },
  { id: 'c7', name: 'Belanja', type: 'expense' },
  { id: 'c8', name: 'Hiburan', type: 'expense' },
  { id: 'c9', name: 'Tagihan', type: 'expense' },
  { id: 'c10', name: 'Kesehatan', type: 'expense' },
  { id: 'c11', name: 'Pendidikan', type: 'expense' },
  { id: 'c12', name: 'Lainnya', type: 'expense' },
];

const CAT_COLORS = [
  '#00e5ff','#00f5a0','#ff4f7e','#ffb347','#a78bfa',
  '#fb7185','#34d399','#60a5fa','#fbbf24','#f472b6',
  '#4ade80','#818cf8',
];

let state = {
  transactions: [],
  savings: [],
  categories: [],
  theme: 'dark',
  username: '',
  currentPage: 'dashboard',
  editingId: null,
  confirmCallback: null,
  savingEditingId: null,
  selectedEmoji: '🎯',
  selectedType: 'income', // for modal form
};

/* ============================================================
   LOCAL STORAGE
   ============================================================ */
function loadData() {
  try {
    state.transactions = JSON.parse(localStorage.getItem('ft_transactions') || '[]');
    state.savings      = JSON.parse(localStorage.getItem('ft_savings') || '[]');
    state.categories   = JSON.parse(localStorage.getItem('ft_categories') || 'null') || DEFAULT_CATEGORIES;
    state.theme        = localStorage.getItem('ft_theme') || 'dark';
    state.username     = localStorage.getItem('ft_username') || '';
  } catch(e) {
    console.error('Load error:', e);
  }
}

function saveData() {
  localStorage.setItem('ft_transactions', JSON.stringify(state.transactions));
  localStorage.setItem('ft_savings',      JSON.stringify(state.savings));
  localStorage.setItem('ft_categories',   JSON.stringify(state.categories));
  localStorage.setItem('ft_theme',        state.theme);
  localStorage.setItem('ft_username',     state.username);
}

/* ============================================================
   UTILS
   ============================================================ */
function formatRp(n) {
  return 'Rp ' + Math.abs(n).toLocaleString('id-ID');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' });
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function getCategoryName(catId) {
  const c = state.categories.find(x => x.id === catId);
  return c ? c.name : 'Lainnya';
}

function getCategoryColor(catId) {
  const idx = state.categories.findIndex(x => x.id === catId);
  return CAT_COLORS[idx % CAT_COLORS.length] || '#888';
}

// Animated number counter
function animateNumber(el, target, prefix = 'Rp ', duration = 600) {
  const start = 0;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = Math.floor(eased * target);
    el.textContent = prefix + val.toLocaleString('id-ID');
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = prefix + target.toLocaleString('id-ID');
  }
  requestAnimationFrame(step);
}

/* ============================================================
   THEME
   ============================================================ */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  const toggle = document.getElementById('dark-mode-toggle');
  if (icon) icon.textContent = theme === 'dark' ? '☀' : '☾';
  if (toggle) toggle.checked = theme === 'dark';
}

/* ============================================================
   NAVIGATION
   ============================================================ */
function navigateTo(page) {
  state.currentPage = page;
  // Pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');
  // Nav items
  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.toggle('active', n.dataset.page === page);
  });
  // Topbar title
  const titles = {
    dashboard: 'Dashboard',
    transactions: 'Transaksi',
    savings: 'Target Tabungan',
    reports: 'Laporan',
    settings: 'Pengaturan',
  };
  document.getElementById('topbar-title').textContent = titles[page] || 'FinTrack';
  // Close sidebar on mobile
  closeSidebar();
  // Render page
  renderPage(page);
}

function renderPage(page) {
  switch(page) {
    case 'dashboard':    renderDashboard(); break;
    case 'transactions': renderTransactions(); break;
    case 'savings':      renderSavings(); break;
    case 'reports':      renderReports(); break;
    case 'settings':     renderSettings(); break;
  }
}

/* ============================================================
   SIDEBAR
   ============================================================ */
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  const ov = document.getElementById('sidebar-overlay');
  ov.style.display = 'block';
  requestAnimationFrame(() => ov.classList.add('visible'));
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  const ov = document.getElementById('sidebar-overlay');
  ov.classList.remove('visible');
  setTimeout(() => { ov.style.display = 'none'; }, 300);
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function renderDashboard() {
  const txs = state.transactions;
  const totalIncome  = txs.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
  const totalExpense = txs.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
  const balance      = totalIncome - totalExpense;

  // Balance
  const balEl = document.getElementById('total-balance');
  animateNumber(balEl, balance, 'Rp ');

  // Income / Expense stats
  const incEl = document.getElementById('total-income');
  const expEl = document.getElementById('total-expense');
  animateNumber(incEl, totalIncome, 'Rp ');
  animateNumber(expEl, totalExpense, 'Rp ');

  // Progress bars
  const total = totalIncome + totalExpense || 1;
  document.getElementById('income-bar').style.width  = (totalIncome  / total * 100) + '%';
  document.getElementById('expense-bar').style.width = (totalExpense / total * 100) + '%';

  // Balance change label
  const balChange = document.getElementById('balance-change');
  if (totalIncome === 0) {
    balChange.textContent = 'Belum ada pemasukan';
    balChange.className = 'balance-change';
  } else {
    const ratio = ((balance / totalIncome) * 100).toFixed(1);
    balChange.textContent = (balance >= 0 ? '+' : '') + ratio + '% dari total pemasukan';
    balChange.className = 'balance-change ' + (balance >= 0 ? 'positive' : 'negative');
  }

  // Greeting
  const hour = new Date().getHours();
  let greet = 'Selamat Malam';
  if (hour >= 5 && hour < 12) greet = 'Selamat Pagi';
  else if (hour >= 12 && hour < 15) greet = 'Selamat Siang';
  else if (hour >= 15 && hour < 18) greet = 'Selamat Sore';
  const name = state.username ? ', ' + state.username : '';
  document.getElementById('greeting-text').textContent = greet + name + ' 👋';
  document.getElementById('greeting-date').textContent = new Date().toLocaleDateString('id-ID', {
    weekday:'long', day:'numeric', month:'long', year:'numeric'
  });

  // Charts
  renderCashflowChart();

  // Category breakdown
  renderCategoryBreakdown();

  // Recent
  renderRecentTransactions();
}

/* ============================================================
   CASHFLOW CHART (Pure Canvas)
   ============================================================ */
function renderCashflowChart() {
  const canvas = document.getElementById('cashflow-chart');
  const emptyEl = document.getElementById('chart-empty');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Build 6-month data
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      label: d.toLocaleDateString('id-ID', { month: 'short' }),
      year: d.getFullYear(),
      month: d.getMonth(),
      income: 0,
      expense: 0,
    });
  }
  state.transactions.forEach(t => {
    const d = new Date(t.date + 'T00:00:00');
    const m = months.find(mo => mo.year === d.getFullYear() && mo.month === d.getMonth());
    if (m) {
      if (t.type === 'income') m.income += t.amount;
      else m.expense += t.amount;
    }
  });

  const hasData = months.some(m => m.income > 0 || m.expense > 0);
  if (!hasData) {
    canvas.style.display = 'none';
    emptyEl.classList.add('show');
    return;
  }
  canvas.style.display = 'block';
  emptyEl.classList.remove('show');

  // Responsive canvas size
  const wrapper = canvas.parentElement;
  const W = wrapper.clientWidth || 500;
  const H = 220;
  canvas.width  = W * window.devicePixelRatio;
  canvas.height = H * window.devicePixelRatio;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  // Dimensions
  const pad = { top: 20, right: 20, bottom: 36, left: 60 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;

  const maxVal = Math.max(...months.map(m => Math.max(m.income, m.expense)), 1);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(W - pad.right, y);
    ctx.stroke();
    // Y label
    const val = Math.round(maxVal - (maxVal / 4) * i);
    ctx.fillStyle = 'rgba(120,140,170,0.8)';
    ctx.font = `${10 * window.devicePixelRatio / window.devicePixelRatio}px DM Sans, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(val >= 1000000 ? (val/1000000).toFixed(1) + 'M' : val >= 1000 ? (val/1000).toFixed(0) + 'K' : val, pad.left - 6, y + 4);
  }

  function getX(i) { return pad.left + (chartW / (months.length - 1)) * i; }
  function getY(v) { return pad.top + chartH - (v / maxVal) * chartH; }

  // Draw line with area fill
  function drawLine(data, color, fillColor) {
    // Area fill
    ctx.beginPath();
    ctx.moveTo(getX(0), getY(data[0]));
    for (let i = 1; i < data.length; i++) {
      const x0 = getX(i-1), y0 = getY(data[i-1]);
      const x1 = getX(i),   y1 = getY(data[i]);
      const cpx = (x0 + x1) / 2;
      ctx.bezierCurveTo(cpx, y0, cpx, y1, x1, y1);
    }
    ctx.lineTo(getX(data.length-1), pad.top + chartH);
    ctx.lineTo(getX(0), pad.top + chartH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + chartH);
    grad.addColorStop(0, fillColor);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.moveTo(getX(0), getY(data[0]));
    for (let i = 1; i < data.length; i++) {
      const x0 = getX(i-1), y0 = getY(data[i-1]);
      const x1 = getX(i),   y1 = getY(data[i]);
      const cpx = (x0 + x1) / 2;
      ctx.bezierCurveTo(cpx, y0, cpx, y1, x1, y1);
    }
    ctx.stroke();

    // Dots
    data.forEach((v, i) => {
      ctx.beginPath();
      ctx.arc(getX(i), getY(v), 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(getX(i), getY(v), 2, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1520';
      ctx.fill();
    });
  }

  const incomeData  = months.map(m => m.income);
  const expenseData = months.map(m => m.expense);
  const isDark = state.theme === 'dark';

  drawLine(expenseData, '#ff4f7e', 'rgba(255,79,126,0.15)');
  drawLine(incomeData,  '#00f5a0', 'rgba(0,245,160,0.15)');

  // X labels
  ctx.fillStyle = 'rgba(120,140,170,0.8)';
  ctx.textAlign = 'center';
  ctx.font = '11px DM Sans, sans-serif';
  months.forEach((m, i) => {
    ctx.fillText(m.label, getX(i), H - 10);
  });
}

/* ============================================================
   CATEGORY BREAKDOWN
   ============================================================ */
function renderCategoryBreakdown() {
  const list = document.getElementById('category-list');
  const now = new Date();
  const thisMonth = state.transactions.filter(t => {
    const d = new Date(t.date + 'T00:00:00');
    return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const catMap = {};
  thisMonth.forEach(t => {
    catMap[t.category] = (catMap[t.category] || 0) + t.amount;
  });

  const total = Object.values(catMap).reduce((a,b) => a+b, 0) || 1;
  const entries = Object.entries(catMap).sort((a,b) => b[1]-a[1]).slice(0, 6);

  if (entries.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">◎</div><p>Belum ada pengeluaran bulan ini</p></div>`;
    return;
  }

  list.innerHTML = entries.map(([catId, amount]) => {
    const pct = Math.round(amount / total * 100);
    const color = getCategoryColor(catId);
    return `
      <div class="cat-item">
        <div class="cat-icon-dot" style="background:${color}"></div>
        <div class="cat-info">
          <div class="cat-name">${getCategoryName(catId)}</div>
          <div class="cat-bar-wrap">
            <div class="cat-bar-fill" style="width:${pct}%;background:${color}"></div>
          </div>
        </div>
        <div class="cat-amount">${formatRp(amount)}</div>
        <div class="cat-pct">${pct}%</div>
      </div>`;
  }).join('');
}

/* ============================================================
   RECENT TRANSACTIONS
   ============================================================ */
function renderRecentTransactions() {
  const el = document.getElementById('recent-list');
  const recent = [...state.transactions].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  if (recent.length === 0) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-icon">⇄</div>
      <p>Belum ada transaksi</p>
      <button class="btn-empty" onclick="openTransactionModal()">+ Tambah Pertama</button>
    </div>`;
    return;
  }
  el.innerHTML = recent.map(t => txItemHTML(t, true)).join('');
}

/* ============================================================
   TX ITEM HTML
   ============================================================ */
function txItemHTML(t, compact = false) {
  const isInc = t.type === 'income';
  return `
    <div class="tx-item" data-id="${t.id}">
      <div class="tx-icon ${t.type}">${isInc ? '↑' : '↓'}</div>
      <div class="tx-info">
        <div class="tx-desc">${escHtml(t.description)}</div>
        <div class="tx-meta">${getCategoryName(t.category)} · ${formatDate(t.date)}</div>
      </div>
      <div class="tx-amount ${t.type}">${isInc ? '+' : '-'}${formatRp(t.amount)}</div>
      <div class="tx-actions">
        <button class="tx-action-btn edit" onclick="editTransaction('${t.id}')" title="Edit">✎</button>
        <button class="tx-action-btn del"  onclick="confirmDelete('${t.id}')" title="Hapus">✕</button>
      </div>
    </div>`;
}

function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

/* ============================================================
   RENDER TRANSACTIONS PAGE
   ============================================================ */
function renderTransactions() {
  updateFilterCategoryOptions();
  applyTransactionFilters();
}

function applyTransactionFilters() {
  let txs = [...state.transactions];

  // Search
  const q = (document.getElementById('search-input')?.value || '').toLowerCase();
  if (q) txs = txs.filter(t => t.description.toLowerCase().includes(q) || getCategoryName(t.category).toLowerCase().includes(q));

  // Type
  const type = document.getElementById('filter-type')?.value || 'all';
  if (type !== 'all') txs = txs.filter(t => t.type === type);

  // Category
  const cat = document.getElementById('filter-cat')?.value || 'all';
  if (cat !== 'all') txs = txs.filter(t => t.category === cat);

  // Month
  const month = document.getElementById('filter-month')?.value || '';
  if (month) txs = txs.filter(t => t.date.startsWith(month));

  // Sort
  txs.sort((a,b) => new Date(b.date) - new Date(a.date));

  const wrap = document.getElementById('transaction-list-wrap');
  if (!wrap) return;

  if (txs.length === 0) {
    wrap.innerHTML = `<div class="empty-state glass-card" style="padding:2.5rem">
      <div class="empty-icon">⇄</div>
      <p>Tidak ada transaksi ditemukan</p>
      <button class="btn-empty" onclick="openTransactionModal()">+ Tambah Transaksi</button>
    </div>`;
    return;
  }

  // Group by date
  const groups = {};
  txs.forEach(t => {
    const key = t.date;
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  });

  wrap.innerHTML = Object.entries(groups).map(([date, items]) => `
    <div class="tx-group-label">${formatDate(date)}</div>
    <div class="tx-group-card">
      ${items.map(t => txItemHTML(t)).join('')}
    </div>`).join('');
}

function updateFilterCategoryOptions() {
  const sel = document.getElementById('filter-cat');
  if (!sel) return;
  const cur = sel.value;
  sel.innerHTML = '<option value="all">Semua Kategori</option>' +
    state.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  sel.value = cur;
}

/* ============================================================
   SAVINGS PAGE
   ============================================================ */
function renderSavings() {
  const grid = document.getElementById('savings-grid');
  if (!grid) return;
  if (state.savings.length === 0) {
    grid.innerHTML = `<div class="empty-state full-empty">
      <div class="empty-icon">◎</div>
      <p>Belum ada target tabungan</p>
      <button class="btn-empty" onclick="openSavingModal()">+ Buat Target</button>
    </div>`;
    return;
  }
  grid.innerHTML = state.savings.map(s => savingCardHTML(s)).join('');
}

function savingCardHTML(s) {
  const pct = Math.min(Math.round((s.current / s.target) * 100), 100);
  const deadlineStr = s.deadline ? ' · Deadline: ' + formatDate(s.deadline) : '';
  return `
    <div class="saving-card glass-card">
      <div class="saving-header">
        <span class="saving-emoji">${s.emoji || '🎯'}</span>
        <div class="saving-actions">
          <button class="tx-action-btn edit" onclick="editSaving('${s.id}')" title="Edit">✎</button>
          <button class="tx-action-btn del"  onclick="confirmDeleteSaving('${s.id}')" title="Hapus">✕</button>
        </div>
      </div>
      <div class="saving-name">${escHtml(s.name)}</div>
      <div class="saving-deadline">${deadlineStr || 'Tanpa batas waktu'}</div>
      <div class="saving-amounts">
        <span class="saving-current-val">${formatRp(s.current)}</span>
        <span class="saving-target-val">dari ${formatRp(s.target)}</span>
      </div>
      <div class="saving-progress-wrap">
        <div class="saving-progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="saving-pct">${pct}% tercapai</div>
    </div>`;
}

/* ============================================================
   REPORTS PAGE
   ============================================================ */
function renderReports() {
  const period = parseInt(document.getElementById('report-period')?.value || '6');
  const now = new Date();
  const cutoff = new Date(now.getFullYear(), now.getMonth() - period + 1, 1);

  const txs = state.transactions.filter(t => new Date(t.date + 'T00:00:00') >= cutoff);
  const totalIncome  = txs.filter(t => t.type==='income').reduce((s,t) => s+t.amount, 0);
  const totalExpense = txs.filter(t => t.type==='expense').reduce((s,t) => s+t.amount, 0);
  const net = totalIncome - totalExpense;
  const avgExp = period > 0 ? Math.round(totalExpense / period) : 0;

  document.getElementById('rpt-income').textContent  = formatRp(totalIncome);
  document.getElementById('rpt-expense').textContent = formatRp(totalExpense);
  const netEl = document.getElementById('rpt-net');
  netEl.textContent = (net >= 0 ? '+' : '-') + formatRp(Math.abs(net));
  netEl.style.color = net >= 0 ? 'var(--income)' : 'var(--expense)';
  document.getElementById('rpt-avg').textContent = formatRp(avgExp);

  renderReportChart(period);
}

function renderReportChart(period) {
  const canvas = document.getElementById('report-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const months = [];
  const now = new Date();
  for (let i = period - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: d.toLocaleDateString('id-ID', { month:'short' }), year: d.getFullYear(), month: d.getMonth(), expense: 0 });
  }
  state.transactions.filter(t => t.type==='expense').forEach(t => {
    const d = new Date(t.date + 'T00:00:00');
    const m = months.find(mo => mo.year === d.getFullYear() && mo.month === d.getMonth());
    if (m) m.expense += t.amount;
  });

  const wrapper = canvas.parentElement;
  const W = wrapper.clientWidth || 400;
  const H = 180;
  canvas.width  = W * window.devicePixelRatio;
  canvas.height = H * window.devicePixelRatio;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const pad = { top: 16, right: 16, bottom: 32, left: 56 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const maxVal = Math.max(...months.map(m => m.expense), 1);
  const barW = (chartW / months.length) * 0.6;
  const gap   = chartW / months.length;

  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = pad.top + (chartH / 3) * i;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
    const val = Math.round(maxVal - (maxVal / 3) * i);
    ctx.fillStyle = 'rgba(120,140,170,0.8)';
    ctx.font = '10px DM Sans, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(val >= 1e6 ? (val/1e6).toFixed(1)+'M' : val >= 1e3 ? (val/1e3).toFixed(0)+'K' : val, pad.left - 4, y + 4);
  }

  // Bars
  months.forEach((m, i) => {
    const x = pad.left + gap * i + (gap - barW) / 2;
    const barH = (m.expense / maxVal) * chartH;
    const y = pad.top + chartH - barH;

    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, '#ff4f7e');
    grad.addColorStop(1, 'rgba(255,79,126,0.2)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
    ctx.fill();

    // Label
    ctx.fillStyle = 'rgba(120,140,170,0.8)';
    ctx.font = '10px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, x + barW/2, H - 10);
  });
}

/* ============================================================
   SETTINGS PAGE
   ============================================================ */
function renderSettings() {
  // Username
  const inp = document.getElementById('username-input');
  if (inp) inp.value = state.username;

  // Dark mode toggle
  const dmToggle = document.getElementById('dark-mode-toggle');
  if (dmToggle) dmToggle.checked = state.theme === 'dark';

  // Category list
  renderCategoryManage();
}

function renderCategoryManage() {
  const el = document.getElementById('cat-manage-list');
  if (!el) return;
  el.innerHTML = state.categories.map(c => `
    <div class="cat-manage-item">
      <div class="cat-manage-left">
        <span>${escHtml(c.name)}</span>
        <span class="cat-type-badge ${c.type}">${c.type === 'income' ? 'Masuk' : 'Keluar'}</span>
      </div>
      <button class="cat-del-btn" onclick="deleteCategory('${c.id}')">✕</button>
    </div>`).join('');
}

/* ============================================================
   MODAL: TRANSACTION
   ============================================================ */
function openTransactionModal(type = 'income') {
  state.editingId = null;
  state.selectedType = type;
  document.getElementById('modal-title').textContent = 'Tambah Transaksi';
  document.getElementById('form-amount').value = '';
  document.getElementById('form-desc').value   = '';
  document.getElementById('form-note').value   = '';
  document.getElementById('form-date').value   = todayStr();
  clearFormErrors();
  setModalType(type);
  populateCategorySelect(type);
  openModal('modal-transaction');
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

function setModalType(type) {
  state.selectedType = type;
  document.getElementById('type-income').classList.toggle('active', type === 'income');
  document.getElementById('type-expense').classList.toggle('active', type === 'expense');
  populateCategorySelect(type);
}

function populateCategorySelect(type) {
  const sel = document.getElementById('form-cat');
  const cats = state.categories.filter(c => c.type === type);
  sel.innerHTML = '<option value="">Pilih kategori...</option>' +
    cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

function clearFormErrors() {
  ['err-amount','err-desc','err-cat','err-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
  ['form-amount','form-desc','form-cat','form-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('error');
  });
}

function validateTransactionForm() {
  clearFormErrors();
  let valid = true;
  const amount = parseFloat(document.getElementById('form-amount').value);
  const desc   = document.getElementById('form-desc').value.trim();
  const cat    = document.getElementById('form-cat').value;
  const date   = document.getElementById('form-date').value;

  if (!amount || amount <= 0) {
    document.getElementById('err-amount').textContent = 'Masukkan jumlah yang valid';
    document.getElementById('form-amount').classList.add('error');
    valid = false;
  }
  if (!desc) {
    document.getElementById('err-desc').textContent = 'Deskripsi tidak boleh kosong';
    document.getElementById('form-desc').classList.add('error');
    valid = false;
  }
  if (!cat) {
    document.getElementById('err-cat').textContent = 'Pilih kategori';
    document.getElementById('form-cat').classList.add('error');
    valid = false;
  }
  if (!date) {
    document.getElementById('err-date').textContent = 'Tanggal wajib diisi';
    document.getElementById('form-date').classList.add('error');
    valid = false;
  }
  return valid;
}

function saveTransaction() {
  if (!validateTransactionForm()) return;

  const amount = Math.round(parseFloat(document.getElementById('form-amount').value));
  const desc   = document.getElementById('form-desc').value.trim();
  const cat    = document.getElementById('form-cat').value;
  const date   = document.getElementById('form-date').value;
  const note   = document.getElementById('form-note').value.trim();

  if (state.editingId) {
    const idx = state.transactions.findIndex(t => t.id === state.editingId);
    if (idx > -1) {
      state.transactions[idx] = { ...state.transactions[idx], amount, description: desc, category: cat, date, note, type: state.selectedType };
      showToast('Transaksi berhasil diperbarui', 'success');
    }
    state.editingId = null;
  } else {
    state.transactions.push({ id: uid(), amount, description: desc, category: cat, date, note, type: state.selectedType });
    showToast('Transaksi berhasil ditambahkan', 'success');
  }

  saveData();
  closeModal('modal-transaction');
  renderPage(state.currentPage);
}

function editTransaction(id) {
  const t = state.transactions.find(x => x.id === id);
  if (!t) return;
  state.editingId = id;
  state.selectedType = t.type;
  document.getElementById('modal-title').textContent = 'Edit Transaksi';
  setModalType(t.type);
  document.getElementById('form-amount').value = t.amount;
  document.getElementById('form-desc').value   = t.description;
  document.getElementById('form-note').value   = t.note || '';
  document.getElementById('form-date').value   = t.date;
  populateCategorySelect(t.type);
  document.getElementById('form-cat').value = t.category;
  clearFormErrors();
  openModal('modal-transaction');
}

function confirmDelete(id) {
  state.confirmCallback = () => {
    state.transactions = state.transactions.filter(t => t.id !== id);
    saveData();
    renderPage(state.currentPage);
    showToast('Transaksi dihapus', 'info');
  };
  document.getElementById('confirm-desc').textContent = 'Transaksi ini akan dihapus permanen.';
  openModal('modal-confirm');
}

/* ============================================================
   MODAL: SAVINGS
   ============================================================ */
function openSavingModal() {
  state.savingEditingId = null;
  state.selectedEmoji = '🎯';
  document.getElementById('modal-saving-title').textContent = 'Target Tabungan Baru';
  document.getElementById('saving-name').value     = '';
  document.getElementById('saving-target').value   = '';
  document.getElementById('saving-current').value  = '0';
  document.getElementById('saving-deadline').value = '';
  // Reset emoji
  document.querySelectorAll('.emoji-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.emoji === '🎯');
  });
  openModal('modal-saving');
}

function editSaving(id) {
  const s = state.savings.find(x => x.id === id);
  if (!s) return;
  state.savingEditingId = id;
  state.selectedEmoji = s.emoji || '🎯';
  document.getElementById('modal-saving-title').textContent = 'Edit Target';
  document.getElementById('saving-name').value     = s.name;
  document.getElementById('saving-target').value   = s.target;
  document.getElementById('saving-current').value  = s.current;
  document.getElementById('saving-deadline').value = s.deadline || '';
  document.querySelectorAll('.emoji-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.emoji === s.emoji);
  });
  openModal('modal-saving');
}

function saveSaving() {
  const name    = document.getElementById('saving-name').value.trim();
  const target  = parseFloat(document.getElementById('saving-target').value);
  const current = parseFloat(document.getElementById('saving-current').value) || 0;
  const deadline = document.getElementById('saving-deadline').value;

  let valid = true;
  if (!name) { document.getElementById('err-saving-name').textContent = 'Nama wajib diisi'; valid = false; }
  if (!target || target <= 0) { document.getElementById('err-saving-target').textContent = 'Target harus > 0'; valid = false; }
  if (!valid) return;

  const data = { name, target: Math.round(target), current: Math.round(current), deadline, emoji: state.selectedEmoji };

  if (state.savingEditingId) {
    const idx = state.savings.findIndex(s => s.id === state.savingEditingId);
    if (idx > -1) state.savings[idx] = { ...state.savings[idx], ...data };
    showToast('Target diperbarui', 'success');
  } else {
    state.savings.push({ id: uid(), ...data });
    showToast('Target ditambahkan', 'success');
  }
  saveData();
  closeModal('modal-saving');
  renderPage('savings');
}

function confirmDeleteSaving(id) {
  state.confirmCallback = () => {
    state.savings = state.savings.filter(s => s.id !== id);
    saveData();
    renderSavings();
    showToast('Target dihapus', 'info');
  };
  document.getElementById('confirm-desc').textContent = 'Target tabungan ini akan dihapus.';
  openModal('modal-confirm');
}

/* ============================================================
   CATEGORY MANAGEMENT
   ============================================================ */
function addCategory() {
  const name = document.getElementById('new-cat-name').value.trim();
  const type = document.getElementById('new-cat-type').value;
  if (!name) { showToast('Masukkan nama kategori', 'error'); return; }
  if (state.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    showToast('Kategori sudah ada', 'error'); return;
  }
  state.categories.push({ id: uid(), name, type });
  document.getElementById('new-cat-name').value = '';
  saveData();
  renderCategoryManage();
  showToast('Kategori ditambahkan', 'success');
}

function deleteCategory(id) {
  const used = state.transactions.some(t => t.category === id);
  if (used) { showToast('Kategori digunakan dalam transaksi', 'error'); return; }
  state.categories = state.categories.filter(c => c.id !== id);
  saveData();
  renderCategoryManage();
  showToast('Kategori dihapus', 'info');
}

/* ============================================================
   EXPORT / IMPORT
   ============================================================ */
function exportData() {
  const data = {
    version: '1.0',
    exported: new Date().toISOString(),
    transactions: state.transactions,
    savings: state.savings,
    categories: state.categories,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fintrack-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Data berhasil diekspor', 'success');
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.transactions) throw new Error('Format tidak valid');
      state.transactions = data.transactions || [];
      state.savings      = data.savings      || [];
      state.categories   = data.categories   || DEFAULT_CATEGORIES;
      saveData();
      renderPage(state.currentPage);
      showToast('Data berhasil diimpor', 'success');
    } catch (err) {
      showToast('Gagal mengimpor: format tidak valid', 'error');
    }
  };
  reader.readAsText(file);
}

function clearAllData() {
  state.confirmCallback = () => {
    state.transactions = [];
    state.savings      = [];
    saveData();
    renderPage(state.currentPage);
    showToast('Semua data telah dihapus', 'info');
  };
  document.getElementById('confirm-desc').textContent = 'SEMUA transaksi dan tabungan akan dihapus. Aksi ini tidak dapat dibatalkan!';
  openModal('modal-confirm');
}

/* ============================================================
   TOAST NOTIFICATION
   ============================================================ */
function showToast(message, type = 'info', duration = 3000) {
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ============================================================
   INIT & EVENT LISTENERS
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Load data
  loadData();

  // Apply theme
  applyTheme(state.theme);

  // Greeting username
  if (state.username) {
    const userNameEl = document.querySelector('.user-name');
    if (userNameEl) userNameEl.textContent = state.username;
  }

  // Hide loading after short delay
  setTimeout(() => {
    const ls = document.getElementById('loading-screen');
    if (ls) ls.classList.add('hidden');
  }, 1600);

  // Navigate to dashboard
  setTimeout(() => renderPage('dashboard'), 200);

  /* --- NAV ITEMS --- */
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(item.dataset.page);
    });
  });

  /* --- SEE ALL LINK --- */
  document.querySelectorAll('.see-all[data-page]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo(el.dataset.page);
    });
  });

  /* --- HAMBURGER --- */
  document.getElementById('hamburger')?.addEventListener('click', openSidebar);
  document.getElementById('sidebar-close')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebar-overlay')?.addEventListener('click', closeSidebar);

  /* --- THEME TOGGLE (topbar) --- */
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    saveData();
  });

  /* --- DARK MODE TOGGLE (settings) --- */
  document.getElementById('dark-mode-toggle')?.addEventListener('change', (e) => {
    state.theme = e.target.checked ? 'dark' : 'light';
    applyTheme(state.theme);
    saveData();
  });

  /* --- ADD TRANSACTION BUTTONS --- */
  document.getElementById('btn-add-top')?.addEventListener('click', () => openTransactionModal());
  document.getElementById('fab-add')?.addEventListener('click', () => openTransactionModal());
  document.getElementById('btn-empty-add')?.addEventListener('click', () => openTransactionModal());
  document.getElementById('btn-empty-add2')?.addEventListener('click', () => openTransactionModal());

  /* --- MODAL TRANSACTION --- */
  document.getElementById('modal-close')?.addEventListener('click', () => closeModal('modal-transaction'));
  document.getElementById('btn-cancel-modal')?.addEventListener('click', () => closeModal('modal-transaction'));
  document.getElementById('btn-save-transaction')?.addEventListener('click', saveTransaction);

  document.getElementById('type-income')?.addEventListener('click', () => setModalType('income'));
  document.getElementById('type-expense')?.addEventListener('click', () => setModalType('expense'));

  // Close modal on overlay click
  document.getElementById('modal-transaction')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal('modal-transaction');
  });

  /* --- MODAL SAVING --- */
  document.getElementById('btn-add-saving')?.addEventListener('click', openSavingModal);
  document.getElementById('btn-empty-saving')?.addEventListener('click', openSavingModal);
  document.getElementById('modal-saving-close')?.addEventListener('click', () => closeModal('modal-saving'));
  document.getElementById('btn-cancel-saving')?.addEventListener('click', () => closeModal('modal-saving'));
  document.getElementById('btn-save-saving')?.addEventListener('click', saveSaving);
  document.getElementById('modal-saving')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal('modal-saving');
  });

  /* --- EMOJI GRID --- */
  document.getElementById('emoji-grid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.emoji-btn');
    if (!btn) return;
    document.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.selectedEmoji = btn.dataset.emoji;
  });

  /* --- MODAL CONFIRM --- */
  document.getElementById('btn-cancel-confirm')?.addEventListener('click', () => closeModal('modal-confirm'));
  document.getElementById('btn-do-confirm')?.addEventListener('click', () => {
    if (state.confirmCallback) { state.confirmCallback(); state.confirmCallback = null; }
    closeModal('modal-confirm');
  });
  document.getElementById('modal-confirm')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal('modal-confirm');
  });

  /* --- TRANSACTION FILTERS --- */
  ['search-input','filter-type','filter-cat','filter-month'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      if (state.currentPage === 'transactions') applyTransactionFilters();
    });
    document.getElementById(id)?.addEventListener('change', () => {
      if (state.currentPage === 'transactions') applyTransactionFilters();
    });
  });

  document.getElementById('btn-reset-filter')?.addEventListener('click', () => {
    document.getElementById('search-input').value  = '';
    document.getElementById('filter-type').value   = 'all';
    document.getElementById('filter-cat').value    = 'all';
    document.getElementById('filter-month').value  = '';
    applyTransactionFilters();
  });

  /* --- REPORT PERIOD --- */
  document.getElementById('report-period')?.addEventListener('change', () => renderReports());

  /* --- DATA TOOLS --- */
  document.getElementById('btn-export')?.addEventListener('click', exportData);
  document.getElementById('import-file')?.addEventListener('change', (e) => importData(e.target.files[0]));
  document.getElementById('btn-clear-data')?.addEventListener('click', clearAllData);

  /* --- SETTINGS --- */
  document.getElementById('btn-save-username')?.addEventListener('click', () => {
    const val = document.getElementById('username-input').value.trim();
    state.username = val;
    document.querySelector('.user-name').textContent = val || 'Akun Saya';
    saveData();
    renderDashboard();
    showToast('Nama berhasil disimpan', 'success');
  });

  document.getElementById('btn-add-cat')?.addEventListener('click', addCategory);
  document.getElementById('new-cat-name')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCategory();
  });

  /* --- ESC KEY --- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['modal-transaction','modal-saving','modal-confirm'].forEach(id => closeModal(id));
    }
  });

  /* --- WINDOW RESIZE: re-render charts --- */
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (state.currentPage === 'dashboard') {
        renderCashflowChart();
      } else if (state.currentPage === 'reports') {
        renderReports();
      }
    }, 250);
  });

});
