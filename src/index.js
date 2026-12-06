const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();

const bot = require('./bot/bot');
const { verifyInitData, getRole } = require('./auth');
const { pool, initDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

async function authMiddleware(req, res, next) {
  const initData = req.headers['x-init-data'] || req.body?.initData || '';
  const tgUser = verifyInitData(initData, process.env.BOT_TOKEN);
  if (!tgUser) return res.status(401).json({ error: 'invalid initData' });

  try {
    const envRole = getRole(tgUser.id);
    const { rows } = await pool.query(
      `INSERT INTO users (telegram_id, username, first_name, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (telegram_id) DO UPDATE SET
         username = EXCLUDED.username,
         first_name = EXCLUDED.first_name,
         last_seen = NOW(),
         role = CASE WHEN EXCLUDED.role = 'admin' THEN 'admin' ELSE users.role END
       RETURNING telegram_id, username, first_name, role`,
      [tgUser.id, tgUser.username || null, tgUser.first_name || null, envRole]
    );
    req.me = rows[0];
    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
}

app.get('/', (req, res) => {
  res.send('P2P bot backend is running');
});

app.post('/api/auth', authMiddleware, (req, res) => {
  res.json({ user: req.me, role: req.me.role });
});

app.get('/api/team', authMiddleware, async (req, res) => {
  if (!['admin', 'manager'].includes(req.me.role)) {
    return res.status(403).json({ error: 'forbidden' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT telegram_id, username, first_name, role, created_at, last_seen
       FROM users ORDER BY created_at ASC`
    );
    res.json({ users: rows });
  } catch (err) {
    console.error('Team error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/team/role', authMiddleware, async (req, res) => {
  if (req.me.role !== 'admin') {
    return res.status(403).json({ error: 'forbidden' });
  }
  const { telegramId, role } = req.body || {};
  if (!['manager', 'trader'].includes(role) || !telegramId) {
    return res.status(400).json({ error: 'bad request' });
  }
  if (getRole(telegramId) === 'admin') {
    return res.status(400).json({ error: 'cannot change admin' });
  }
  try {
    await pool.query('UPDATE users SET role = $1 WHERE telegram_id = $2', [role, telegramId]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Role error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
});

initDb()
  .then(() => console.log('Database ready'))
  .catch((err) => console.error('DB init error:', err.message));

bot.launch();
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log('Telegram bot started');
});