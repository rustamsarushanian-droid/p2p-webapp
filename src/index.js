const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();
const bot = require('./bot/bot');
const { verifyInitData, getRole } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('P2P bot backend is running');
});

app.post('/api/auth', (req, res) => {
  const user = verifyInitData(req.body.initData || '', process.env.BOT_TOKEN);
  if (!user) return res.status(401).json({ error: 'invalid initData' });
  res.json({ user, role: getRole(user.id) });
});

bot.launch();
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log('Telegram bot started');
});