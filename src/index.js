const express = require('express');
const dotenv = require('dotenv');

dotenv.config();

const bot = require('./bot/bot');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.send('P2P bot backend is running');
});

bot.launch();
console.log('Telegram bot started');

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
