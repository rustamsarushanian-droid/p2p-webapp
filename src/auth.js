const crypto = require('crypto');

function verifyInitData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
  if (calculated !== hash) return null;

  const authDate = Number(params.get('auth_date'));
  if (Date.now() / 1000 - authDate > 86400) return null;

  return JSON.parse(params.get('user'));
}

function getRole(userId) {
  const admins = (process.env.ADMIN_IDS || '').split(',').map((s) => s.trim());
  return admins.includes(String(userId)) ? 'admin' : 'trader';
}

module.exports = { verifyInitData, getRole };