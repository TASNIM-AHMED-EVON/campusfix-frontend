import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <span className="brand">CampusFix</span>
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
