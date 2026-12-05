import { useEffect, useState } from 'react';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import StarRating from '../components/StarRating.jsx';

const humanize = (value) => {
  const text = String(value).toLowerCase().replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** "45 min" below one hour, "1.5 h" above, and a dash when nothing was resolved yet. */
export function formatHours(hours) {
  if (hours === null || hours === undefined) {
    return '-';
  }
  return hours < 1 ? `${Math.round(hours * 60)} min` : `${hours} h`;
}

const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Horizontal bars drawn with plain CSS, so no chart library is needed. */
function BarList({ title, rows, empty = 'Nothing to show yet.' }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  return (
    <section className="card">
      <h2>{title}</h2>
      {total === 0 ? <p className="empty">{empty}</p> : rows.map((row) => (
        <div className="bar-row" key={row.label}>
          <span className="bar-label" title={row.label}>{row.label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(row.value / max) * 100}%` }} /></span>
          <span className="bar-value">{row.value}</span>
        </div>
      ))}
    </section>
  );
}

function Kpi({ label, children }) {
  return (
    <div className="kpi">
      <div className="kpi-value">{children}</div>
      <div className="kpi-label">{label}</div>
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client
      .get('/api/admin/analytics')
      .then(({ data: result }) => active && setData(result))
      .catch((err) => active && setError(errorMessage(err, 'Could not load the analytics.')));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return <div className="alert" role="alert">{error}</div>;
  }
  if (!data) {
    return <p>Loading...</p>;
  }

  const entries = (counts) => Object.entries(counts).map(([label, value]) => ({ label: humanize(label), value }));

  return (
    <section>
      <h1>Analytics</h1>
      <p className="subtitle">How the maintenance system is doing.</p>

      <div className="kpi-grid">
        <Kpi label="Total requests">{data.totalRequests}</Kpi>
        <Kpi label="Open requests">{data.openRequests}</Kpi>
        <Kpi label="Closed requests">{data.closedRequests}</Kpi>
        <Kpi label="Average time to resolve">{formatHours(data.averageResolutionHours)}</Kpi>
        <Kpi label={data.feedbackCount === 1 ? 'Average rating (1 rating)' : `Average rating (${data.feedbackCount} ratings)`}>
          {data.averageRating === null ? '-' : (
            <>
              {data.averageRating} <StarRating value={data.averageRating} />
            </>
          )}
        </Kpi>
      </div>

      <div className="chart-grid">
        <BarList title="Requests by status" rows={entries(data.byStatus)} />
        <BarList title="Requests by category" rows={data.byCategory.map((item) => ({ label: humanize(item.name), value: item.count }))} />
        <BarList title="Requests by severity" rows={entries(data.bySeverity)} />
        <BarList
          title="Ratings"
          empty="No ratings yet."
          rows={['5', '4', '3', '2', '1'].map((stars) => ({ label: `${stars} ${stars === '1' ? 'star' : 'stars'}`, value: data.ratingDistribution[stars] ?? 0 }))}
        />
      </div>

      <BarList
        title="Requests created, last 14 days"
        empty="No requests in the last 14 days."
        rows={data.requestsPerDay.map((day) => ({ label: shortDate(day.date), value: day.count }))}
      />

      <section className="card table-wrap">
        <h2>Maintenance staff</h2>
        {data.staff.length === 0 ? <p className="empty">No requests have been assigned yet.</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Assigned</th><th>Active</th><th>Completed</th><th>Average rating</th></tr>
            </thead>
            <tbody>
              {data.staff.map((member) => (
                <tr key={member.staffId}>
                  <td>{member.name}</td>
                  <td>{member.assigned}</td>
                  <td>{member.active}</td>
                  <td>{member.completed}</td>
                  <td>{member.averageRating === null ? '-' : `${member.averageRating} (${member.ratings})`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </section>
  );
}
