const { Telegraf, Markup } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);

const WEBAPP_URL = 'https://p2p-webapp-delta.vercel.app';

function mainMenu() {
  return Markup.keyboard([
    ['Сводка', 'Объявления'],
    ['Стаканы', 'Сделки'],
    ['Карты', 'Настройки']
  ]).resize();
}

function appButton() {
  return Markup.inlineKeyboard([
    [Markup.button.webApp('Открыть приложение', WEBAPP_URL)]
  ]);
}

bot.start(async (ctx) => {
  await ctx.reply('Привет! Бот запущен.', mainMenu());
  return ctx.reply('Нажми кнопку ниже, чтобы открыть приложение:', appButton());
});

bot.command('menu', async (ctx) => {
  await ctx.reply('Меню:', mainMenu());
  return ctx.reply('Приложение:', appButton());
});

bot.command('app', (ctx) => {
  return ctx.reply('Открыть приложение:', appButton());
});

bot.command('help', (ctx) => {
  return ctx.reply(
    'Команды:\n/start — запуск бота\n/menu — открыть меню\n/app — открыть приложение\n/help — помощь'
  );
});

bot.hears('Сводка', (ctx) => ctx.reply('Раздел Сводка'));
bot.hears('Объявления', (ctx) => ctx.reply('Раздел Объявления'));
bot.hears('Стаканы', (ctx) => ctx.reply('Раздел Стаканы'));
bot.hears('Сделки', (ctx) => ctx.reply('Раздел Сделки'));
bot.hears('Карты', (ctx) => ctx.reply('Раздел Карты'));
bot.hears('Настройки', (ctx) => ctx.reply('Раздел Настройки'));

bot.catch((err, ctx) => {
  console.error('Ошибка бота:', err);
  ctx.reply('Произошла ошибка.');
});

module.exports = bot;