import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import client from '../api/client.js';
import { AuthContext } from '../context/AuthContext.jsx';
import RequestActions from './RequestActions.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

const baseRequest = { id: 10, status: 'SUBMITTED', requesterId: 1, assignedStaffId: null };
const updated = { id: 10, status: 'ASSIGNED' };

const staffList = [
  { id: 7, name: 'Rafi Hasan', email: 'rafi@campus.edu', openRequests: 2 },
  { id: 8, name: 'Tania Akter', email: 'tania@campus.edu', openRequests: 0 },
];

function renderActions({ role, meId, request = {}, onUpdated = vi.fn() }) {
  client.get.mockImplementation((url) => {
    if (url === '/api/users/me') {
      return Promise.resolve({ data: { id: meId, role } });
    }
    if (url === '/api/staff') {
      return Promise.resolve({ data: staffList });
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
  render(
    <AuthContext.Provider value={{ user: { name: 'Tester', role } }}>
      <RequestActions request={{ ...baseRequest, ...request }} onUpdated={onUpdated} />
    </AuthContext.Provider>,
  );
  return onUpdated;
}

describe('RequestActions', () => {
  beforeEach(() => vi.clearAllMocks());

  // ---------- admin ----------

  it('lets an admin assign a submitted request to a staff member', async () => {
    client.put.mockResolvedValue({ data: updated });
    const user = userEvent.setup();
    const onUpdated = renderActions({ role: 'ADMIN', meId: 3 });

    await screen.findByRole('option', { name: 'Rafi Hasan (2 open)' });
    await user.selectOptions(screen.getByLabelText('Assign to'), '7');
    await user.click(screen.getByRole('button', { name: 'Assign' }));

    expect(client.put).toHaveBeenCalledWith('/api/requests/10/assign', { staffId: 7 });
    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(updated));
  });

  it('offers no assignment once the request is already assigned', async () => {
    renderActions({ role: 'ADMIN', meId: 3, request: { status: 'ASSIGNED', assignedStaffId: 7 } });

    await waitFor(() => expect(client.get).toHaveBeenCalledWith('/api/users/me'));
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });

  // ---------- assigned staff ----------

  it('lets the assigned staff member start work', async () => {
    client.post.mockResolvedValue({ data: { id: 10, status: 'IN_PROGRESS' } });
    const user = userEvent.setup();
    const onUpdated = renderActions({ role: 'MAINTENANCE', meId: 7, request: { status: 'ASSIGNED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Start work' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/start');
    await waitFor(() => expect(onUpdated).toHaveBeenCalled());
  });

  it('lets the assigned staff member reject with a reason', async () => {
    client.post.mockResolvedValue({ data: { id: 10, status: 'SUBMITTED' } });
    const user = userEvent.setup();
    renderActions({ role: 'MAINTENANCE', meId: 7, request: { status: 'ASSIGNED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Reject assignment' }));
    await user.type(screen.getByLabelText('Reason'), 'Not my area');
    await user.click(screen.getByRole('button', { name: 'Send rejection' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/reject', { reason: 'Not my area' });
  });

  it('lets the assigned staff member cancel a rejection', async () => {
    const user = userEvent.setup();
    renderActions({ role: 'MAINTENANCE', meId: 7, request: { status: 'ASSIGNED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Reject assignment' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Start work' })).toBeInTheDocument();
  });

  it('lets the assigned staff member resolve with repair notes', async () => {
    client.post.mockResolvedValue({ data: { id: 10, status: 'RESOLVED' } });
    const user = userEvent.setup();
    renderActions({ role: 'MAINTENANCE', meId: 7, request: { status: 'IN_PROGRESS', assignedStaffId: 7 } });

    await user.type(await screen.findByLabelText('Repair notes'), 'Network switch replaced');
    await user.click(screen.getByRole('button', { name: 'Mark resolved' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/resolve', { notes: 'Network switch replaced' });
  });

  it('offers nothing to a staff member who is not assigned to the request', async () => {
    renderActions({ role: 'MAINTENANCE', meId: 8, request: { status: 'ASSIGNED', assignedStaffId: 7 } });

    await waitFor(() => expect(client.get).toHaveBeenCalledWith('/api/users/me'));
    expect(screen.queryByRole('button', { name: 'Start work' })).not.toBeInTheDocument();
  });

  // ---------- requester ----------

  it('lets the requester confirm a resolved request', async () => {
    client.post.mockResolvedValue({ data: { id: 10, status: 'CLOSED' } });
    const user = userEvent.setup();
    renderActions({ role: 'USER', meId: 1, request: { status: 'RESOLVED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Confirm resolution' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/confirm');
  });

  it('lets the requester report that the problem is not fixed', async () => {
    client.post.mockResolvedValue({ data: { id: 10, status: 'SUBMITTED' } });
    const user = userEvent.setup();
    renderActions({ role: 'USER', meId: 1, request: { status: 'RESOLVED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Report problem' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/reopen');
  });

  it('offers the requester nothing before the request is resolved', async () => {
    renderActions({ role: 'USER', meId: 1, request: { status: 'IN_PROGRESS', assignedStaffId: 7 } });

    await waitFor(() => expect(client.get).toHaveBeenCalledWith('/api/users/me'));
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });

  // ---------- errors ----------

  it('shows the server message when an action is refused', async () => {
    client.post.mockRejectedValue({ response: { status: 409, data: { message: 'Invalid status transition: cannot close a request that is SUBMITTED' } } });
    const user = userEvent.setup();
    const onUpdated = renderActions({ role: 'USER', meId: 1, request: { status: 'RESOLVED', assignedStaffId: 7 } });

    await user.click(await screen.findByRole('button', { name: 'Confirm resolution' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid status transition');
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('lists the specialists for the request category first and marks them', async () => {
    client.get.mockImplementation((url) => {
      if (url === '/api/users/me') {
        return Promise.resolve({ data: { id: 3, role: 'ADMIN' } });
      }
      return Promise.resolve({ data: [
        { id: 7, name: 'Rafi Hasan', openRequests: 2, specialties: [{ id: 1, name: 'PLUMBING' }] },
        { id: 8, name: 'Tania Akter', openRequests: 0, specialties: [{ id: 3, name: 'NETWORK' }] },
      ] });
    });
    render(
      <AuthContext.Provider value={{ user: { name: 'Tester', role: 'ADMIN' } }}>
        <RequestActions request={{ ...baseRequest, categoryId: 3 }} onUpdated={vi.fn()} />
      </AuthContext.Provider>,
    );

    await screen.findByRole('option', { name: /Tania Akter/ });
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Select a staff member',
      'Tania Akter (0 open) - specialist',
      'Rafi Hasan (2 open)',
    ]);
  });
});
