import { CATEGORIES } from '../data/initialTasks.js';

const STATUS_TABS = ['all', 'active', 'completed'];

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

        <select
          className="select"
          value={categoryFilter}
          onChange={(event) => onCategoryChange(event.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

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
  );
}
