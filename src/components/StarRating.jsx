/** Five stars. Read-only when no onChange is given, otherwise the person can pick 1 to 5. */
export default function StarRating({ value = 0, onChange, label = 'Rating' }) {
  const stars = [1, 2, 3, 4, 5];

  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
        {stars.map((star) => (
          <span key={star} className={star <= Math.round(value) ? 'star filled' : 'star'} aria-hidden="true">★</span>
        ))}
      </span>
    );
  }

  return (
    <div className="stars" role="radiogroup" aria-label={label}>
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
          className="star-button"
          onClick={() => onChange(star)}
        >
          <span className={star <= value ? 'star filled' : 'star'} aria-hidden="true">★</span>
        </button>
      ))}
    </div>
  );
}
