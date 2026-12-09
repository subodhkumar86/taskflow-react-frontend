import React, { useEffect, useState } from 'react';
import { extractErrorMessage } from '../api/client';
import { taskApi } from '../api/services';

function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function EditTaskModal({ task, users = [], onClose, onSaved }) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [assignedTo, setAssignedTo] = useState(String(task?.assigned_to || ''));
  const [priority, setPriority] = useState(task?.priority || 'MEDIUM');
  const [dueDate, setDueDate] = useState(() => toLocalDateTimeInput(task?.due_date));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!task) return;
    setTitle(task.title || '');
    setDescription(task.description || '');
    setAssignedTo(String(task.assigned_to || ''));
    setPriority(task.priority || 'MEDIUM');
    setDueDate(toLocalDateTimeInput(task.due_date));
    setError('');
  }, [task]);

  if (!task) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    const parsedDue = new Date(dueDate);
    if (!dueDate || Number.isNaN(parsedDue.getTime())) {
      setError('Please enter a valid due date.');
      return;
    }
    setSaving(true);
    setError('');

    try {
      await taskApi.update(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        assigned_to: Number(assignedTo),
        priority,
        due_date: parsedDue.toISOString(),
      });
      onSaved();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update task.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 className="modal-title">Edit Task</h3>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="edit-task-title">
              Title
            </label>
            <input
              id="edit-task-title"
              name="title"
              type="text"
              className="form-control"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="edit-task-desc">
              Description
            </label>
            <textarea
              id="edit-task-desc"
              name="description"
              rows={3}
              className="form-control"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="edit-task-assignee">
                Assignee
              </label>
              <select
                id="edit-task-assignee"
                name="assigned_to"
                className="form-control"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                required
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="edit-task-priority">
                Priority
              </label>
              <select
                id="edit-task-priority"
                name="priority"
                className="form-control"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="edit-task-due">
              Due Date
            </label>
            <input
              id="edit-task-due"
              name="due_date"
              type="datetime-local"
              className="form-control"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
