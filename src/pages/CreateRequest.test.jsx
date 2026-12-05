import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import client from '../api/client.js';
import CreateRequest from './CreateRequest.jsx';

vi.mock('../api/client.js', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

const categories = [
  { id: 1, name: 'ELECTRICAL', description: 'Lights' },
  { id: 3, name: 'NETWORK', description: 'Wi-Fi' },
];

const created = {
  id: 10, title: 'Wi-Fi down', priorityLevel: 'CRITICAL', severity: 'HIGH', status: 'SUBMITTED',
};

function renderPage() {
  return render(
    <MemoryRouter>
      <CreateRequest />
    </MemoryRouter>,
  );
}

async function fillForm(user, { description = 'Wi-Fi is not working in the lab' } = {}) {
  await screen.findByRole('option', { name: 'Network' });
  await user.selectOptions(screen.getByLabelText('Category'), '3');
  await user.type(screen.getByLabelText('Title'), 'Wi-Fi down');
  await user.type(screen.getByLabelText('Description'), description);
  await user.type(screen.getByLabelText('Building'), 'CSE Building');
  await user.type(screen.getByLabelText('Floor (optional)'), '2');
  await user.type(screen.getByLabelText('Room (optional)'), 'Lab 2');
  await user.selectOptions(screen.getByLabelText('Severity'), 'HIGH');
  await user.clear(screen.getByLabelText('People affected'));
  await user.type(screen.getByLabelText('People affected'), '45');
}

describe('CreateRequest page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client.get.mockResolvedValue({ data: categories });
  });

  it('loads the categories into the form', async () => {
    renderPage();

    expect(await screen.findByRole('option', { name: 'Electrical' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Network' })).toBeInTheDocument();
    expect(client.get).toHaveBeenCalledWith('/api/categories');
  });

  it('sends the request and shows the calculated priority', async () => {
    client.post.mockResolvedValue({ data: created });
    const user = userEvent.setup();
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(client.post).toHaveBeenCalledWith('/api/requests', {
      categoryId: 3,
      title: 'Wi-Fi down',
      description: 'Wi-Fi is not working in the lab',
      building: 'CSE Building',
      floor: '2',
      room: 'Lab 2',
      severity: 'HIGH',
      affectedPeople: 45,
    });
    expect(await screen.findByRole('heading', { name: 'Request #10 submitted' })).toBeInTheDocument();
    expect(screen.getByText('Critical')).toBeInTheDocument();
  });

  it('shows the server message when the request is rejected', async () => {
    client.post.mockRejectedValue({ response: { status: 400, data: { message: 'title is required' } } });
    const user = userEvent.setup();
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('title is required');
  });

  it('does not call the API when the description is too short', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillForm(user, { description: 'too short' });
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(screen.getByRole('alert')).toHaveTextContent('at least 10 characters');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('explains when the categories cannot be loaded', async () => {
    client.get.mockRejectedValue(new Error('Network Error'));

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });

  it('lets the user submit another request after success', async () => {
    client.post.mockResolvedValue({ data: created });
    const user = userEvent.setup();
    renderPage();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit request' }));
    await user.click(await screen.findByRole('button', { name: 'Submit another' }));

    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  it('edits an existing request and saves it with PUT', async () => {
    const existing = {
      id: 10, categoryId: 3, title: 'Wi-Fi down', description: 'Wi-Fi is not working in the lab',
      building: 'CSE Building', floor: '2', room: 'Lab 2', severity: 'HIGH', affectedPeople: 45,
    };
    client.get.mockImplementation((url) => Promise.resolve({
      data: url === '/api/requests/10' ? existing : categories,
    }));
    client.put.mockResolvedValue({ data: { ...existing, title: 'Wi-Fi still down' } });
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/requests/10/edit']}>
        <Routes>
          <Route path="/requests/:id/edit" element={<CreateRequest />} />
          <Route path="/requests/:id" element={<p>details page</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Edit request #10' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue('Wi-Fi down'));
    expect(screen.getByLabelText('Building')).toHaveValue('CSE Building');

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Wi-Fi still down');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(client.put).toHaveBeenCalledWith('/api/requests/10', expect.objectContaining({
      categoryId: 3, title: 'Wi-Fi still down', building: 'CSE Building', severity: 'HIGH', affectedPeople: 45,
    }));
    expect(client.post).not.toHaveBeenCalled();
    expect(await screen.findByText('details page')).toBeInTheDocument();
  });

  it('shows the server message when an edit is refused', async () => {
    const existing = {
      id: 10, categoryId: 3, title: 'Wi-Fi down', description: 'Wi-Fi is not working in the lab',
      building: 'CSE Building', floor: '', room: '', severity: 'HIGH', affectedPeople: 45,
    };
    client.get.mockImplementation((url) => Promise.resolve({
      data: url === '/api/requests/10' ? existing : categories,
    }));
    client.put.mockRejectedValue({ response: { status: 409, data: { message: 'Invalid status transition: cannot edit a request that is ASSIGNED' } } });
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/requests/10/edit']}>
        <Routes>
          <Route path="/requests/:id/edit" element={<CreateRequest />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveValue('Wi-Fi down'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot edit');
  });
});
