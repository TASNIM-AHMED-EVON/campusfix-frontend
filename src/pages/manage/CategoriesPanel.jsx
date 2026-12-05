import { useState } from 'react';
import client from '../../api/client.js';
import { errorMessage } from '../../api/errors.js';
import useList from '../../hooks/useList.js';

const EMPTY = { name: '', description: '' };

export default function CategoriesPanel() {
  const { items, loading, error, setError, reload } = useList('/api/categories/all', 'Could not load categories.');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  function startEdit(category) {
    setEditingId(category.id);
    setForm({ name: category.name, description: category.description ?? '' });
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
    const body = { name: form.name.trim(), description: form.description.trim() || undefined };
    const ok = await run(() => (editingId
      ? client.put(`/api/categories/${editingId}`, body)
      : client.post('/api/categories', body)));
    if (ok) {
      cancelEdit();
    }
  }

  const toggleActive = (category) => run(() => client.put(`/api/categories/${category.id}`, {
    name: category.name,
    description: category.description ?? undefined,
    active: !category.active,
  }));

  function remove(category) {
    if (window.confirm(`Delete the category ${category.name}?`)) {
      run(() => client.delete(`/api/categories/${category.id}`));
    }
  }

  return (
    <div className="stack">
      {error && <div className="alert" role="alert">{error}</div>}

      <form className="card inline-form" onSubmit={save}>
        <h2>{editingId ? 'Edit category' : 'Add a category'}</h2>
        <div className="field-row">
          <div className="field">
            <label htmlFor="category-name">Category name</label>
            <input id="category-name" required maxLength={50} value={form.name} onChange={change('name')} />
          </div>
          <div className="field">
            <label htmlFor="category-description">Category description</label>
            <input id="category-description" maxLength={255} value={form.description} onChange={change('description')} />
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="submit" disabled={busy}>{editingId ? 'Save changes' : 'Add category'}</button>
          {editingId && <button className="btn btn-secondary" type="button" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <div className="card table-wrap">
        {loading ? <p>Loading...</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Description</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td>{category.description}</td>
                  <td>{category.active ? 'Active' : 'Inactive'}</td>
                  <td className="row-actions">
                    <button className="btn btn-secondary btn-small" onClick={() => startEdit(category)}>Edit</button>
                    <button className="btn btn-secondary btn-small" disabled={busy} onClick={() => toggleActive(category)}>
                      {category.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button className="btn btn-danger btn-small" disabled={busy} onClick={() => remove(category)}>Delete</button>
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
