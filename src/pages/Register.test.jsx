import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthContext } from '../context/AuthContext.jsx';
import Register from './Register.jsx';

function renderRegister(register) {
  return render(
    <AuthContext.Provider value={{ user: null, register }}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<p>dashboard page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

async function fillForm({ password = 'secret123', confirm = 'secret123' } = {}) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Full name'), 'Sam Rahman');
  await user.type(screen.getByLabelText('Email'), 'sam@campus.edu');
  await user.type(screen.getByLabelText('Password'), password);
  await user.type(screen.getByLabelText('Confirm password'), confirm);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('Register page', () => {
  it('does not call the API when the passwords differ', async () => {
    const register = vi.fn();
    renderRegister(register);

    await fillForm({ confirm: 'different1' });

    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    expect(register).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 8 characters', async () => {
    const register = vi.fn();
    renderRegister(register);

    await fillForm({ password: 'short', confirm: 'short' });

    expect(screen.getByRole('alert')).toHaveTextContent('at least 8 characters');
    expect(register).not.toHaveBeenCalled();
  });

  it('registers and opens the dashboard', async () => {
    const register = vi.fn().mockResolvedValue({ name: 'Sam Rahman' });
    renderRegister(register);

    await fillForm();

    expect(register).toHaveBeenCalledWith({
      name: 'Sam Rahman', email: 'sam@campus.edu', phone: undefined, password: 'secret123',
    });
    expect(await screen.findByText('dashboard page')).toBeInTheDocument();
  });

  it('shows the duplicate email message from the server', async () => {
    const register = vi.fn().mockRejectedValue({
      response: { status: 409, data: { message: 'Email already registered: sam@campus.edu' } },
    });
    renderRegister(register);

    await fillForm();

    expect(await screen.findByRole('alert')).toHaveTextContent('Email already registered');
  });
});
