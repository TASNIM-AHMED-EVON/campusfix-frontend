import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import { AuthContext } from '../context/AuthContext.jsx';
import Navbar from './Navbar.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn() } }));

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
  beforeEach(() => {
    vi.clearAllMocks();
    client.get.mockResolvedValue({ data: { count: 0 } });
  });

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

  it('links to the dashboard, new request and notifications pages', () => {
    renderNavbar({ name: 'Sam', role: 'USER' });

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'New request' })).toHaveAttribute('href', '/requests/new');
    expect(screen.getByRole('link', { name: /Notifications/ })).toHaveAttribute('href', '/notifications');
  });

  it('shows the number of unread notifications', async () => {
    client.get.mockResolvedValue({ data: { count: 3 } });

    renderNavbar({ name: 'Sam', role: 'USER' });

    expect(await screen.findByLabelText('3 unread')).toHaveTextContent('3');
    expect(client.get).toHaveBeenCalledWith('/api/notifications/unread-count');
  });

  it('shows no badge when everything has been read', async () => {
    renderNavbar({ name: 'Sam', role: 'USER' });

    await screen.findByRole('link', { name: /Notifications/ });
    expect(screen.queryByLabelText(/unread/)).not.toBeInTheDocument();
  });

  it('does not ask for notifications when nobody is signed in', () => {
    renderNavbar(null);

    expect(client.get).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();
  });

  it('shows the Manage link to admins only', () => {
    const { unmount } = renderNavbar({ name: 'Ada', role: 'ADMIN' });
    expect(screen.getByRole('link', { name: 'Manage' })).toHaveAttribute('href', '/manage');
    expect(screen.getByRole('link', { name: 'Analytics' })).toHaveAttribute('href', '/analytics');
    unmount();

    renderNavbar({ name: 'Sam', role: 'USER' });
    expect(screen.queryByRole('link', { name: 'Manage' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();
  });
});
