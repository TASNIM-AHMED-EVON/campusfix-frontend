import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useUnreadCount from '../hooks/useUnreadCount.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const unread = useUnreadCount(Boolean(user));

  return (
    <header className="navbar">
      <div className="nav-left">
        <span className="brand">CampusFix</span>
        {user && (
          <nav className="nav-links">
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/requests/new">New request</NavLink>
            {user.role === 'ADMIN' && <NavLink to="/analytics">Analytics</NavLink>}
            {user.role === 'ADMIN' && <NavLink to="/manage">Manage</NavLink>}
            <NavLink to="/notifications">
              Notifications
              {unread > 0 && <span className="count-badge" aria-label={`${unread} unread`}>{unread}</span>}
            </NavLink>
          </nav>
        )}
      </div>
      {user && (
        <div className="user">
          <span>{user.name}</span>
          <span className="badge role-badge">{user.role}</span>
          <button className="btn btn-secondary" onClick={logout}>Log out</button>
        </div>
      )}
    </header>
  );
}
