import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import RequestDetails from './RequestDetails.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn() } }));
vi.mock('../components/RequestManageActions.jsx', () => ({ default: () => null }));
vi.mock('../components/FeedbackPanel.jsx', () => ({ default: () => null }));
vi.mock('../components/RequestActions.jsx', () => ({
  default: ({ request }) => <div>actions panel for request {request.id}</div>,
}));

const request = {
  id: 10, title: 'Wi-Fi down', description: 'Wi-Fi is not working in the lab', categoryId: 3, categoryName: 'NETWORK',
  building: 'CSE Building', floor: '2', room: 'Lab 2', severity: 'HIGH', affectedPeople: 45, priorityScore: 24,
  priorityLevel: 'CRITICAL', status: 'IN_PROGRESS', requesterId: 1, requesterName: 'Sam Rahman',
  assignedStaffId: 7, assignedStaffName: 'Rafi Hasan', resolutionNotes: null,
  createdAt: '2026-11-26T10:00:00Z', updatedAt: '2026-11-26T11:00:00Z', resolvedAt: null, closedAt: null,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/requests/10']}>
      <Routes>
        <Route path="/requests/:id" element={<RequestDetails />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequestDetails page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the request with its priority and status', async () => {
    client.get.mockResolvedValue({ data: request });

    renderPage();

    expect(await screen.findByRole('heading', { name: '#10 Wi-Fi down' })).toBeInTheDocument();
    expect(screen.getByText('Critical priority')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('CSE Building, Floor 2, Lab 2')).toBeInTheDocument();
    expect(screen.getByText('45')).toBeInTheDocument();
    expect(screen.getByText('Sam Rahman')).toBeInTheDocument();
    expect(screen.getByText('Rafi Hasan')).toBeInTheDocument();
    expect(client.get).toHaveBeenCalledWith('/api/requests/10');
  });

  it('says when nobody is assigned yet', async () => {
    client.get.mockResolvedValue({ data: { ...request, status: 'SUBMITTED', assignedStaffId: null, assignedStaffName: null } });

    renderPage();

    expect(await screen.findByText('Not assigned yet')).toBeInTheDocument();
  });

  it('shows the resolution notes once the request is resolved', async () => {
    client.get.mockResolvedValue({
      data: { ...request, status: 'RESOLVED', resolutionNotes: 'Network switch replaced', resolvedAt: '2026-11-26T12:00:00Z' },
    });

    renderPage();

    expect(await screen.findByText('Network switch replaced')).toBeInTheDocument();
  });

  it('does not show a resolution section when there are no notes', async () => {
    client.get.mockResolvedValue({ data: request });

    renderPage();

    await screen.findByRole('heading', { name: '#10 Wi-Fi down' });
    expect(screen.queryByText('Resolution notes')).not.toBeInTheDocument();
  });

  it('explains when the request does not exist', async () => {
    client.get.mockRejectedValue({ response: { status: 404, data: { message: 'Request not found: 10' } } });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('This request does not exist.');
  });

  it('explains when the user may not see the request', async () => {
    client.get.mockRejectedValue({ response: { status: 403, data: { message: 'You cannot view this request' } } });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('You do not have access to this request.');
  });

  it('explains when the server cannot be reached', async () => {
    client.get.mockRejectedValue(new Error('Network Error'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });

  it('links back to the dashboard', async () => {
    client.get.mockResolvedValue({ data: request });

    renderPage();

    expect(await screen.findByRole('link', { name: /Back to dashboard/ })).toHaveAttribute('href', '/dashboard');
  });

  it('shows the actions panel for the loaded request', async () => {
    client.get.mockResolvedValue({ data: request });

    renderPage();

    expect(await screen.findByText('actions panel for request 10')).toBeInTheDocument();
  });
});
