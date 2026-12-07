import { useRef, useState } from 'react';
import { formatDateLabel } from '../utils/dateUtils.js';

export default function BackupModal({
  isOpen,
  onClose,
  tasks,
  categories,
  selectedDate,
  onSaveCategories,
  onImportBackup,
}) {
  const [newCategory, setNewCategory] = useState('');
  const [importMode, setImportMode] = useState('merge');
  const [statusNote, setStatusNote] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleAddCategory = (event) => {
    event.preventDefault();
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (categories.some((cat) => cat.toLowerCase() === trimmed.toLowerCase())) {
      setStatusNote(`Category "${trimmed}" already exists.`);
      return;
    }
    onSaveCategories([...categories, trimmed]);
    setNewCategory('');
    setStatusNote(`Added category "${trimmed}".`);
  };

  const handleRemoveCategory = (target) => {
    if (categories.length <= 1) {
      setStatusNote('At least one category must remain.');
      return;
    }
    onSaveCategories(categories.filter((cat) => cat !== target));
  };

  const downloadFile = (filename, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadFile(
      `saravanan-tasks-backup-${selectedDate}.json`,
      JSON.stringify({ categories, todos: tasks }, null, 2),
      'application/json'
    );
    setStatusNote('Downloaded JSON backup.');
  };

  const handleExportMarkdown = () => {
    const dayTasks = tasks.filter(
      (task) =>
        task.startDate === selectedDate ||
        (task.completed && task.completedDate === selectedDate)
    );
    const lines = [
      `# Saravanan Tasks — ${formatDateLabel(selectedDate)}`,
      '',
      ...dayTasks.map((task) => {
        const check = task.completed ? 'x' : ' ';
        const idTag = task.taskNumber ? `#${task.taskNumber} ` : '';
        const desc = task.description ? ` — ${task.description}` : '';
        return `- [${check}] ${idTag}${task.title} (${task.category}, ${task.priority})${desc}`;
      }),
    ];
    downloadFile(
      `tasks-${selectedDate}.md`,
      `${lines.join('\n')}\n`,
      'text/markdown;charset=utf-8'
    );
    setStatusNote('Downloaded Markdown summary.');
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const todos = Array.isArray(parsed) ? parsed : parsed?.todos;
      const importedCategories = Array.isArray(parsed?.categories)
        ? parsed.categories
        : undefined;
      if (!Array.isArray(todos)) {
        setStatusNote('Invalid backup file: expected a JSON array or { todos }.');
        return;
      }
      await onImportBackup({ todos, categories: importedCategories, mode: importMode });
      setStatusNote(`Imported ${todos.length} tasks (${importMode}).`);
    } catch {
      setStatusNote('Could not parse JSON backup file.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Categories and backup settings"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>Categories & Backup</h2>
            <p>Manage custom categories and export/import local data</p>
          </div>
          <button type="button" className="btn btn-compact" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-section">
          <h3>Custom Categories</h3>
          <form className="inline-form" onSubmit={handleAddCategory}>
            <input
              type="text"
              className="input"
              placeholder="New category name..."
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              aria-label="New category name"
            />
            <button type="submit" className="btn btn-compact btn-primary">
              Add Category
            </button>
          </form>

          <div className="category-manage-list">
            {categories.map((cat) => (
              <span key={cat} className="linked-chip">
                <span className="manage-cat-name">{cat}</span>
                <button
                  type="button"
                  className="linked-chip-remove"
                  onClick={() => handleRemoveCategory(cat)}
                  aria-label={`Remove category ${cat}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="modal-section">
          <h3>Export & Import</h3>
          <div className="backup-actions">
            <button type="button" className="btn btn-compact" onClick={handleExportJson}>
              Export JSON Backup
            </button>
            <button type="button" className="btn btn-compact" onClick={handleExportMarkdown}>
              Export Daily Markdown
            </button>
          </div>

          <div className="backup-import-row">
            <select
              className="select"
              value={importMode}
              onChange={(event) => setImportMode(event.target.value)}
              aria-label="Import mode"
            >
              <option value="merge">Merge with existing tasks</option>
              <option value="replace">Replace existing tasks</option>
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-compact btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              Import JSON
            </button>
          </div>
        </div>

        {statusNote && <p className="modal-status">{statusNote}</p>}
      </div>
    </div>
  );
}
