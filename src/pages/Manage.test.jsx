import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import client from '../api/client.js';
import Manage from './Manage.jsx';

vi.mock('../api/client.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

const categories = [
  { id: 1, name: 'ELECTRICAL', description: 'Lights', active: true },
  { id: 2, name: 'OLD', description: null, active: false },
];
const locations = [{ id: 1, building: 'CSE Building', floor: '2', room: 'Lab 2', description: null }];
const users = [
  { id: 1, name: 'Ada Admin', email: 'ada@campus.edu', phone: null, role: 'ADMIN', active: true },
  { id: 7, name: 'Rafi Hasan', email: 'rafi@campus.edu', phone: '018', role: 'MAINTENANCE', active: true },
];
const staff = [{ id: 7, name: 'Rafi Hasan', email: 'rafi@campus.edu', openRequests: 0, specialties: [{ id: 1, name: 'ELECTRICAL' }] }];

function mockApi() {
  client.get.mockImplementation((url) => {
    const data = {
      '/api/categories/all': categories,
      '/api/categories': categories.filter((c) => c.active),
      '/api/locations': locations,
      '/api/users': users,
      '/api/staff': staff,
    }[url];
    return data ? Promise.resolve({ data }) : Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe('Manage page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  // ---------- categories ----------

  it('lists every category including inactive ones', async () => {
    render(<Manage />);

    expect(await screen.findByText('ELECTRICAL')).toBeInTheDocument();
    expect(screen.getByText('OLD')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('creates a category', async () => {
    client.post.mockResolvedValue({ data: { id: 5 } });
    const user = userEvent.setup();
    render(<Manage />);
    await screen.findByText('ELECTRICAL');

    await user.type(screen.getByLabelText('Category name'), 'HVAC');
    await user.type(screen.getByLabelText('Category description'), 'Air conditioning');
    await user.click(screen.getByRole('button', { name: 'Add category' }));

    expect(client.post).toHaveBeenCalledWith('/api/categories', { name: 'HVAC', description: 'Air conditioning' });
    await waitFor(() => expect(client.get).toHaveBeenCalledTimes(2));
  });

  it('edits a category with PUT', async () => {
    client.put.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(<Manage />);
    const row = (await screen.findByText('ELECTRICAL')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    await user.clear(screen.getByLabelText('Category description'));
    await user.type(screen.getByLabelText('Category description'), 'Power faults');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(client.put).toHaveBeenCalledWith('/api/categories/1', { name: 'ELECTRICAL', description: 'Power faults' });
  });

  it('deactivates a category', async () => {
    client.put.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(<Manage />);
    const row = (await screen.findByText('ELECTRICAL')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Deactivate' }));

    expect(client.put).toHaveBeenCalledWith('/api/categories/1',
      { name: 'ELECTRICAL', description: 'Lights', active: false });
  });

  it('deletes a category after confirmation', async () => {
    client.delete.mockResolvedValue({});
    const user = userEvent.setup();
    render(<Manage />);
    const row = (await screen.findByText('OLD')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    expect(window.confirm).toHaveBeenCalled();
    expect(client.delete).toHaveBeenCalledWith('/api/categories/2');
  });

  it('does not delete when the admin cancels the confirmation', async () => {
    window.confirm.mockReturnValue(false);
    const user = userEvent.setup();
    render(<Manage />);
    const row = (await screen.findByText('OLD')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    expect(client.delete).not.toHaveBeenCalled();
  });

  it('shows the server message when a category is still in use', async () => {
    client.delete.mockRejectedValue({ response: { status: 409, data: { message: 'Category ELECTRICAL is used by existing requests. Deactivate it instead of deleting it.' } } });
    const user = userEvent.setup();
    render(<Manage />);
    const row = (await screen.findByText('ELECTRICAL')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Deactivate it instead');
  });

  // ---------- locations ----------

  it('creates a location', async () => {
    client.post.mockResolvedValue({ data: { id: 2 } });
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Locations' }));
    await screen.findByText('CSE Building');

    await user.type(screen.getByLabelText('Location building'), 'Library');
    await user.type(screen.getByLabelText('Location floor'), '1');
    await user.click(screen.getByRole('button', { name: 'Add location' }));

    expect(client.post).toHaveBeenCalledWith('/api/locations',
      { building: 'Library', floor: '1', room: undefined, description: undefined });
  });

  it('deletes a location', async () => {
    client.delete.mockResolvedValue({});
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Locations' }));
    const row = (await screen.findByText('CSE Building')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    expect(client.delete).toHaveBeenCalledWith('/api/locations/1');
  });

  // ---------- users ----------

  it('creates a user with a chosen role', async () => {
    client.post.mockResolvedValue({ data: { id: 9 } });
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Users' }));
    await screen.findByText('ada@campus.edu');

    await user.type(screen.getByLabelText('New user name'), 'Tania Akter');
    await user.type(screen.getByLabelText('New user email'), 'tania@campus.edu');
    await user.type(screen.getByLabelText('New user password'), 'secret123');
    await user.selectOptions(screen.getByLabelText('New user role'), 'MAINTENANCE');
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(client.post).toHaveBeenCalledWith('/api/users', {
      name: 'Tania Akter', email: 'tania@campus.edu', password: 'secret123', phone: undefined, role: 'MAINTENANCE',
    });
  });

  it('edits a user and can disable the account', async () => {
    client.put.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Users' }));
    const row = (await screen.findByText('rafi@campus.edu')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByLabelText('Account is active'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(client.put).toHaveBeenCalledWith('/api/users/7',
      { name: 'Rafi Hasan', phone: '018', role: 'MAINTENANCE', active: false });
  });

  it('shows the server message when an admin edits their own role', async () => {
    client.put.mockRejectedValue({ response: { status: 400, data: { message: 'You cannot change your own role or deactivate your own account' } } });
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Users' }));
    const row = (await screen.findByText('ada@campus.edu')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Edit' }));
    await user.selectOptions(screen.getByLabelText('Edit role'), 'USER');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('cannot change your own role');
  });

  it('deletes a user after confirmation', async () => {
    client.delete.mockResolvedValue({});
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Users' }));
    const row = (await screen.findByText('rafi@campus.edu')).closest('tr');

    await user.click(within(row).getByRole('button', { name: 'Delete' }));

    expect(client.delete).toHaveBeenCalledWith('/api/users/7');
  });

  // ---------- staff specialties (many-to-many) ----------

  it('shows the current specialties and saves the new selection', async () => {
    client.put.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    render(<Manage />);
    await user.click(screen.getByRole('tab', { name: 'Staff specialties' }));

    const electrical = await screen.findByLabelText('Rafi Hasan ELECTRICAL');
    await waitFor(() => expect(electrical).toBeChecked());

    await user.click(electrical);
    await user.click(screen.getByRole('button', { name: 'Save specialties for Rafi Hasan' }));

    expect(client.put).toHaveBeenCalledWith('/api/staff/7/specialties', { categoryIds: [] });
    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
  });
});
