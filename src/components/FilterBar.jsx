import CategoryPills from './CategoryPills.jsx';
import { CATEGORIES } from '../data/initialTasks.js';

const STATUS_TABS = ['all', 'active', 'completed'];
const FILTER_CATEGORIES = ['All', ...CATEGORIES];

export default function FilterBar({
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  hasCompleted,
  onClearCompleted,
}) {
  return (
    <div className="filter-section">
      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" aria-label="Filter tasks by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab}
              className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
              onClick={() => onStatusChange(tab)}
            >
              {tab[0].toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <input
            type="search"
            className="input"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search tasks"
          />

          {hasCompleted && (
            <button
              type="button"
              className="btn btn-danger-ghost"
              onClick={onClearCompleted}
            >
              Clear Completed
            </button>
          )}
        </div>
      </div>

      <CategoryPills
        label="Filter"
        options={FILTER_CATEGORIES}
        value={categoryFilter}
        onChange={onCategoryChange}
        ariaLabel="Filter by category"
      />
    </div>
  );
}
