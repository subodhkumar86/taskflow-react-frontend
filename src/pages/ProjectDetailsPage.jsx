import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { projectApi, taskApi } from '../api/services';
import TaskTable from '../components/TaskTable';
import { useAuth } from '../context/AuthContext';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const { user, isAdmin } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  const loadProject = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectApi.get(projectId);
      setProject(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load project details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const tasks = project?.tasks || [];

  const stats = useMemo(() => {
    const counts = {
      total: tasks.length,
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0,
      OVERDUE: 0,
      CLOSED: 0,
    };
    for (const t of tasks) {
      if (counts[t.status] !== undefined) {
        counts[t.status] += 1;
      }
    }
    return counts;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (statusFilter !== 'ALL' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, statusFilter, priorityFilter]);

  const handleStatusChange = async (task, newStatus) => {
    setBusyTaskId(task.id);
    setError('');
    setFeedback('');
    try {
      await taskApi.updateStatus(task.id, newStatus);
      setFeedback(`Updated "${task.title}" to ${newStatus}.`);
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to update task status.'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCloseOverdue = async (task) => {
    setBusyTaskId(task.id);
    setError('');
    setFeedback('');
    try {
      await taskApi.closeOverdue(task.id);
      setFeedback(`Closed overdue task "${task.title}".`);
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to close overdue task.'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setBusyTaskId(task.id);
    setError('');
    setFeedback('');
    try {
      await taskApi.remove(task.id);
      setFeedback(`Deleted task "${task.title}".`);
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to delete task.'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleSyncOverdue = async () => {
    setSyncing(true);
    setError('');
    setFeedback('');
    try {
      const res = await taskApi.syncOverdue();
      const count = res.data?.updated_count ?? 0;
      setFeedback(`Overdue check complete (${count} newly marked OVERDUE).`);
      await loadProject();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to sync overdue tasks.'));
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return <div className="card empty-state">Loading project details...</div>;
  }

  if (!project) {
    return (
      <div className="card empty-state">
        <p>{error || 'Project not found.'}</p>
        <Link to="/projects" className="btn btn-secondary">
          ← Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: '0.75rem' }}>
        <Link to="/projects" style={{ fontSize: '0.88rem', color: 'var(--primary)', fontWeight: 600 }}>
          ← Back to Projects
        </Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">
            {project.description || 'No description provided.'}
          </p>
        </div>

        {isAdmin && (
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={syncing}
              onClick={handleSyncOverdue}
            >
              {syncing ? 'Syncing...' : 'Sync Overdue Tasks'}
            </button>
            <Link to={`/projects/${project.id}/tasks/new`} className="btn btn-primary">
              + Create Task
            </Link>
          </div>
        )}
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Tasks</div>
          <div className="kpi-value">{stats.total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">To Do</div>
          <div className="kpi-value">{stats.TODO}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">In Progress</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {stats.IN_PROGRESS}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Done</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            {stats.DONE}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Overdue</div>
          <div className="kpi-value" style={{ color: 'var(--danger)' }}>
            {stats.OVERDUE}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Closed</div>
          <div className="kpi-value" style={{ color: 'var(--text-muted)' }}>
            {stats.CLOSED}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="filter-bar">
        <select
          className="inline-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="DONE">Done</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          className="inline-select"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="ALL">All Priorities</option>
          <option value="HIGH">High Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="LOW">Low Priority</option>
        </select>
      </div>

      <TaskTable
        tasks={filteredTasks}
        currentUser={user}
        isAdmin={isAdmin}
        busyTaskId={busyTaskId}
        onStatusChange={handleStatusChange}
        onCloseOverdue={handleCloseOverdue}
        onDeleteTask={isAdmin ? handleDeleteTask : null}
      />
    </div>
  );
}
