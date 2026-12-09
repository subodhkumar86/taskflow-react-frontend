import React from 'react';

const STATUS_LABELS = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
  OVERDUE: 'Overdue',
  CLOSED: 'Closed',
};

const PRIORITY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

export function StatusBadge({ status }) {
  return (
    <span className={`badge status-${status}`}>
      <span className="badge-dot" />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge priority-${priority}`}>
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDueDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDue(isoString, status) {
  if (!isoString) return '';
  if (status === 'DONE' || status === 'CLOSED') return '';
  const due = new Date(isoString);
  if (Number.isNaN(due.getTime())) return '';

  const diffMs = due.getTime() - Date.now();
  const absDays = Math.round(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
  const absHours = Math.round(Math.abs(diffMs) / (1000 * 60 * 60));

  if (diffMs < 0) {
    if (absDays >= 1) return `${absDays}d overdue`;
    return `${Math.max(1, absHours)}h overdue`;
  }
  if (absDays === 0) return 'Due today';
  if (absDays === 1) return 'Due tomorrow';
  return `In ${absDays}d`;
}
