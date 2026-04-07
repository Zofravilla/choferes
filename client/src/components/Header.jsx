import { NavLink } from 'react-router-dom';
import logo from '../assets/logo.svg';

export default function Header() {
  return (
    <header className="header">
      <div className="header-brand">
        <img src={logo} alt="Zofravilla Logo" className="header-logo" />
        <h1 className="header-title">VENCIMIENTO CHOFERES</h1>
      </div>
      <nav className="header-nav">
        <NavLink
          to="/database"
          className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
        >
          Base de Datos
        </NavLink>
        <NavLink
          to="/abm"
          className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
        >
          Choferes
        </NavLink>
      </nav>
    </header>
  );
}
