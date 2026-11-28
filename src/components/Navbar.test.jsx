import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { AuthContext } from '../context/AuthContext.jsx';
import Navbar from './Navbar.jsx';

describe('Navbar', () => {
  it('shows the user name and role', () => {
    render(
      <AuthContext.Provider value={{ user: { name: 'Ada', role: 'ADMIN' }, logout: vi.fn() }}>
        <Navbar />
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
  });

  it('logs the user out when the button is clicked', async () => {
    const logout = vi.fn();
    render(
      <AuthContext.Provider value={{ user: { name: 'Ada', role: 'ADMIN' }, logout }}>
        <Navbar />
      </AuthContext.Provider>,
    );

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }));

    expect(logout).toHaveBeenCalledTimes(1);
  });
});
