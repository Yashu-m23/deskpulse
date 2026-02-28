import './App.css';

function App() {
  return (
    <main className="app-shell">
      <section className="card">
        <p className="eyebrow">Catchup Week Deck</p>
        <h1>Frontend is running</h1>
        <p>
          This is the minimal baseline UI. Backend health endpoint is expected at
          <code> http://localhost:8000/health</code>.
        </p>
      </section>
    </main>
  );
}

export default App;
