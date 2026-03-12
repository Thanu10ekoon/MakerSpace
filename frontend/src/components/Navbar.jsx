import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const close = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo" onClick={close}>
          MakerSpace
        </Link>
        <button
          className={`navbar-hamburger${menuOpen ? ' open' : ''}`}
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          <span />
          <span />
          <span />
        </button>
        <ul className={`navbar-links${menuOpen ? ' open' : ''}`}>
          <li>
            <NavLink to="/" onClick={close}>Home</NavLink>
          </li>
          <li>
            <NavLink to="/about" onClick={close}>About</NavLink>
          </li>
          <li>
            <NavLink to="/projects" onClick={close}>Projects</NavLink>
          </li>
          {user ? (
            <>
              <li>
                <NavLink to="/members" onClick={close}>Dashboard</NavLink>
              </li>
              <li>
                <button className="btn btn-sm btn-outline" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <NavLink to="/login" onClick={close}>Login</NavLink>
              </li>
              <li>
                <NavLink to="/signup" className="btn btn-sm btn-outline" onClick={close}>
                  Sign Up
                </NavLink>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}
