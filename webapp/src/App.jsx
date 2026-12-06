import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'https://p2p-backend-976w.onrender.com'

const tabs = ['Сводка', 'Объявления', 'Стаканы', 'Сделки', 'Карты', 'Настройки']

const smallBtn = {
  background: 'rgba(255,255,255,0.05)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 10,
  padding: '6px 10px',
  fontSize: 12,
  cursor: 'pointer'
}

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
  const [period, setPeriod] = useState('Сегодня')
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [team, setTeam] = useState([])

  const loadTeam = () =>
    api('/api/team')
      .then((d) => setTeam(d.users))
      .catch(() => {})

  const changeRole = (telegramId, newRole) =>
    api('/api/team/role', 'POST', { telegramId, role: newRole })
      .then(loadTeam)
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

  const canSeeTeam = role === 'admin' || role === 'manager'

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
                {['Сегодня', 'Вчера', 'Неделя', 'Месяц'].map((item) => (
                  <button
                    key={item}
                    className={period === item ? 'period active' : 'period'}
                    onClick={() => setPeriod(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="hero-title">Сводка</div>

              <div className="stats-grid">
                <div className="stat-card green">
                  <span>Купили</span>
                  <strong>0 USDT</strong>
                  <small>0 сделок</small>
                </div>
                <div className="stat-card pink">
                  <span>Продали</span>
                  <strong>0 USDT</strong>
                  <small>0 сделок</small>
                </div>
              </div>

              <div className="team-card">
                <div className="team-header">
                  <div className="team-title">Вся команда</div>
                  <div className="team-count">× {team.length}</div>
                </div>
                <div className="team-row">
                  <div>
                    <div className="team-name buy">Купил</div>
                    <div className="team-sub">0 сд. • ср. 0,00</div>
                  </div>
                  <div className="team-value">0 USDT</div>
                </div>
                <div className="divider" />
                <div className="team-row">
                  <div>
                    <div className="team-name sell">Продал</div>
                    <div className="team-sub">0 сд. • ср. 0,00</div>
                  </div>
                  <div className="team-value">0 USDT</div>
                </div>
              </div>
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
              <div className="simple-card">Здесь будут все сделки команды</div>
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