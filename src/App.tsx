import { MovementForm } from "./features/movements/MovementForm";
import { MovementList } from "./features/movements/MovementList";
import { SummaryCards } from "./features/movements/SummaryCards";
import { useMovements } from "./features/movements/useMovements";
import "./App.css";

function App() {
  const { movements, isLoading, error, addMovement, removeMovement } =
    useMovements();

  return (
    <main className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Finanzas personales</p>
          <h1 className="app__title">Tu dinero, claro</h1>
        </div>
      </header>

      <SummaryCards movements={movements} />

      <div className="app__grid">
        <section className="card">
          <h2 className="card__title">Nuevo movimiento</h2>
          <MovementForm onSubmit={addMovement} />
        </section>

        <section className="card">
          <h2 className="card__title">Movimientos</h2>
          {isLoading ? (
            <p className="empty-state">Cargando movimientos...</p>
          ) : (
            <MovementList movements={movements} onDelete={removeMovement} />
          )}
          {error ? <p className="form-error">{error}</p> : null}
        </section>
      </div>
    </main>
  );
}

export default App;
