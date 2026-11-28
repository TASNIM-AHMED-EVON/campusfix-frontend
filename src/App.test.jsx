import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { storeAuth } from './api/authStorage.js';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  it('sends anonymous visitors to the login page', () => {
    renderAt('/dashboard');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows the register page', () => {
    renderAt('/register');
    expect(screen.getByRole('heading', { name: 'Create account' })).toBeInTheDocument();
  });

  it('lets a signed-in user reach the dashboard', () => {
    storeAuth({ token: 't', user: { name: 'Sam', email: 'sam@campus.edu', role: 'USER' } });
    renderAt('/dashboard');
    expect(screen.getByRole('heading', { name: 'Welcome, Sam' })).toBeInTheDocument();
  });
});
