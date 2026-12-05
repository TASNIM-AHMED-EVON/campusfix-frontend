import { useEffect, useState } from 'react';
import client from '../api/client.js';
import { errorMessage } from '../api/errors.js';
import StarRating from './StarRating.jsx';

/**
 * Shown on closed requests. The person who reported the problem can rate it once (1-5 stars and an optional comment);
 * everyone who can see the request sees the rating afterwards.
 */
export default function FeedbackPanel({ request }) {
  const closed = request.status === 'CLOSED';
  const [feedback, setFeedback] = useState(null);
  const [meId, setMeId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!closed) {
      return undefined;
    }
    let active = true;
    Promise.all([
      client.get(`/api/requests/${request.id}/feedback`),
      client.get('/api/users/me'),
    ])
      .then(([feedbackResponse, me]) => {
        if (active) {
          // 204 No Content (nothing submitted yet) arrives as an empty body
          setFeedback(feedbackResponse.data || null);
          setMeId(me.data.id);
        }
      })
      .catch(() => {
        // The panel is optional: without it the request page still works
        if (active) {
          setFailed(true);
        }
      })
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [closed, request.id]);

  if (!closed || !loaded || failed) {
    return null;
  }

  async function submit(event) {
    event.preventDefault();
    if (rating === 0) {
      setError('Choose a star rating first.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await client.post(`/api/requests/${request.id}/feedback`, {
        rating,
        comment: comment.trim() || undefined,
      });
      setFeedback(data);
    } catch (err) {
      setError(errorMessage(err, 'Could not save your feedback. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (feedback) {
    return (
      <section className="card">
        <h2>Feedback</h2>
        <StarRating value={feedback.rating} />
        {feedback.comment && <p className="text-block feedback-comment">{feedback.comment}</p>}
      </section>
    );
  }

  if (meId !== null && meId === request.requesterId) {
    return (
      <form className="card" onSubmit={submit}>
        <h2>How did we do?</h2>
        <p className="subtitle">Your request is closed. Rate the repair to help us improve.</p>
        {error && <div className="alert" role="alert">{error}</div>}
        <StarRating value={rating} onChange={setRating} label="Your rating" />
        <div className="field">
          <label htmlFor="feedback-comment">Comment (optional)</label>
          <textarea id="feedback-comment" rows={3} maxLength={500} value={comment}
                    onChange={(event) => setComment(event.target.value)} />
        </div>
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? 'Sending...' : 'Send feedback'}
        </button>
      </form>
    );
  }

  return (
    <section className="card">
      <h2>Feedback</h2>
      <p className="subtitle">The requester has not rated this request yet.</p>
    </section>
  );
}
