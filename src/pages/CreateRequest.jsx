import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';

const SEVERITIES = [
  { value: 'LOW', label: 'Low - minor inconvenience' },
  { value: 'MEDIUM', label: 'Medium - affects normal use' },
  { value: 'HIGH', label: 'High - serious disruption' },
  { value: 'CRITICAL', label: 'Critical - safety risk or total outage' },
];

const EMPTY_FORM = {
  categoryId: '',
  title: '',
  description: '',
  building: '',
  floor: '',
  room: '',
  severity: 'MEDIUM',
  affectedPeople: '1',
};

const capitalize = (value) => value.charAt(0) + value.slice(1).toLowerCase();

/** Creates a request, or edits one when the route has an id (/requests/:id/edit). */
export default function CreateRequest() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    let active = true;
    client
      .get('/api/categories')
      .then(({ data }) => active && setCategories(data))
      .catch((err) => active && setLoadError(errorMessage(err, 'Could not load categories.')));
    return () => {
      active = false;
    };
  }, []);

  // Editing starts from what is stored on the request
  useEffect(() => {
    if (!editing) {
      return undefined;
    }
    let active = true;
    client
      .get(`/api/requests/${id}`)
      .then(({ data }) => active && setForm({
        categoryId: String(data.categoryId),
        title: data.title,
        description: data.description,
        building: data.building,
        floor: data.floor ?? '',
        room: data.room ?? '',
        severity: data.severity,
        affectedPeople: String(data.affectedPeople),
      }))
      .catch((err) => active && setLoadError(errorMessage(err, 'Could not load this request.')));
    return () => {
      active = false;
    };
  }, [editing, id]);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (form.description.trim().length < 10) {
      setError('Please describe the problem in at least 10 characters.');
      return;
    }
    const people = Number.parseInt(form.affectedPeople, 10);
    if (!Number.isInteger(people) || people < 1) {
      setError('People affected must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const body = {
        categoryId: Number(form.categoryId),
        title: form.title.trim(),
        description: form.description.trim(),
        building: form.building.trim(),
        floor: form.floor.trim() || undefined,
        room: form.room.trim() || undefined,
        severity: form.severity,
        affectedPeople: people,
      };
      if (editing) {
        await client.put(`/api/requests/${id}`, body);
        navigate(`/requests/${id}`);
        return;
      }
      const { data } = await client.post('/api/requests', body);
      setCreated(data);
    } catch (err) {
      setError(errorMessage(err, editing
        ? 'Could not save the changes. Please try again.'
        : 'Could not submit the request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  function submitAnother() {
    setCreated(null);
    setForm(EMPTY_FORM);
  }

  if (created) {
    return (
      <section className="card">
        <h1>Request #{created.id} submitted</h1>
        <p className="subtitle">An administrator will review it and assign a maintenance staff member.</p>
        <p>
          Priority:{' '}
          <span className={`badge priority-${created.priorityLevel.toLowerCase()}`}>
            {capitalize(created.priorityLevel)}
          </span>
        </p>
        <p>Severity recorded: {capitalize(created.severity)}</p>
        <div className="actions">
          <Link className="btn" to="/dashboard">Back to dashboard</Link>
          <button className="btn btn-secondary" onClick={submitAnother}>Submit another</button>
        </div>
      </section>
    );
  }

  return (
    <section>
      <h1>{editing ? `Edit request #${id}` : 'Report a problem'}</h1>
      <p className="subtitle">
        {editing
          ? 'You can change a request until an administrator assigns it. The priority is recalculated.'
          : 'Tell us what is wrong and where. We calculate the priority automatically.'}
      </p>

      {loadError && <div className="alert" role="alert">{loadError}</div>}

      <form className="card form-wide" onSubmit={handleSubmit}>
        {error && <div className="alert" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" required value={form.categoryId} onChange={update('categoryId')}>
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{capitalize(category.name)}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" required maxLength={150} value={form.title} onChange={update('title')} />
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea id="description" required rows={4} maxLength={2000}
                    value={form.description} onChange={update('description')} />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="building">Building</label>
            <input id="building" required maxLength={100} value={form.building} onChange={update('building')} />
          </div>
          <div className="field">
            <label htmlFor="floor">Floor (optional)</label>
            <input id="floor" maxLength={20} value={form.floor} onChange={update('floor')} />
          </div>
          <div className="field">
            <label htmlFor="room">Room (optional)</label>
            <input id="room" maxLength={50} value={form.room} onChange={update('room')} />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="severity">Severity</label>
            <select id="severity" value={form.severity} onChange={update('severity')}>
              {SEVERITIES.map((severity) => (
                <option key={severity.value} value={severity.value}>{severity.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="affectedPeople">People affected</label>
            <input id="affectedPeople" type="number" min="1" required
                   value={form.affectedPeople} onChange={update('affectedPeople')} />
          </div>
        </div>

        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? (editing ? 'Saving...' : 'Submitting...') : (editing ? 'Save changes' : 'Submit request')}
        </button>
      </form>
    </section>
  );
}
