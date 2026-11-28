import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

function renderRoute(user, roles) {
  return render(
    <AuthContext.Provider value={{ user }}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/dashboard" element={<p>dashboard page</p>} />
          <Route path="/secret" element={<ProtectedRoute roles={roles}><p>secret content</p></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', () => {
    renderRoute(null);
    expect(screen.getByText('login page')).toBeInTheDocument();
  });

  it('shows the content to a signed-in user', () => {
    renderRoute({ name: 'Sam', role: 'USER' });
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });

  it('redirects a user whose role is not allowed', () => {
    renderRoute({ name: 'Sam', role: 'USER' }, ['ADMIN']);
    expect(screen.getByText('dashboard page')).toBeInTheDocument();
  });

  it('shows the content when the role is allowed', () => {
    renderRoute({ name: 'Ada', role: 'ADMIN' }, ['ADMIN']);
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });
});
