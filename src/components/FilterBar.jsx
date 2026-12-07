import CategoryPills from './CategoryPills.jsx';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];
const SORT_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'priority', label: 'Priority' },
  { value: 'newest', label: 'Newest' },
  { value: 'id', label: 'ID' },
];

export default function FilterBar({
  categories,
  statusFilter,
  onStatusChange,
  categoryFilter,
  onCategoryChange,
  sortBy,
  onSortChange,
  searchQuery,
  onSearchChange,
  searchInputRef,
  hasCompleted,
  onClearCompleted,
}) {
  const filterCategories = ['All', ...categories];

  return (
    <div className="filter-section">
      <div className="filter-bar">
        <div className="filter-tabs" role="tablist" aria-label="Filter tasks by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.value}
              className={`tab-btn ${statusFilter === tab.value ? 'active' : ''}`}
              onClick={() => onStatusChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="filter-controls">
          <input
            ref={searchInputRef}
            type="search"
            className="input"
            placeholder="Search tasks or #ID..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search tasks"
          />

          <select
            className="select"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value)}
            aria-label="Sort tasks"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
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

      <CategoryPills
        label="Filter"
        options={filterCategories}
        value={categoryFilter}
        onChange={onCategoryChange}
        ariaLabel="Filter by category"
      />
    </div>
  );
}
