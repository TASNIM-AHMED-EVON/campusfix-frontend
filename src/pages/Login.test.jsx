import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext } from '../context/AuthContext.jsx';
import Login from './Login.jsx';

function renderLogin(login) {
  return render(
    <AuthContext.Provider value={{ user: null, login }}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<p>dashboard page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

async function fillAndSubmit() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Email'), 'sam@campus.edu');
  await user.type(screen.getByLabelText('Password'), 'secret123');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('Login page', () => {
  it('sends the credentials and opens the dashboard', async () => {
    const login = vi.fn().mockResolvedValue({ name: 'Sam' });
    renderLogin(login);

    await fillAndSubmit();

    expect(login).toHaveBeenCalledWith('sam@campus.edu', 'secret123');
    expect(await screen.findByText('dashboard page')).toBeInTheDocument();
  });

  it('shows the message returned by the server when the login fails', async () => {
    const login = vi.fn().mockRejectedValue({ response: { status: 401, data: { message: 'Invalid email or password' } } });
    renderLogin(login);

    await fillAndSubmit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('explains when the server cannot be reached', async () => {
    const login = vi.fn().mockRejectedValue(new Error('Network Error'));
    renderLogin(login);

    await fillAndSubmit();

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server'));
  });

  it('links to the register page', () => {
    renderLogin(vi.fn());
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
  });
});
