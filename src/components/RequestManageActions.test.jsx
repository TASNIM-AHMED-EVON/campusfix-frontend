import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import { AuthContext } from '../context/AuthContext.jsx';
import RequestManageActions from './RequestManageActions.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn(), delete: vi.fn() } }));

const submitted = { id: 10, status: 'SUBMITTED', requesterId: 1 };

function renderActions({ role, meId, request = {} }) {
  client.get.mockResolvedValue({ data: { id: meId, role } });
  render(
    <AuthContext.Provider value={{ user: { name: 'Tester', role } }}>
      <MemoryRouter initialEntries={['/requests/10']}>
        <Routes>
          <Route path="/requests/10" element={<RequestManageActions request={{ ...submitted, ...request }} />} />
          <Route path="/dashboard" element={<p>dashboard page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('RequestManageActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('lets the requester edit and withdraw a submitted request', async () => {
    renderActions({ role: 'USER', meId: 1 });

    expect(await screen.findByRole('link', { name: 'Edit request' })).toHaveAttribute('href', '/requests/10/edit');
    expect(screen.getByRole('button', { name: 'Withdraw request' })).toBeInTheDocument();
  });

  it('withdraws the request and returns to the dashboard', async () => {
    client.delete.mockResolvedValue({});
    const user = userEvent.setup();
    renderActions({ role: 'USER', meId: 1 });

    await user.click(await screen.findByRole('button', { name: 'Withdraw request' }));

    expect(client.delete).toHaveBeenCalledWith('/api/requests/10');
    expect(await screen.findByText('dashboard page')).toBeInTheDocument();
  });

  it('does nothing when the requester cancels the confirmation', async () => {
    window.confirm.mockReturnValue(false);
    const user = userEvent.setup();
    renderActions({ role: 'USER', meId: 1 });

    await user.click(await screen.findByRole('button', { name: 'Withdraw request' }));

    expect(client.delete).not.toHaveBeenCalled();
  });

  it('offers the requester nothing once the request is assigned', async () => {
    renderActions({ role: 'USER', meId: 1, request: { status: 'ASSIGNED' } });

    await waitFor(() => expect(client.get).toHaveBeenCalledWith('/api/users/me'));
    expect(screen.queryByText('Manage this request')).not.toBeInTheDocument();
  });

  it('offers other users nothing', async () => {
    renderActions({ role: 'USER', meId: 2 });

    await waitFor(() => expect(client.get).toHaveBeenCalledWith('/api/users/me'));
    expect(screen.queryByText('Manage this request')).not.toBeInTheDocument();
  });

  it('lets an admin delete a request in any status but not edit it', async () => {
    renderActions({ role: 'ADMIN', meId: 3, request: { status: 'IN_PROGRESS' } });

    expect(await screen.findByRole('button', { name: 'Delete request' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit request' })).not.toBeInTheDocument();
  });

  it('shows the server message when the delete is refused', async () => {
    client.delete.mockRejectedValue({ response: { status: 409, data: { message: 'Invalid status transition: cannot delete a request that is ASSIGNED' } } });
    const user = userEvent.setup();
    renderActions({ role: 'USER', meId: 1 });

    await user.click(await screen.findByRole('button', { name: 'Withdraw request' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot delete');
  });
});
