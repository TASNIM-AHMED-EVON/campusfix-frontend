import { useState } from 'react';
import client from '../../api/client.js';
import { errorMessage } from '../../api/errors.js';
import useList from '../../hooks/useList.js';

const EMPTY = { building: '', floor: '', room: '', description: '' };

export default function LocationsPanel() {
  const { items, loading, error, setError, reload } = useList('/api/locations', 'Could not load locations.');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  function startEdit(location) {
    setEditingId(location.id);
    setForm({
      building: location.building,
      floor: location.floor ?? '',
      room: location.room ?? '',
      description: location.description ?? '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
  }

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

  async function save(event) {
    event.preventDefault();
    const body = {
      building: form.building.trim(),
      floor: form.floor.trim() || undefined,
      room: form.room.trim() || undefined,
      description: form.description.trim() || undefined,
    };
    const ok = await run(() => (editingId
      ? client.put(`/api/locations/${editingId}`, body)
      : client.post('/api/locations', body)));
    if (ok) {
      cancelEdit();
    }
  }

  function remove(location) {
    if (window.confirm(`Delete the location ${location.building} ${location.room}?`)) {
      run(() => client.delete(`/api/locations/${location.id}`));
    }
  }

  return (
    <div className="stack">
      {error && <div className="alert" role="alert">{error}</div>}

      <form className="card inline-form" onSubmit={save}>
        <h2>{editingId ? 'Edit location' : 'Add a location'}</h2>
        <div className="field-row">
          <div className="field">
            <label htmlFor="location-building">Location building</label>
            <input id="location-building" required maxLength={100} value={form.building} onChange={change('building')} />
          </div>
          <div className="field">
            <label htmlFor="location-floor">Location floor</label>
            <input id="location-floor" maxLength={20} value={form.floor} onChange={change('floor')} />
          </div>
          <div className="field">
            <label htmlFor="location-room">Location room</label>
            <input id="location-room" maxLength={50} value={form.room} onChange={change('room')} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="location-description">Location notes</label>
          <input id="location-description" maxLength={255} value={form.description} onChange={change('description')} />
        </div>
        <div className="actions">
          <button className="btn" type="submit" disabled={busy}>{editingId ? 'Save changes' : 'Add location'}</button>
          {editingId && <button className="btn btn-secondary" type="button" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <div className="card table-wrap">
        {loading ? <p>Loading...</p> : (
          <table>
            <thead>
              <tr><th>Building</th><th>Floor</th><th>Room</th><th>Notes</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((location) => (
                <tr key={location.id}>
                  <td>{location.building}</td>
                  <td>{location.floor}</td>
                  <td>{location.room}</td>
                  <td>{location.description}</td>
                  <td className="row-actions">
                    <button className="btn btn-secondary btn-small" onClick={() => startEdit(location)}>Edit</button>
                    <button className="btn btn-danger btn-small" disabled={busy} onClick={() => remove(location)}>Delete</button>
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
