import FireworksBurst from './FireworksBurst.jsx';
import { useCelebrationBurst } from '../hooks/useCelebrationBurst.js';

export default function SubtaskItem({ subtask, onToggle, onDelete }) {
  const { burstKey, isCelebrating } = useCelebrationBurst(subtask.completed);

  return (
    <li
      className={[
        'subtask-item',
        subtask.completed ? 'completed' : '',
        isCelebrating ? 'celebrating' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isCelebrating && <FireworksBurst key={burstKey} compact />}
      <label className="subtask-label">
        <input
          type="checkbox"
          className="subtask-checkbox"
          checked={subtask.completed}
          onChange={() => onToggle(subtask.id)}
        />
        <span className="subtask-title">{subtask.title}</span>
      </label>
      <button
        type="button"
        className="subtask-remove-btn"
        onClick={() => onDelete(subtask.id)}
        aria-label={`Remove subtask "${subtask.title}"`}
      >
        ×
      </button>
    </li>
  );
}
