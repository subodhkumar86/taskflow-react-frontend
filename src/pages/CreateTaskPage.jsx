import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { projectApi, taskApi } from '../api/services';

function defaultDueDateInput() {
  const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function CreateTaskPage() {
  const { projectId: routeProjectId } = useParams();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [projectId, setProjectId] = useState(routeProjectId || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [status, setStatus] = useState('TODO');
  const [dueDate, setDueDate] = useState(defaultDueDateInput);

  useEffect(() => {
    Promise.all([projectApi.list(), taskApi.listUsers()])
      .then(([projectsRes, usersRes]) => {
        const fetchedProjects = projectsRes.data || [];
        const fetchedUsers = usersRes.data || [];
        setProjects(fetchedProjects);
        setUsers(fetchedUsers);

        if (!routeProjectId && fetchedProjects.length > 0) {
          setProjectId(String(fetchedProjects[0].id));
        }

        const firstRegularUser = fetchedUsers.find((u) => u.role === 'user') || fetchedUsers[0];
        if (firstRegularUser) {
          setAssignedTo(String(firstRegularUser.id));
        }
      })
      .catch((err) => {
        setError(extractErrorMessage(err, 'Failed to load projects or users.'));
      })
      .finally(() => setLoading(false));
  }, [routeProjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await taskApi.create({
        project_id: Number(projectId),
        assigned_to: Number(assignedTo),
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status,
        due_date: new Date(dueDate).toISOString(),
      });

      navigate(`/projects/${projectId}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create task.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="card empty-state">Loading form data...</div>;
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <div style={{ marginBottom: '0.75rem' }}>
        <Link
          to={routeProjectId ? `/projects/${routeProjectId}` : '/projects'}
          style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 600 }}
        >
          ← Back
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Create New Task</h1>
          <p className="page-subtitle">
            Assign a task with priority and due date. Past-due non-DONE tasks are automatically marked OVERDUE.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {projects.length === 0 ? (
        <div className="card empty-state">
          <p>Please create a project first before creating tasks.</p>
          <Link to="/projects" className="btn btn-primary">
            Go to Projects
          </Link>
        </div>
      ) : (
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="task-title">
                Task Title *
              </label>
              <input
                id="task-title"
                type="text"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Implement OAuth refresh flow"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-description">
                Description
              </label>
              <textarea
                id="task-description"
                rows={4}
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Acceptance criteria, technical notes, or links..."
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="task-project">
                  Project *
                </label>
                <select
                  id="task-project"
                  className="form-control"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-assignee">
                  Assign To User *
                </label>
                <select
                  id="task-assignee"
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
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="task-priority">
                  Priority *
                </label>
                <select
                  id="task-priority"
                  className="form-control"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  required
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-status">
                  Initial Status *
                </label>
                <select
                  id="task-status"
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  required
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-due-date">
                  Due Date *
                </label>
                <input
                  id="task-due-date"
                  type="datetime-local"
                  className="form-control"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
              <Link
                to={routeProjectId ? `/projects/${routeProjectId}` : '/projects'}
                className="btn btn-secondary"
              >
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
