import { Routes, Route, NavLink } from 'react-router-dom';
import RegistroForm from './components/RegistroForm';
import Historico from './components/Historico';
import Graficos from './components/Graficos';
import Relatorios from './components/Relatorios';

function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>Glicemia</h1>
        <nav>
          <NavLink to="/">Registro</NavLink>
          <NavLink to="/historico">Histórico</NavLink>
          <NavLink to="/graficos">Gráficos</NavLink>
          <NavLink to="/relatorios">Relatórios</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<RegistroForm />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/graficos" element={<Graficos />} />
          <Route path="/relatorios" element={<Relatorios />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
