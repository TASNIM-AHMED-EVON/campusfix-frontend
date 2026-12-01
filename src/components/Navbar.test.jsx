import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext } from '../context/AuthContext.jsx';
import Navbar from './Navbar.jsx';

function renderNavbar(user, logout = vi.fn()) {
  return render(
    <AuthContext.Provider value={{ user, logout }}>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('Navbar', () => {
  it('shows the user name and role', () => {
    renderNavbar({ name: 'Ada', role: 'ADMIN' });

    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
  });

  it('logs the user out when the button is clicked', async () => {
    const logout = vi.fn();
    renderNavbar({ name: 'Ada', role: 'ADMIN' }, logout);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }));

    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('links to the dashboard and the new request page', () => {
    renderNavbar({ name: 'Sam', role: 'USER' });

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'New request' })).toHaveAttribute('href', '/requests/new');
  });

  it('hides the links when nobody is signed in', () => {
    renderNavbar(null);

    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();
  });
});
