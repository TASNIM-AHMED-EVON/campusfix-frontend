import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import client from '../api/client.js';
import { readStoredAuth, storeAuth } from '../api/authStorage.js';
import { AuthProvider, useAuth } from './AuthContext.jsx';

vi.mock('../api/client.js', () => ({ default: { post: vi.fn(), get: vi.fn() } }));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

const loginResponse = {
  data: { token: 'jwt-token', tokenType: 'Bearer', name: 'Sam', email: 'sam@campus.edu', role: 'USER' },
};

describe('AuthContext', () => {
  beforeEach(() => vi.clearAllMocks());

  it('starts logged out', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).toBeNull();
  });

  it('login stores the token and the user', async () => {
    client.post.mockResolvedValue(loginResponse);
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(() => result.current.login('sam@campus.edu', 'secret123'));

    expect(client.post).toHaveBeenCalledWith('/api/auth/login', { email: 'sam@campus.edu', password: 'secret123' });
    expect(result.current.user).toEqual({ name: 'Sam', email: 'sam@campus.edu', role: 'USER' });
    expect(readStoredAuth().token).toBe('jwt-token');
  });

  it('register creates the account and then logs in', async () => {
    client.post.mockResolvedValueOnce({ data: {} }).mockResolvedValueOnce(loginResponse);
    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(() => result.current.register({
      name: 'Sam', email: 'sam@campus.edu', phone: undefined, password: 'secret123',
    }));

    expect(client.post).toHaveBeenNthCalledWith(1, '/api/auth/register', expect.objectContaining({ email: 'sam@campus.edu' }));
    expect(client.post).toHaveBeenNthCalledWith(2, '/api/auth/login', { email: 'sam@campus.edu', password: 'secret123' });
    expect(result.current.user.role).toBe('USER');
  });

  it('logout clears the stored session', () => {
    storeAuth({ token: 't', user: { name: 'Sam', email: 'sam@campus.edu', role: 'USER' } });
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user).not.toBeNull();

    act(() => result.current.logout());

    expect(result.current.user).toBeNull();
    expect(readStoredAuth()).toBeNull();
  });

  it('logs out when the API reports an expired token', () => {
    storeAuth({ token: 't', user: { name: 'Sam', email: 'sam@campus.edu', role: 'USER' } });
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => { window.dispatchEvent(new Event('auth:expired')); });

    expect(result.current.user).toBeNull();
  });
});
