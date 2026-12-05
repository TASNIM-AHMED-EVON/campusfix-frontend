import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import RequestActions from '../components/RequestActions.jsx';
import FeedbackPanel from '../components/FeedbackPanel.jsx';
import RequestManageActions from '../components/RequestManageActions.jsx';

const humanize = (value) => {
  const text = value.toLowerCase().replace('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '-');

function loadErrorMessage(err) {
  const status = err?.response?.status;
  if (status === 404) {
    return 'This request does not exist.';
  }
  if (status === 403) {
    return 'You do not have access to this request.';
  }
  return errorMessage(err, 'Could not load this request.');
}

export default function RequestDetails() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    client
      .get(`/api/requests/${id}`)
      .then(({ data }) => active && setRequest(data))
      .catch((err) => active && setError(loadErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const location = request
    ? [request.building, request.floor && `Floor ${request.floor}`, request.room].filter(Boolean).join(', ')
    : '';

  return (
    <section>
      <Link className="back-link" to="/dashboard">&larr; Back to dashboard</Link>

      {loading && <p>Loading...</p>}
      {error && <div className="alert" role="alert">{error}</div>}

      {request && (
        <div className="stack">
          <div className="details-header">
            <div>
              <h1>#{request.id} {request.title}</h1>
              <p className="subtitle">{humanize(request.categoryName)} request</p>
            </div>
            <div className="badges">
              <span className={`badge priority-${request.priorityLevel.toLowerCase()}`}>
                {humanize(request.priorityLevel)} priority
              </span>
              <span className={`badge status-${request.status.toLowerCase()}`}>
                {humanize(request.status)}
              </span>
            </div>
          </div>

          <RequestActions request={request} onUpdated={setRequest} />
          <RequestManageActions request={request} />
          <FeedbackPanel request={request} />

          <div className="card">
            <dl className="details">
              <div><dt>Location</dt><dd>{location}</dd></div>
              <div><dt>Severity</dt><dd>{humanize(request.severity)}</dd></div>
              <div><dt>People affected</dt><dd>{request.affectedPeople}</dd></div>
              <div><dt>Requested by</dt><dd>{request.requesterName}</dd></div>
              <div><dt>Assigned to</dt><dd>{request.assignedStaffName ?? 'Not assigned yet'}</dd></div>
              <div><dt>Created</dt><dd>{formatDate(request.createdAt)}</dd></div>
              <div><dt>Resolved</dt><dd>{formatDate(request.resolvedAt)}</dd></div>
              <div><dt>Closed</dt><dd>{formatDate(request.closedAt)}</dd></div>
            </dl>
          </div>

          <div className="card">
            <h2>Description</h2>
            <p className="text-block">{request.description}</p>
          </div>

          {request.resolutionNotes && (
            <div className="card">
              <h2>Resolution notes</h2>
              <p className="text-block">{request.resolutionNotes}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
