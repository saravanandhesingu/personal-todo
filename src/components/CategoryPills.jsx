export default function CategoryPills({
  options,
  value,
  onChange,
  ariaLabel,
  label,
}) {
  return (
    <div className="category-group">
      {label && <span className="category-group-label">{label}</span>}
      <div className="category-pills" role="radiogroup" aria-label={ariaLabel}>
        {options.map((option) => {
          const isActive = value === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={isActive}
              className={`category-pill ${isActive ? 'active' : ''}`}
              onClick={() => onChange(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
