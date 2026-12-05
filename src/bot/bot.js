const { Telegraf, Markup } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);

function mainMenu() {
  return Markup.keyboard([
    [Markup.button.webApp('Открыть приложение', 'https://p2p-webapp-delta.vercel.app')],
    ['Сводка', 'Объявления'],
    ['Стаканы', 'Сделки'],
    ['Карты', 'Настройки']
  ]).resize();
}

bot.start((ctx) => {
  return ctx.reply(
    'Привет! Бот запущен.\nНажми кнопку ниже, чтобы открыть приложение.',
    mainMenu()
  );
});

bot.command('menu', (ctx) => {
  return ctx.reply('Меню:', mainMenu());
});

bot.command('help', (ctx) => {
  return ctx.reply(
    'Команды:\n/start — запуск бота\n/menu — открыть меню\n/help — помощь'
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
