import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import client from '../api/client.js';
import FeedbackPanel from './FeedbackPanel.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const closed = { id: 10, status: 'CLOSED', requesterId: 1 };

/** Answers the two calls the panel makes: the request's feedback ('' means 204 No Content) and the profile. */
function mockApi({ feedback = '', meId = 1 } = {}) {
  client.get.mockImplementation((url) => {
    if (url === '/api/requests/10/feedback') {
      return Promise.resolve({ data: feedback, status: feedback ? 200 : 204 });
    }
    if (url === '/api/users/me') {
      return Promise.resolve({ data: { id: meId } });
    }
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe('FeedbackPanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows nothing for a request that is not closed and asks nothing from the API', () => {
    const { container } = render(<FeedbackPanel request={{ ...closed, status: 'RESOLVED' }} />);

    expect(container).toBeEmptyDOMElement();
    expect(client.get).not.toHaveBeenCalled();
  });

  it('lets the requester rate a closed request', async () => {
    mockApi();
    client.post.mockResolvedValue({ data: { id: 3, requestId: 10, rating: 4, comment: 'Fast work' } });
    const user = userEvent.setup();
    render(<FeedbackPanel request={closed} />);

    await screen.findByRole('heading', { name: 'How did we do?' });
    await user.click(screen.getByRole('radio', { name: '4 stars' }));
    await user.type(screen.getByLabelText('Comment (optional)'), '  Fast work ');
    await user.click(screen.getByRole('button', { name: 'Send feedback' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/feedback', { rating: 4, comment: 'Fast work' });
    // The form is replaced by the saved rating
    expect(await screen.findByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument();
    expect(screen.getByText('Fast work')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send feedback' })).not.toBeInTheDocument();
  });

  it('asks for a star rating before sending', async () => {
    mockApi();
    const user = userEvent.setup();
    render(<FeedbackPanel request={closed} />);

    await user.click(await screen.findByRole('button', { name: 'Send feedback' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a star rating');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('sends no comment when it is left empty', async () => {
    mockApi();
    client.post.mockResolvedValue({ data: { id: 3, requestId: 10, rating: 5, comment: null } });
    const user = userEvent.setup();
    render(<FeedbackPanel request={closed} />);

    await user.click(await screen.findByRole('radio', { name: '5 stars' }));
    await user.click(screen.getByRole('button', { name: 'Send feedback' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests/10/feedback', { rating: 5, comment: undefined });
  });

  it('shows the server message when the feedback is refused', async () => {
    mockApi();
    client.post.mockRejectedValue({ response: { status: 409, data: { message: 'This request already has feedback' } } });
    const user = userEvent.setup();
    render(<FeedbackPanel request={closed} />);

    await user.click(await screen.findByRole('radio', { name: '2 stars' }));
    await user.click(screen.getByRole('button', { name: 'Send feedback' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('already has feedback');
    expect(screen.getByRole('button', { name: 'Send feedback' })).toBeEnabled();
  });

  it('shows the existing rating and comment instead of the form', async () => {
    mockApi({ feedback: { id: 3, requestId: 10, rating: 3, comment: 'Took a while' } });
    render(<FeedbackPanel request={closed} />);

    expect(await screen.findByRole('img', { name: '3 out of 5 stars' })).toBeInTheDocument();
    expect(screen.getByText('Took a while')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send feedback' })).not.toBeInTheDocument();
  });

  it('tells others that the requester has not rated yet and offers no form', async () => {
    mockApi({ meId: 99 });
    render(<FeedbackPanel request={closed} />);

    expect(await screen.findByText('The requester has not rated this request yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send feedback' })).not.toBeInTheDocument();
  });

  it('stays hidden when the data cannot be loaded', async () => {
    client.get.mockRejectedValue(new Error('network'));
    const { container } = render(<FeedbackPanel request={closed} />);

    await waitFor(() => expect(client.get).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
