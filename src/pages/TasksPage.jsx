import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { taskApi } from '../api/services';
import TaskTable from '../components/TaskTable';
import { useAuth } from '../context/AuthContext';

export default function TasksPage({ mode = 'all' }) {
  const { user, isAdmin } = useAuth();
  const isMyTasksView = mode === 'mine' || !isAdmin;

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const loadTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = isMyTasksView
        ? await taskApi.listMine(params)
        : await taskApi.listAll(params);
      setTasks(res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [isMyTasksView, statusFilter, priorityFilter]);

  const handleStatusChange = async (task, newStatus) => {
    setBusyTaskId(task.id);
    setError('');
    setFeedback('');
    try {
      await taskApi.updateStatus(task.id, newStatus);
      setFeedback(`Updated "${task.title}" to ${newStatus}.`);
      await loadTasks();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update task status.'));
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
      await loadTasks();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to close overdue task.'));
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
      await loadTasks();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete task.'));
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
      setFeedback(`Django overdue scan finished: ${count} task(s) transitioned to OVERDUE.`);
      await loadTasks();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to run overdue sync.'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isMyTasksView ? 'My Assigned Tasks' : 'All Tasks & Overdue Monitor'}
          </h1>
          <p className="page-subtitle">
            {isMyTasksView
              ? 'Update progress on tasks assigned to you. Overdue tasks cannot return to In Progress.'
              : 'Monitor tasks across all projects and close overdue tasks.'}
          </p>
        </div>

        {isAdmin && !isMyTasksView && (
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={syncing}
              onClick={handleSyncOverdue}
            >
              {syncing ? 'Syncing...' : 'Sync Overdue Tasks'}
            </button>
            <Link to="/tasks/new" className="btn btn-primary">
              + Create Task
            </Link>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="filter-bar">
        <select
          className="inline-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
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
          <option value="">All Priorities</option>
          <option value="HIGH">High Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="LOW">Low Priority</option>
        </select>
      </div>

      {loading ? (
        <div className="card empty-state">Loading tasks...</div>
      ) : (
        <TaskTable
          tasks={tasks}
          currentUser={user}
          isAdmin={isAdmin}
          showProjectColumn
          busyTaskId={busyTaskId}
          onStatusChange={handleStatusChange}
          onCloseOverdue={handleCloseOverdue}
          onDeleteTask={isAdmin ? handleDeleteTask : null}
        />
      )}
    </div>
  );
}
