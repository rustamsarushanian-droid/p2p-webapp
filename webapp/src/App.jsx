import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'https://p2p-backend-976w.onrender.com'
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone

const tabs = ['Сводка', 'Объявления', 'Стаканы', 'Сделки', 'Карты', 'Настройки']
const periods = [
  ['today', 'Сегодня'],
  ['yesterday', 'Вчера'],
  ['week', 'Неделя'],
  ['month', 'Месяц']
]
const assets = ['USDT', 'TON']

const smallBtn = {
  background: 'rgba(255,255,255,0.05)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 10,
  padding: '6px 10px',
  fontSize: 12,
  cursor: 'pointer'
}

const inputStyle = {
  width: '100%',
  background: 'rgba(255,255,255,0.05)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 12,
  padding: 12,
  fontSize: 15,
  outline: 'none'
}

const segBtn = (active, color) => ({
  background: active ? color : 'rgba(255,255,255,0.05)',
  color: active ? '#05070d' : '#fff',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 12,
  padding: '12px 10px',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer'
})

const fmt = (n, d = 2) =>
  Number(n || 0).toLocaleString('ru-RU', {
    minimumFractionDigits: d,
    maximumFractionDigits: d
  })

const memberName = (m) =>
  m.first_name || (m.username ? '@' + m.username : 'id ' + m.telegram_id)

async function api(path, method = 'GET', body) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'x-init-data': window.Telegram?.WebApp?.initData || ''
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}

function App() {
  const [activeTab, setActiveTab] = useState('Сводка')
  const [period, setPeriod] = useState('today')
  const [asset, setAsset] = useState('USDT')
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [team, setTeam] = useState([])
  const [stats, setStats] = useState(null)
  const [deals, setDeals] = useState([])
  const [form, setForm] = useState({ side: 'buy', asset: 'USDT', amount: '', price: '' })
  const [formError, setFormError] = useState('')

  const canSeeTeam = role === 'admin' || role === 'manager'

  const loadTeam = () =>
    api('/api/team')
      .then((d) => setTeam(d.users))
      .catch(() => {})

  const loadStats = (p) =>
    api(`/api/stats?period=${p}&tz=${encodeURIComponent(TZ)}`)
      .then(setStats)
      .catch(() => {})

  const loadDeals = () =>
    api('/api/deals')
      .then((d) => setDeals(d.deals))
      .catch(() => {})

  const changeRole = (telegramId, newRole) =>
    api('/api/team/role', 'POST', { telegramId, role: newRole })
      .then(() => {
        loadTeam()
        loadStats(period)
      })
      .catch(() => {})

  const submitDeal = async () => {
    const amount = Number(String(form.amount).replace(',', '.'))
    const price = Number(String(form.price).replace(',', '.'))
    if (!(amount > 0) || !(price > 0)) {
      setFormError('Введите количество и цену')
      return
    }
    try {
      await api('/api/deals', 'POST', {
        side: form.side,
        asset: form.asset,
        amount,
        price
      })
      setForm({ ...form, amount: '', price: '' })
      setFormError('')
      loadDeals()
      loadStats(period)
    } catch {
      setFormError('Не удалось сохранить сделку')
    }
  }

  const removeDeal = (id) =>
    api(`/api/deals/${id}`, 'DELETE')
      .then(() => {
        loadDeals()
        loadStats(period)
      })
      .catch(() => {})

  useEffect(() => {
    const tg = window.Telegram?.WebApp
    if (!tg) return

    tg.ready()
    tg.expand()
    if (tg.disableVerticalSwipes) tg.disableVerticalSwipes()
    if (tg.setHeaderColor) tg.setHeaderColor('#05070d')
    if (tg.setBackgroundColor) tg.setBackgroundColor('#05070d')

    setUser(tg.initDataUnsafe?.user || null)

    if (!tg.initData) return

    api('/api/auth', 'POST')
      .then((data) => {
        setRole(data.role)
        if (data.role === 'admin' || data.role === 'manager') loadTeam()
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (role) loadStats(period)
  }, [role, period])

  useEffect(() => {
    if (role && activeTab === 'Сделки') loadDeals()
  }, [role, activeTab])

  const me = stats?.me?.[asset]
  const teamStat = stats?.team?.[asset]
  const members = stats?.members
    ? [...stats.members].sort((a, b) => b.stats[asset].profit - a.stats[asset].profit)
    : []

  return (
    <div className="app">
      <div className="phone-frame">
        <header className="topbar">
          <div className="topbar-left">
            <div className="brand">
              <span className="brand-dot" />
              <div>
                <div className="brand-title">P2P</div>
                <div className="brand-subtitle">мини-приложение</div>
              </div>
            </div>
          </div>
          <div className="status">
            {user ? `${user.first_name}${role ? ' · ' + role : ''}` : '● Онлайн'}
          </div>
        </header>

        <main className="content">
          {activeTab === 'Сводка' && (
            <section className="section">
              <div className="period-switch">
                {periods.map(([key, label]) => (
                  <button
                    key={key}
                    className={period === key ? 'period active' : 'period'}
                    onClick={() => setPeriod(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="period-switch" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {assets.map((a) => (
                  <button
                    key={a}
                    className={asset === a ? 'period active' : 'period'}
                    onClick={() => setAsset(a)}
                  >
                    {a}
                  </button>
                ))}
              </div>

              <div className="hero-title">Сводка</div>

              <div className="stats-grid">
                <div className="stat-card green">
                  <span>Купили</span>
                  <strong>
                    {fmt(me?.buy.amount)} {asset}
                  </strong>
                  <small>{me?.buy.count || 0} сделок</small>
                </div>
                <div className="stat-card pink">
                  <span>Продали</span>
                  <strong>
                    {fmt(me?.sell.amount)} {asset}
                  </strong>
                  <small>{me?.sell.count || 0} сделок</small>
                </div>
              </div>

              <div className="simple-card">
                <div className="team-row">
                  <div>
                    <div className="team-sub">Моя прибыль</div>
                    <div className="team-value" style={{ fontSize: 24 }}>
                      {fmt(me?.profit)} ₽
                    </div>
                  </div>
                  <div className="team-sub">
                    ср. покупки {fmt(me?.buy.avg)} / продажи {fmt(me?.sell.avg)}
                  </div>
                </div>
              </div>

              {canSeeTeam && (
                <>
                  <div className="team-card">
                    <div className="team-header">
                      <div className="team-title">Вся команда</div>
                      <div className="team-count">× {stats?.members?.length || 0}</div>
                    </div>
                    <div className="team-row">
                      <div>
                        <div className="team-name buy">Купил</div>
                        <div className="team-sub">
                          {teamStat?.buy.count || 0} сд. • ср. {fmt(teamStat?.buy.avg)}
                        </div>
                      </div>
                      <div className="team-value">
                        {fmt(teamStat?.buy.amount)} {asset}
                      </div>
                    </div>
                    <div className="divider" />
                    <div className="team-row">
                      <div>
                        <div className="team-name sell">Продал</div>
                        <div className="team-sub">
                          {teamStat?.sell.count || 0} сд. • ср. {fmt(teamStat?.sell.avg)}
                        </div>
                      </div>
                      <div className="team-value">
                        {fmt(teamStat?.sell.amount)} {asset}
                      </div>
                    </div>
                    <div className="divider" />
                    <div className="team-row">
                      <div className="team-sub">Прибыль команды</div>
                      <div className="team-value">{fmt(teamStat?.profit)} ₽</div>
                    </div>
                  </div>

                  <div className="team-card">
                    <div className="team-header">
                      <div className="team-title">По людям</div>
                      <div className="team-count">{asset}</div>
                    </div>
                    {members.length === 0 && <div className="team-sub">Пока никого нет</div>}
                    {members.map((m, i) => {
                      const s = m.stats[asset]
                      const turnover = s.buy.amount + s.sell.amount
                      const deals = s.buy.count + s.sell.count
                      return (
                        <div key={m.telegram_id}>
                          {i > 0 && <div className="divider" />}
                          <div className="team-row">
                            <div>
                              <div className="team-title">{memberName(m)}</div>
                              <div className="team-sub">
                                {deals} сд. • оборот {fmt(turnover)} {asset}
                              </div>
                            </div>
                            <div
                              className="team-value"
                              style={{ color: s.profit > 0 ? '#34f5a3' : '#fff' }}
                            >
                              {fmt(s.profit)} ₽
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          )}

          {activeTab === 'Объявления' && (
            <section className="section">
              <div className="hero-title">Объявления</div>
              <div className="simple-card">Здесь будут объявления на CryptoBot и RocketBot</div>
            </section>
          )}

          {activeTab === 'Стаканы' && (
            <section className="section">
              <div className="hero-title">Стаканы</div>
              <div className="simple-card">Здесь будет список стаканов и цен</div>
            </section>
          )}

          {activeTab === 'Сделки' && (
            <section className="section">
              <div className="hero-title">Сделки</div>

              <div className="simple-card" style={{ display: 'grid', gap: 10 }}>
                <div className="team-title">Добавить сделку</div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    style={segBtn(form.side === 'buy', '#34f5a3')}
                    onClick={() => setForm({ ...form, side: 'buy' })}
                  >
                    Купил
                  </button>
                  <button
                    style={segBtn(form.side === 'sell', '#ff5d8f')}
                    onClick={() => setForm({ ...form, side: 'sell' })}
                  >
                    Продал
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {assets.map((a) => (
                    <button
                      key={a}
                      style={segBtn(form.asset === a, '#4cf3ff')}
                      onClick={() => setForm({ ...form, asset: a })}
                    >
                      {a}
                    </button>
                  ))}
                </div>

                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder={`Количество, ${form.asset}`}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="Цена за 1, ₽"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />

                {formError && <div style={{ color: '#ff5d8f', fontSize: 13 }}>{formError}</div>}

                <button style={segBtn(true, '#4cf3ff')} onClick={submitDeal}>
                  Сохранить
                </button>
              </div>

              <div className="team-title">
                {canSeeTeam ? 'Последние сделки команды' : 'Мои последние сделки'}
              </div>
              <div className="simple-card">
                {deals.length === 0 && <div className="team-sub">Пока сделок нет</div>}
                {deals.map((d, i) => (
                  <div key={d.id}>
                    {i > 0 && <div className="divider" />}
                    <div className="team-row">
                      <div>
                        <div className={d.side === 'buy' ? 'team-name buy' : 'team-name sell'}>
                          {d.side === 'buy' ? 'Купил' : 'Продал'} {fmt(d.amount)} {d.asset}
                        </div>
                        <div className="team-sub">
                          {fmt(d.price)} ₽
                          {canSeeTeam ? ' • ' + memberName(d) : ''} •{' '}
                          {new Date(d.created_at).toLocaleString('ru-RU', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </div>
                      {(role === 'admin' || String(d.user_id) === String(user?.id)) && (
                        <button style={smallBtn} onClick={() => removeDeal(d.id)}>
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'Карты' && (
            <section className="section">
              <div className="hero-title">Карты</div>
              <div className="simple-card">Здесь будут карты и входящие платежи</div>
            </section>
          )}

          {activeTab === 'Настройки' && (
            <section className="section">
              <div className="hero-title">Настройки</div>

              {canSeeTeam ? (
                <>
                  <div className="team-title">Команда ({team.length})</div>
                  <div className="simple-card">
                    {team.length === 0 && <div>Пока никого нет</div>}
                    {team.map((m, i) => (
                      <div key={m.telegram_id}>
                        {i > 0 && <div className="divider" />}
                        <div className="team-row">
                          <div>
                            <div className="team-title">{m.first_name || 'Без имени'}</div>
                            <div className="team-sub">
                              {m.username ? '@' + m.username : 'id ' + m.telegram_id} · {m.role}
                            </div>
                          </div>
                          {role === 'admin' && m.role !== 'admin' && (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                style={smallBtn}
                                onClick={() => changeRole(m.telegram_id, 'manager')}
                              >
                                Менеджер
                              </button>
                              <button
                                style={smallBtn}
                                onClick={() => changeRole(m.telegram_id, 'trader')}
                              >
                                Трейдер
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="simple-card">Уведомления, автоперебив, фильтры и стиль</div>
              )}
            </section>
          )}
        </main>

        <nav className="menu">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

export default App