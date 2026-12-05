import { useState } from 'react';
import client from '../../api/client.js';
import { errorMessage } from '../../api/errors.js';
import useList from '../../hooks/useList.js';

const ROLES = ['USER', 'MAINTENANCE', 'ADMIN'];
const EMPTY_NEW = { name: '', email: '', password: '', phone: '', role: 'USER' };

export default function UsersPanel() {
  const { items, loading, error, setError, reload } = useList('/api/users', 'Could not load users.');
  const [form, setForm] = useState(EMPTY_NEW);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const changeEdit = (field) => (event) => setEditing({
    ...editing,
    [field]: field === 'active' ? event.target.checked : event.target.value,
  });

  async function run(call) {
    setBusy(true);
    setError('');
    try {
      await call();
      await reload();
      return true;
    } catch (err) {
      setError(errorMessage(err, 'The change could not be saved.'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function create(event) {
    event.preventDefault();
    const ok = await run(() => client.post('/api/users', {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim() || undefined,
      role: form.role,
    }));
    if (ok) {
      setForm(EMPTY_NEW);
    }
  }

  async function saveEdit(event) {
    event.preventDefault();
    const ok = await run(() => client.put(`/api/users/${editing.id}`, {
      name: editing.name.trim(),
      phone: editing.phone.trim() || undefined,
      role: editing.role,
      active: editing.active,
    }));
    if (ok) {
      setEditing(null);
    }
  }

  function remove(user) {
    if (window.confirm(`Delete the account ${user.email}?`)) {
      run(() => client.delete(`/api/users/${user.id}`));
    }
  }

  return (
    <div className="stack">
      {error && <div className="alert" role="alert">{error}</div>}

      <form className="card inline-form" onSubmit={create}>
        <h2>Add a user</h2>
        <div className="field-row">
          <div className="field">
            <label htmlFor="new-user-name">New user name</label>
            <input id="new-user-name" required maxLength={100} value={form.name} onChange={change('name')} />
          </div>
          <div className="field">
            <label htmlFor="new-user-email">New user email</label>
            <input id="new-user-email" type="email" required maxLength={150} value={form.email} onChange={change('email')} />
          </div>
          <div className="field">
            <label htmlFor="new-user-password">New user password</label>
            <input id="new-user-password" type="password" required minLength={8} maxLength={72}
                   value={form.password} onChange={change('password')} />
          </div>
          <div className="field">
            <label htmlFor="new-user-role">New user role</label>
            <select id="new-user-role" value={form.role} onChange={change('role')}>
              {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
            </select>
          </div>
        </div>
        <button className="btn" type="submit" disabled={busy}>Create user</button>
      </form>

      {editing && (
        <form className="card inline-form" onSubmit={saveEdit}>
          <h2>Edit {editing.email}</h2>
          <div className="field-row">
            <div className="field">
              <label htmlFor="edit-user-name">Edit name</label>
              <input id="edit-user-name" required maxLength={100} value={editing.name} onChange={changeEdit('name')} />
            </div>
            <div className="field">
              <label htmlFor="edit-user-phone">Edit phone</label>
              <input id="edit-user-phone" maxLength={30} value={editing.phone} onChange={changeEdit('phone')} />
            </div>
            <div className="field">
              <label htmlFor="edit-user-role">Edit role</label>
              <select id="edit-user-role" value={editing.role} onChange={changeEdit('role')}>
                {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
            </div>
          </div>
          <label className="check">
            <input type="checkbox" checked={editing.active} onChange={changeEdit('active')} /> Account is active
          </label>
          <div className="actions">
            <button className="btn" type="submit" disabled={busy}>Save changes</button>
            <button className="btn btn-secondary" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card table-wrap">
        {loading ? <p>Loading...</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td><span className="badge role-badge">{user.role}</span></td>
                  <td>{user.active ? 'Active' : 'Disabled'}</td>
                  <td className="row-actions">
                    <button className="btn btn-secondary btn-small"
                            onClick={() => setEditing({ id: user.id, email: user.email, name: user.name,
                              phone: user.phone ?? '', role: user.role, active: user.active })}>
                      Edit
                    </button>
                    <button className="btn btn-danger btn-small" disabled={busy} onClick={() => remove(user)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
