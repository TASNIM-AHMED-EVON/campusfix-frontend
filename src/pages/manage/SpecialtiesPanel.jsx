import { useEffect, useState } from 'react';
import client from '../../api/client.js';
import { errorMessage } from '../../api/errors.js';
import useList from '../../hooks/useList.js';

/** Many-to-many: tick the categories each maintenance staff member specialises in. */
export default function SpecialtiesPanel() {
  const staff = useList('/api/staff', 'Could not load the maintenance staff.');
  const categories = useList('/api/categories', 'Could not load categories.');
  const [selected, setSelected] = useState({});
  const [savedId, setSavedId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [saveError, setSaveError] = useState('');

  // Start every row from what the server currently has
  useEffect(() => {
    const next = {};
    staff.items.forEach((member) => {
      next[member.id] = new Set((member.specialties ?? []).map((category) => category.id));
    });
    setSelected(next);
  }, [staff.items]);

  function toggle(staffId, categoryId) {
    const next = new Set(selected[staffId]);
    if (next.has(categoryId)) {
      next.delete(categoryId);
    } else {
      next.add(categoryId);
    }
    setSelected({ ...selected, [staffId]: next });
    setSavedId(null);
  }

  async function save(member) {
    setBusyId(member.id);
    setSaveError('');
    try {
      await client.put(`/api/staff/${member.id}/specialties`, { categoryIds: [...selected[member.id]] });
      setSavedId(member.id);
    } catch (err) {
      setSaveError(errorMessage(err, 'Could not save the specialties.'));
    } finally {
      setBusyId(null);
    }
  }

  const error = staff.error || categories.error || saveError;

  return (
    <div className="stack">
      {error && <div className="alert" role="alert">{error}</div>}
      <p className="subtitle">
        Mark which categories each maintenance staff member is skilled in. Admins see these when assigning a request.
      </p>

      {staff.loading ? <p>Loading...</p> : staff.items.length === 0 && (
        <p className="empty">No maintenance staff yet. Create one in the Users tab with the MAINTENANCE role.</p>
      )}

      {staff.items.map((member) => (
        <div className="card" key={member.id}>
          <h2>{member.name}</h2>
          <p className="subtitle">{member.email}</p>
          <div className="check-grid">
            {categories.items.map((category) => (
              <label className="check" key={category.id}>
                <input
                  type="checkbox"
                  aria-label={`${member.name} ${category.name}`}
                  checked={selected[member.id]?.has(category.id) ?? false}
                  onChange={() => toggle(member.id, category.id)}
                />{' '}
                {category.name}
              </label>
            ))}
          </div>
          <div className="actions">
            <button className="btn" disabled={busyId === member.id} onClick={() => save(member)}
                    aria-label={`Save specialties for ${member.name}`}>
              Save specialties
            </button>
            {savedId === member.id && <span role="status">Saved</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
