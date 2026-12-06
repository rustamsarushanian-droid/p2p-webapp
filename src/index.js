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

const ASSETS = ['USDT', 'TON'];
const PERIODS = {
  today: [0, 1],
  yesterday: [-1, 0],
  week: [-6, 1],
  month: [-29, 1]
};

function isTeamRole(role) {
  return role === 'admin' || role === 'manager';
}

function safeTz(tz) {
  if (typeof tz !== 'string' || !tz) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

function emptyStat() {
  return {
    buy: { amount: 0, total: 0, count: 0, avg: 0 },
    sell: { amount: 0, total: 0, count: 0, avg: 0 },
    profit: 0
  };
}

function newAssets() {
  const o = {};
  for (const a of ASSETS) o[a] = emptyStat();
  return o;
}

function finalizeAssets(obj) {
  for (const a of ASSETS) {
    const s = obj[a];
    s.buy.avg = s.buy.amount > 0 ? s.buy.total / s.buy.amount : 0;
    s.sell.avg = s.sell.amount > 0 ? s.sell.total / s.sell.amount : 0;
    const matched = Math.min(s.buy.amount, s.sell.amount);
    s.profit = matched > 0 ? matched * (s.sell.avg - s.buy.avg) : 0;
  }
  return obj;
}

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

// ---------- Команда ----------

app.get('/api/team', authMiddleware, async (req, res) => {
  if (!isTeamRole(req.me.role)) {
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

// ---------- Сделки ----------

app.post('/api/deals', authMiddleware, async (req, res) => {
  const { side, asset } = req.body || {};
  const amount = Number(req.body?.amount);
  const price = Number(req.body?.price);

  if (
    !['buy', 'sell'].includes(side) ||
    !ASSETS.includes(asset) ||
    !Number.isFinite(amount) ||
    !Number.isFinite(price) ||
    amount <= 0 ||
    price <= 0 ||
    amount > 1e9 ||
    price > 1e9
  ) {
    return res.status(400).json({ error: 'bad request' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO deals (user_id, side, asset, amount, price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [req.me.telegram_id, side, asset, amount, price]
    );
    res.json({ ok: true, id: rows[0].id });
  } catch (err) {
    console.error('Deal add error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
});

app.get('/api/deals', authMiddleware, async (req, res) => {
  try {
    const base = `SELECT d.id, d.user_id, u.first_name, u.username, d.side, d.asset,
                         d.amount, d.price, d.created_at
                  FROM deals d JOIN users u ON u.telegram_id = d.user_id`;
    const { rows } = isTeamRole(req.me.role)
      ? await pool.query(`${base} ORDER BY d.created_at DESC LIMIT 50`)
      : await pool.query(`${base} WHERE d.user_id = $1 ORDER BY d.created_at DESC LIMIT 50`, [
          req.me.telegram_id
        ]);
    res.json({ deals: rows });
  } catch (err) {
    console.error('Deals list error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
});

app.delete('/api/deals/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'bad request' });

  try {
    const result =
      req.me.role === 'admin'
        ? await pool.query('DELETE FROM deals WHERE id = $1', [id])
        : await pool.query('DELETE FROM deals WHERE id = $1 AND user_id = $2', [
            id,
            req.me.telegram_id
          ]);
    res.json({ ok: result.rowCount > 0 });
  } catch (err) {
    console.error('Deal delete error:', err.message);
    res.status(500).json({ error: 'server error' });
  }
});

// ---------- Статистика ----------

app.get('/api/stats', authMiddleware, async (req, res) => {
  const period = PERIODS[req.query.period] ? req.query.period : 'today';
  const [fromOff, toOff] = PERIODS[period];
  const tz = safeTz(req.query.tz);
  const seeTeam = isTeamRole(req.me.role);

  try {
    const {
      rows: [range]
    } = await pool.query(
      `WITH s AS (
         SELECT date_trunc('day', NOW() AT TIME ZONE $1) AT TIME ZONE $1 AS d
       )
       SELECT d + make_interval(days => $2::int) AS from_ts,
              d + make_interval(days => $3::int) AS to_ts
       FROM s`,
      [tz, fromOff, toOff]
    );

    const params = [range.from_ts, range.to_ts];
    let where = 'created_at >= $1 AND created_at < $2';
    if (!seeTeam) {
      where += ' AND user_id = $3';
      params.push(req.me.telegram_id);
    }

    const { rows } = await pool.query(
      `SELECT user_id, side, asset,
              SUM(amount) AS amount,
              SUM(amount * price) AS total,
              COUNT(*) AS cnt
       FROM deals
       WHERE ${where}
       GROUP BY user_id, side, asset`,
      params
    );

    const perUser = new Map();
    const team = newAssets();

    for (const r of rows) {
      const uid = String(r.user_id);
      if (!perUser.has(uid)) perUser.set(uid, newAssets());
      for (const target of [perUser.get(uid), team]) {
        const side = target[r.asset][r.side];
        side.amount += Number(r.amount);
        side.total += Number(r.total);
        side.count += Number(r.cnt);
      }
    }

    const me = finalizeAssets(perUser.get(String(req.me.telegram_id)) || newAssets());

    let members = null;
    if (seeTeam) {
      const { rows: users } = await pool.query(
        'SELECT telegram_id, username, first_name, role FROM users ORDER BY created_at ASC'
      );
      members = users.map((u) => ({
        telegram_id: u.telegram_id,
        username: u.username,
        first_name: u.first_name,
        role: u.role,
        stats: finalizeAssets(perUser.get(String(u.telegram_id)) || newAssets())
      }));
    }

    res.json({
      period,
      me,
      team: seeTeam ? finalizeAssets(team) : null,
      members
    });
  } catch (err) {
    console.error('Stats error:', err.message);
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