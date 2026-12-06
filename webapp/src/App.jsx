import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'https://p2p-backend-976w.onrender.com'

const tabs = ['Сводка', 'Объявления', 'Стаканы', 'Сделки', 'Карты', 'Настройки']

function App() {
  const [activeTab, setActiveTab] = useState('Сводка')
  const [period, setPeriod] = useState('Сегодня')
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [debug, setDebug] = useState({
    telegram: '...',
    initData: '...',
    user: '...',
    auth: '...'
  })

  useEffect(() => {
    const tg = window.Telegram?.WebApp

    if (!tg) {
      setDebug({
        telegram: 'нет',
        initData: '-',
        user: '-',
        auth: 'не запускался'
      })
      return
    }

    tg.ready()
    tg.expand()
    if (tg.disableVerticalSwipes) tg.disableVerticalSwipes()
    if (tg.setHeaderColor) tg.setHeaderColor('#05070d')
    if (tg.setBackgroundColor) tg.setBackgroundColor('#05070d')

    const tgUser = tg.initDataUnsafe?.user || null
    setUser(tgUser)

    setDebug({
      telegram: 'да',
      initData: tg.initData ? `есть (${tg.initData.length} симв.)` : 'пусто',
      user: tgUser ? tgUser.first_name : 'нет',
      auth: tg.initData ? 'запрос...' : 'нет initData'
    })

    if (!tg.initData) return

    fetch(`${API_URL}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData })
    })
      .then((r) => {
        if (!r.ok) {
          setDebug((d) => ({ ...d, auth: `ошибка ${r.status}` }))
          return null
        }
        return r.json()
      })
      .then((data) => {
        if (data) {
          setRole(data.role)
          setDebug((d) => ({ ...d, auth: 'ok' }))
        }
      })
      .catch((e) => {
        setDebug((d) => ({ ...d, auth: `сбой: ${e.message}` }))
      })
  }, [])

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
                  <div className="team-count">× 0</div>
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

              <div className="simple-card">
                <div>Диагностика (потом уберём)</div>
                <div>Telegram: {debug.telegram}</div>
                <div>initData: {debug.initData}</div>
                <div>Пользователь: {debug.user}</div>
                <div>Backend: {debug.auth}</div>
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
              <div className="simple-card">Уведомления, автоперебив, фильтры и стиль</div>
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