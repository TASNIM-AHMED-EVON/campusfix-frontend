import { render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import client from '../api/client.js';
import Analytics, { formatHours } from './Analytics.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn() } }));

const analytics = {
  totalRequests: 10,
  openRequests: 4,
  closedRequests: 6,
  averageResolutionHours: 1.5,
  averageRating: 4.33,
  feedbackCount: 3,
  byStatus: { SUBMITTED: 3, ASSIGNED: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 6 },
  bySeverity: { LOW: 1, MEDIUM: 2, HIGH: 4, CRITICAL: 3 },
  byCategory: [{ name: 'NETWORK', count: 7 }, { name: 'PLUMBING', count: 3 }],
  ratingDistribution: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 2 },
  requestsPerDay: [{ date: '2026-12-04', count: 2 }, { date: '2026-12-05', count: 5 }],
  staff: [
    { staffId: 8, name: 'Tania Akter', assigned: 5, active: 0, completed: 5, averageRating: 4.5, ratings: 2 },
    { staffId: 7, name: 'Rafi Hasan', assigned: 7, active: 3, completed: 4, averageRating: null, ratings: 0 },
  ],
};

describe('Analytics page', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the headline numbers', async () => {
    client.get.mockResolvedValue({ data: analytics });
    render(<Analytics />);

    expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeInTheDocument();
    expect(client.get).toHaveBeenCalledWith('/api/admin/analytics');
    const kpi = (label) => screen.getByText(label).closest('.kpi');
    expect(within(kpi('Total requests')).getByText('10')).toBeInTheDocument();
    expect(within(kpi('Open requests')).getByText('4')).toBeInTheDocument();
    expect(within(kpi('Closed requests')).getByText('6')).toBeInTheDocument();
    expect(within(kpi('Average time to resolve')).getByText('1.5 h')).toBeInTheDocument();
    expect(within(kpi('Average rating (3 ratings)')).getByText('4.33')).toBeInTheDocument();
  });

  it('draws the charts with their counts', async () => {
    client.get.mockResolvedValue({ data: analytics });
    render(<Analytics />);

    const byCategory = (await screen.findByRole('heading', { name: 'Requests by category' })).closest('section');
    expect(within(byCategory).getByText('Network')).toBeInTheDocument();
    expect(within(byCategory).getByText('7')).toBeInTheDocument();

    const byStatus = screen.getByRole('heading', { name: 'Requests by status' }).closest('section');
    expect(within(byStatus).getByText('In progress')).toBeInTheDocument();
    expect(within(byStatus).getByText('Closed')).toBeInTheDocument();

    const ratings = screen.getByRole('heading', { name: 'Ratings' }).closest('section');
    expect(within(ratings).getByText('5 stars')).toBeInTheDocument();
    expect(within(ratings).getByText('1 star')).toBeInTheDocument();
  });

  it('lists the maintenance staff with their results', async () => {
    client.get.mockResolvedValue({ data: analytics });
    render(<Analytics />);

    const rows = (await screen.findAllByRole('row')).slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Tania Akter')).toBeInTheDocument();
    expect(within(rows[0]).getByText('4.5 (2)')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Rafi Hasan')).toBeInTheDocument();
    expect(within(rows[1]).getByText('-')).toBeInTheDocument();
  });

  it('copes with a system that has no data yet', async () => {
    client.get.mockResolvedValue({ data: {
      totalRequests: 0, openRequests: 0, closedRequests: 0, averageResolutionHours: null, averageRating: null,
      feedbackCount: 0,
      byStatus: { SUBMITTED: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 },
      bySeverity: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
      byCategory: [], ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      requestsPerDay: [{ date: '2026-12-05', count: 0 }], staff: [],
    } });
    render(<Analytics />);

    expect(await screen.findByText('No ratings yet.')).toBeInTheDocument();
    expect(screen.getByText('No requests have been assigned yet.')).toBeInTheDocument();
    expect(screen.getByText('No requests in the last 14 days.')).toBeInTheDocument();
    expect(screen.getByText('Average rating (0 ratings)')).toBeInTheDocument();
  });

  it('shows the error when the numbers cannot be loaded', async () => {
    client.get.mockRejectedValue({ response: { status: 403, data: { message: 'Access denied' } } });
    render(<Analytics />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Access denied');
  });

  it('formats the resolution time for people', () => {
    expect(formatHours(null)).toBe('-');
    expect(formatHours(0.25)).toBe('15 min');
    expect(formatHours(1.5)).toBe('1.5 h');
    expect(formatHours(30)).toBe('30 h');
  });
});
