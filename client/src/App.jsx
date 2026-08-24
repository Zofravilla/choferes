import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Database from './pages/Database';
import ABMForm from './pages/ABMForm';
import Deposito from './pages/Deposito';

function App() {
  const location = useLocation();
  const isDeposito = location.pathname === '/deposito';

  return (
    <div className="app-container">
      {!isDeposito && <Header />}
      <main className="main-content" style={isDeposito ? { padding: 0, maxWidth: '100%' } : {}}>
        <Routes>
          <Route path="/" element={<Navigate to="/abm" replace />} />
          <Route path="/database" element={<Database />} />
          <Route path="/abm" element={<ABMForm />} />
          <Route path="/deposito" element={<Deposito />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
