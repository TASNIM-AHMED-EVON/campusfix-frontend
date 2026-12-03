import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import { NOTIFICATIONS_CHANGED } from '../hooks/useUnreadCount.js';
import Notifications from './Notifications.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn(), put: vi.fn() } }));

const unread = {
  id: 5, title: 'Request resolved', message: 'Request #10 has been RESOLVED. Please confirm the resolution.',
  requestId: 10, read: false, createdAt: '2026-11-26T10:00:00Z',
};
const read = { id: 4, title: 'Work started', message: 'Request #10 is now IN_PROGRESS.', requestId: 10, read: true, createdAt: '2026-11-25T10:00:00Z' };

const renderPage = () => render(
  <MemoryRouter>
    <Notifications />
  </MemoryRouter>,
);

describe('Notifications page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists the notifications and only offers to mark unread ones as read', async () => {
    client.get.mockResolvedValue({ data: [unread, read] });

    renderPage();

    expect(await screen.findByText('Request resolved')).toBeInTheDocument();
    expect(screen.getByText('Work started')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Mark as read' })).toHaveLength(1);
  });

  it('marks a notification as read and tells the navigation bar', async () => {
    client.get.mockResolvedValue({ data: [unread] });
    client.put.mockResolvedValue({ data: { ...unread, read: true } });
    const listener = vi.fn();
    window.addEventListener(NOTIFICATIONS_CHANGED, listener);
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Mark as read' }));

    expect(client.put).toHaveBeenCalledWith('/api/notifications/5/read');
    expect(screen.queryByRole('button', { name: 'Mark as read' })).not.toBeInTheDocument();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(NOTIFICATIONS_CHANGED, listener);
  });

  it('shows an empty state', async () => {
    client.get.mockResolvedValue({ data: [] });

    renderPage();

    expect(await screen.findByText('No notifications yet.')).toBeInTheDocument();
  });

  it('shows an error when the notifications cannot be loaded', async () => {
    client.get.mockRejectedValue({ response: { status: 500, data: { message: 'An unexpected error occurred' } } });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('An unexpected error occurred');
  });

  it('shows an error when marking as read fails', async () => {
    client.get.mockResolvedValue({ data: [unread] });
    client.put.mockRejectedValue({ response: { status: 403, data: { message: 'This notification belongs to another user' } } });
    const user = userEvent.setup();
    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Mark as read' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('belongs to another user');
    expect(screen.getByRole('button', { name: 'Mark as read' })).toBeInTheDocument();
  });

  it('links a notification to its request', async () => {
    client.get.mockResolvedValue({ data: [unread] });

    renderPage();

    expect(await screen.findByRole('link', { name: 'View request' })).toHaveAttribute('href', '/requests/10');
  });

  it('shows no link when the notification has no request', async () => {
    client.get.mockResolvedValue({ data: [{ ...unread, requestId: null }] });

    renderPage();

    await screen.findByText('Request resolved');
    expect(screen.queryByRole('link', { name: 'View request' })).not.toBeInTheDocument();
  });
});
