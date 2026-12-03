import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import { NOTIFICATIONS_CHANGED } from '../hooks/useUnreadCount.js';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client
      .get('/api/notifications')
      .then(({ data }) => active && setNotifications(data))
      .catch((err) => active && setError(errorMessage(err, 'Could not load notifications.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function markAsRead(id) {
    setError('');
    try {
      const { data } = await client.put(`/api/notifications/${id}/read`);
      setNotifications((current) => current.map((item) => (item.id === id ? data : item)));
      window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
    } catch (err) {
      setError(errorMessage(err, 'Could not update the notification.'));
    }
  }

  return (
    <section>
      <h1>Notifications</h1>
      <p className="subtitle">Updates about your requests and assignments.</p>

      {error && <div className="alert" role="alert">{error}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : (
        notifications.length === 0 && !error && <p className="empty card">No notifications yet.</p>
      )}

      <ul className="notification-list">
        {notifications.map((item) => (
          <li key={item.id} className={`card notification${item.read ? '' : ' unread'}`}>
            <div>
              <strong>{item.title}</strong>
              <p>{item.message}</p>
              <small>{new Date(item.createdAt).toLocaleString()}</small>
              {item.requestId && (
                <p><Link to={`/requests/${item.requestId}`}>View request</Link></p>
              )}
            </div>
            {!item.read && (
              <button className="btn btn-secondary" onClick={() => markAsRead(item.id)}>
                Mark as read
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
