import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import { useAuth } from '../context/AuthContext.jsx';

const TITLES = {
  USER: 'My requests',
  MAINTENANCE: 'Requests assigned to me',
  ADMIN: 'All requests, most urgent first',
};

const humanize = (value) => {
  const text = value.toLowerCase().replace('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

function countStatuses(requests, ...statuses) {
  return requests.filter((request) => statuses.includes(request.status)).length;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client
      .get('/api/requests')
      .then(({ data }) => active && setRequests(data))
      .catch((err) => active && setError(errorMessage(err, 'Could not load requests.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () => [
      { label: 'Total', value: requests.length },
      { label: 'Waiting', value: countStatuses(requests, 'SUBMITTED', 'ASSIGNED') },
      { label: 'In progress', value: countStatuses(requests, 'IN_PROGRESS') },
      { label: 'Resolved', value: countStatuses(requests, 'RESOLVED') },
      { label: 'Closed', value: countStatuses(requests, 'CLOSED') },
    ],
    [requests],
  );

  return (
    <section>
      <h1>Welcome, {user.name}</h1>
      <p className="subtitle">{TITLES[user.role] ?? 'Requests'}</p>

      {error && <div className="alert" role="alert">{error}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : (
        !error && (
          <>
            <div className="stats">
              {stats.map((stat) => (
                <div className="card stat" key={stat.label}>
                  <div className="value">{stat.value}</div>
                  <div className="label">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="card table-wrap">
              {requests.length === 0 ? (
                <p className="empty">No requests yet.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Location</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request.id}>
                        <td>{request.id}</td>
                        <td><Link to={`/requests/${request.id}`}>{request.title}</Link></td>
                        <td>{request.categoryName}</td>
                        <td>{[request.building, request.room].filter(Boolean).join(', ')}</td>
                        <td>
                          <span className={`badge priority-${request.priorityLevel.toLowerCase()}`}>
                            {humanize(request.priorityLevel)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge status-${request.status.toLowerCase()}`}>
                            {humanize(request.status)}
                          </span>
                        </td>
                        <td>{new Date(request.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )
      )}
    </section>
  );
}
