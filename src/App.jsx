import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

// Temporary page; replaced by the real dashboard in the next frontend step
function DashboardPlaceholder() {
  const { user, logout } = useAuth();
  return (
    <main className="container">
      <h1>Welcome, {user.name}</h1>
      <p className="subtitle">You are signed in as {user.role}. The dashboard is coming next.</p>
      <button className="btn btn-secondary" onClick={logout}>Log out</button>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPlaceholder />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
