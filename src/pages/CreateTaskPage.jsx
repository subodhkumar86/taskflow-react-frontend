import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { dataCache, projectApi, taskApi } from '../api/services';
import { useToast } from '../context/ToastContext';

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
  const toast = useToast();

  const cachedProjects = dataCache.get('projects:list');
  const cachedUsers = dataCache.get('users:list');

  const [projects, setProjects] = useState(() => cachedProjects || []);
  const [users, setUsers] = useState(() => cachedUsers || []);
  const [loading, setLoading] = useState(() => !(cachedProjects && cachedUsers));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [projectId, setProjectId] = useState(
    () => routeProjectId || (cachedProjects?.[0] ? String(cachedProjects[0].id) : '')
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState(() => {
    const def = cachedUsers?.find((u) => u.role === 'user') || cachedUsers?.[0];
    return def ? String(def.id) : '';
  });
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

        const defaultAssignee = fetchedUsers.find((u) => u.role === 'user') || fetchedUsers[0];
        if (defaultAssignee) {
          setAssignedTo(String(defaultAssignee.id));
        }
      })
      .catch((err) => {
        setError(extractErrorMessage(err, 'Could not load projects or users.'));
      })
      .finally(() => setLoading(false));
  }, [routeProjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    const parsedDue = new Date(dueDate);
    if (!dueDate || Number.isNaN(parsedDue.getTime())) {
      setError('Please enter a valid due date.');
      return;
    }
    setSubmitting(true);

    try {
      await taskApi.create({
        project_id: Number(projectId),
        assigned_to: Number(assignedTo),
        title: title.trim(),
        description: description.trim() || null,
        priority,
        status,
        due_date: parsedDue.toISOString(),
      });

      toast.success('Task created and assigned.');
      navigate(`/projects/${projectId}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create task.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="empty-card">
        <div className="empty-title">Loading form...</div>
      </div>
    );
  }

  const backHref = routeProjectId ? `/projects/${routeProjectId}` : '/projects';

  return (
    <div style={{ maxWidth: 680 }}>
      <div className="breadcrumb">
        <Link to={backHref}>Back</Link>
        <span>/</span>
        <span>Create Task</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">Create Task</h1>
          <p className="page-subtitle">
            Assign work to a team member with priority and due date.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {projects.length === 0 ? (
        <div className="empty-card">
          <div className="empty-title">No projects available</div>
          <p className="empty-text">Create a project first before adding tasks.</p>
          <Link to="/projects" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Go to Projects
          </Link>
        </div>
      ) : (
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="task-title">
                Title
              </label>
              <input
                id="task-title"
                name="title"
                type="text"
                className="form-control"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fix checkout timeout on slow connections"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-description">
                Description
              </label>
              <textarea
                id="task-description"
                name="description"
                rows={4}
                className="form-control"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context, expected behavior, or checklist..."
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="task-project">
                  Project
                </label>
                <select
                  id="task-project"
                  name="project_id"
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
                  Assignee
                </label>
                <select
                  id="task-assignee"
                  name="assigned_to"
                  className="form-control"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  required
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="priority-picker">
                {['LOW', 'MEDIUM', 'HIGH'].map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`priority-option ${priority === level ? `active-${level}` : ''}`}
                    onClick={() => setPriority(level)}
                  >
                    {level.charAt(0) + level.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="task-status">
                  Initial Status
                </label>
                <select
                  id="task-status"
                  name="status"
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-due-date">
                  Due Date
                </label>
                <input
                  id="task-due-date"
                  name="due_date"
                  type="datetime-local"
                  className="form-control"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="modal-actions">
              <Link to={backHref} className="btn btn-secondary">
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
