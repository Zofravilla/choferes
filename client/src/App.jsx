import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Database from './pages/Database';
import ABMForm from './pages/ABMForm';

function App() {
  return (
    <div className="app-container">
      <Header />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/abm" replace />} />
          <Route path="/database" element={<Database />} />
          <Route path="/abm" element={<ABMForm />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
