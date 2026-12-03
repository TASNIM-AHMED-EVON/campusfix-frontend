import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import { AuthContext } from '../context/AuthContext.jsx';
import Dashboard from './Dashboard.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn() } }));

const request = (overrides) => ({
  id: 1, title: 'Wi-Fi down', categoryName: 'NETWORK', building: 'CSE Building', room: 'Lab 2',
  priorityLevel: 'CRITICAL', status: 'IN_PROGRESS', createdAt: '2026-11-26T10:00:00Z', ...overrides,
});

function renderDashboard(role = 'USER') {
  return render(
    <AuthContext.Provider value={{ user: { name: 'Sam', role } }}>
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('Dashboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists the requests with their priority and status', async () => {
    client.get.mockResolvedValue({ data: [request()] });

    renderDashboard();

    const row = (await screen.findByText('Wi-Fi down')).closest('tr');
    expect(within(row).getByText('Critical')).toBeInTheDocument();
    expect(within(row).getByText('In progress')).toBeInTheDocument();
    expect(within(row).getByText('CSE Building, Lab 2')).toBeInTheDocument();
  });

  it('counts requests by status', async () => {
    client.get.mockResolvedValue({
      data: [
        request({ id: 1, status: 'SUBMITTED' }),
        request({ id: 2, status: 'ASSIGNED' }),
        request({ id: 3, status: 'IN_PROGRESS' }),
        request({ id: 4, status: 'CLOSED' }),
      ],
    });

    renderDashboard();

    const waiting = (await screen.findByText('Waiting')).closest('.stat');
    expect(within(waiting).getByText('2')).toBeInTheDocument();
    const total = screen.getByText('Total').closest('.stat');
    expect(within(total).getByText('4')).toBeInTheDocument();
  });

  it('shows an empty state when there are no requests', async () => {
    client.get.mockResolvedValue({ data: [] });

    renderDashboard();

    expect(await screen.findByText('No requests yet.')).toBeInTheDocument();
  });

  it('shows an error when the requests cannot be loaded', async () => {
    client.get.mockRejectedValue({ response: { status: 500, data: { message: 'An unexpected error occurred' } } });

    renderDashboard();

    expect(await screen.findByRole('alert')).toHaveTextContent('An unexpected error occurred');
  });

  it('describes the list differently for each role', async () => {
    client.get.mockResolvedValue({ data: [] });

    renderDashboard('ADMIN');

    expect(await screen.findByText(/All requests, most urgent first/)).toBeInTheDocument();
  });

  it('links each request to its details page', async () => {
    client.get.mockResolvedValue({ data: [request({ id: 42 })] });

    renderDashboard();

    expect(await screen.findByRole('link', { name: 'Wi-Fi down' })).toHaveAttribute('href', '/requests/42');
  });
});
