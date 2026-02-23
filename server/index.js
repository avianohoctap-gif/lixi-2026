const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'lixi2026';

// ============================================================
// DATABASE
// ============================================================
let DB = {
  prizes: [
    { amount: 500000, quantity: 2 },
    { amount: 200000, quantity: 10 },
    { amount: 100000, quantity: 15 },
    { amount: 50000, quantity: 33 },
  ],
  pool: [],
  results: [],
  played: {},
};

function buildPool() {
  DB.pool = [];
  for (const p of DB.prizes) {
    for (let i = 0; i < p.quantity; i++) DB.pool.push(p.amount);
  }
  for (let i = DB.pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [DB.pool[i], DB.pool[j]] = [DB.pool[j], DB.pool[i]];
  }
  console.log('Pool:', DB.pool.length, 'envelopes');
}
buildPool();

const WISHES = [
  'Phát tài phát lộc! 🎊','Vạn sự như ý! ✨','An khang thịnh vượng! 🏮',
  'Năm mới may mắn! 🍀','Sức khỏe dồi dào! 💪','Tấn tài tấn lộc! 💰',
  'Năm Ngọ đại cát! 🐴','Phúc lộc đầy nhà! 🏠',
];

// ============================================================
// USER API
// ============================================================
app.post('/api/login', (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Nhập tên' });
  const id = 'u_' + name.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]/gi, '_');
  const existing = DB.results.find(r => r.id === id);
  res.json({ id, name, played: !!existing, result: existing || null });
});

app.post('/api/draw', (req, res) => {
  const { id, name } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'Missing info' });

  if (DB.played[id]) {
    return res.json({ already: true, result: DB.results.find(r => r.id === id) });
  }
  if (!DB.pool.length) {
    return res.json({ gone: true });
  }

  const amount = DB.pool.pop();
  const wish = WISHES[Math.floor(Math.random() * WISHES.length)];
  const record = { id, name, amount, wish, time: new Date().toISOString() };
  DB.played[id] = true;
  DB.results.push(record);
  console.log(`🧧 ${name} → ${amount.toLocaleString()}đ (còn ${DB.pool.length})`);
  res.json({ ok: true, result: record });
});

app.get('/api/results', (req, res) => {
  const sorted = [...DB.results].sort((a, b) => b.amount - a.amount);
  res.json({
    total: DB.prizes.reduce((s, p) => s + p.quantity, 0),
    remaining: DB.pool.length,
    count: DB.results.length,
    money: DB.results.reduce((s, r) => s + r.amount, 0),
    prizes: DB.prizes,
    list: sorted,
  });
});

// ============================================================
// ADMIN API
// ============================================================
app.get('/api/admin', (req, res) => {
  if (req.query.key !== ADMIN_KEY) return res.status(403).json({ error: 'Sai key' });
  res.json({ prizes: DB.prizes, count: DB.results.length, remaining: DB.pool.length, results: DB.results });
});

app.post('/api/admin/setup', (req, res) => {
  if (req.body.key !== ADMIN_KEY) return res.status(403).json({ error: 'Sai key' });
  const prizes = req.body.prizes;
  if (!Array.isArray(prizes) || !prizes.length) return res.status(400).json({ error: 'Cần ít nhất 1 giải' });
  DB.prizes = prizes.filter(p => p.amount > 0 && p.quantity > 0);
  DB.results = [];
  DB.played = {};
  buildPool();
  res.json({ ok: true, total: DB.pool.length });
});

app.post('/api/admin/reset', (req, res) => {
  if (req.body.key !== ADMIN_KEY) return res.status(403).json({ error: 'Sai key' });
  DB.results = [];
  DB.played = {};
  buildPool();
  res.json({ ok: true, total: DB.pool.length });
});

// Pages
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'admin.html')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🧧 Server on port ${PORT} | ${DB.pool.length} envelopes | Admin: /admin?key=${ADMIN_KEY}`);
});
