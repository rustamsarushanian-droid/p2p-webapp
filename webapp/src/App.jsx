import './App.css'

function App() {
  return (
    <div className="app">
      <div className="phone-frame">
        <div className="topbar">
          <div className="brand">
            <span className="brand-dot" />
            <span>P2P</span>
          </div>
          <div className="status">Онлайн</div>
        </div>

        <main className="content">
          <section className="hero">
            <div className="hero-badge">P2P Mini App</div>
            <h1>Сводка</h1>
            <p>Статистика по сделкам, обороту и команде</p>

            <div className="stats-grid">
              <div className="card">
                <span>Оборот сегодня</span>
                <strong>0 USDT</strong>
              </div>
              <div className="card">
                <span>Сделки сегодня</span>
                <strong>0</strong>
              </div>
              <div className="card">
                <span>Моя прибыль</span>
                <strong>0 USDT</strong>
              </div>
              <div className="card">
                <span>Команда</span>
                <strong>0 чел.</strong>
              </div>
            </div>
          </section>

          <section className="menu">
            <button>Сводка</button>
            <button>Объявления</button>
            <button>Стаканы</button>
            <button>Сделки</button>
            <button>Карты</button>
            <button>Настройки</button>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
