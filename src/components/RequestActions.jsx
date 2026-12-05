import { useEffect, useState } from 'react';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Shows only the actions the current user may take on this request right now.
 * The server enforces the same rules; this component just avoids offering buttons that would fail.
 */
export default function RequestActions({ request, onUpdated }) {
  const { user } = useAuth();
  const [me, setMe] = useState(null);
  const [staff, setStaff] = useState([]);
  const [staffId, setStaffId] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canAssign = user.role === 'ADMIN' && request.status === 'SUBMITTED';

  // Staff who specialise in this request's category come first and are marked
  const isSpecialist = (member) => (member.specialties ?? []).some((category) => category.id === request.categoryId);
  const sortedStaff = [...staff].sort((a, b) => Number(isSpecialist(b)) - Number(isSpecialist(a)));
  const isAssignedStaff = user.role === 'MAINTENANCE' && me?.id === request.assignedStaffId;
  const isRequester = me?.id === request.requesterId;

  const canStartOrReject = isAssignedStaff && request.status === 'ASSIGNED';
  const canResolve = isAssignedStaff && request.status === 'IN_PROGRESS';
  const canConfirmOrReopen = isRequester && request.status === 'RESOLVED';

  // The profile gives the user's id, which tells us whether they are the requester or the assigned staff member
  useEffect(() => {
    let active = true;
    client
      .get('/api/users/me')
      .then(({ data }) => active && setMe(data))
      .catch(() => {
        // Without the profile only the admin actions can be offered
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!canAssign) {
      return undefined;
    }
    let active = true;
    client
      .get('/api/staff')
      .then(({ data }) => active && setStaff(data))
      .catch((err) => active && setError(errorMessage(err, 'Could not load the maintenance staff.')));
    return () => {
      active = false;
    };
  }, [canAssign]);

  if (!canAssign && !canStartOrReject && !canResolve && !canConfirmOrReopen) {
    return null;
  }

  async function perform(call) {
    setBusy(true);
    setError('');
    try {
      const { data } = await call();
      onUpdated(data);
      setRejecting(false);
      setReason('');
      setNotes('');
      setStaffId('');
    } catch (err) {
      setError(errorMessage(err, 'The action could not be completed.'));
    } finally {
      setBusy(false);
    }
  }

  const base = `/api/requests/${request.id}`;
  const submit = (call) => (event) => {
    event.preventDefault();
    perform(call);
  };

  return (
    <section className="card actions-panel">
      <h2>Actions</h2>
      {error && <div className="alert" role="alert">{error}</div>}

      {canAssign && (
        <form onSubmit={submit(() => client.put(`${base}/assign`, { staffId: Number(staffId) }))}>
          <div className="field">
            <label htmlFor="staff">Assign to</label>
            <select id="staff" required value={staffId} onChange={(e) => setStaffId(e.target.value)}>
              <option value="">Select a staff member</option>
              {sortedStaff.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.openRequests} open){isSpecialist(member) ? ' - specialist' : ''}
                </option>
              ))}
            </select>
          </div>
          <button className="btn" type="submit" disabled={busy}>Assign</button>
        </form>
      )}

      {canStartOrReject && !rejecting && (
        <div className="actions">
          <button className="btn" disabled={busy} onClick={() => perform(() => client.post(`${base}/start`))}>
            Start work
          </button>
          <button className="btn btn-secondary" disabled={busy} onClick={() => setRejecting(true)}>
            Reject assignment
          </button>
        </div>
      )}

      {canStartOrReject && rejecting && (
        <form onSubmit={submit(() => client.post(`${base}/reject`, { reason }))}>
          <div className="field">
            <label htmlFor="reason">Reason</label>
            <textarea id="reason" required rows={3} maxLength={500}
                      value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="actions">
            <button className="btn" type="submit" disabled={busy}>Send rejection</button>
            <button className="btn btn-secondary" type="button" onClick={() => setRejecting(false)}>Cancel</button>
          </div>
        </form>
      )}

      {canResolve && (
        <form onSubmit={submit(() => client.post(`${base}/resolve`, { notes }))}>
          <div className="field">
            <label htmlFor="notes">Repair notes</label>
            <textarea id="notes" required rows={3} maxLength={2000}
                      value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button className="btn" type="submit" disabled={busy}>Mark resolved</button>
        </form>
      )}

      {canConfirmOrReopen && (
        <div className="actions">
          <button className="btn" disabled={busy} onClick={() => perform(() => client.post(`${base}/confirm`))}>
            Confirm resolution
          </button>
          <button className="btn btn-secondary" disabled={busy} onClick={() => perform(() => client.post(`${base}/reopen`))}>
            Report problem
          </button>
        </div>
      )}
    </section>
  );
}
