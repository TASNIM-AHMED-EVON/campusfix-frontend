import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Edit and delete for a request.
 * The requester may edit or withdraw their own request while it is SUBMITTED; an admin may delete any request.
 * The server enforces the same rules; this component just avoids offering buttons that would fail.
 */
export default function RequestManageActions({ request }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meId, setMeId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client
      .get('/api/users/me')
      .then(({ data }) => active && setMeId(data.id))
      .catch(() => {
        // Without the profile only the admin delete can be offered
      });
    return () => {
      active = false;
    };
  }, []);

  const isAdmin = user.role === 'ADMIN';
  const isRequester = meId !== null && meId === request.requesterId;
  const canEdit = isRequester && request.status === 'SUBMITTED';
  const canDelete = isAdmin || canEdit;

  if (!canEdit && !canDelete) {
    return null;
  }

  async function remove() {
    const question = isRequester
      ? 'Withdraw this request? This cannot be undone.'
      : 'Delete this request and its history? This cannot be undone.';
    if (!window.confirm(question)) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await client.delete(`/api/requests/${request.id}`);
      navigate('/dashboard');
    } catch (err) {
      setError(errorMessage(err, 'The request could not be deleted.'));
      setBusy(false);
    }
  }

  return (
    <section className="card actions-panel">
      <h2>Manage this request</h2>
      {error && <div className="alert" role="alert">{error}</div>}
      <div className="actions">
        {canEdit && <Link className="btn btn-secondary" to={`/requests/${request.id}/edit`}>Edit request</Link>}
        <button className="btn btn-danger" disabled={busy} onClick={remove}>
          {isRequester ? 'Withdraw request' : 'Delete request'}
        </button>
      </div>
    </section>
  );
}
