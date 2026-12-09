import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { dataCache, taskApi } from '../api/services';
import ConfirmDialog from '../components/ConfirmDialog';
import EditTaskModal from '../components/EditTaskModal';
import { PlusIcon, RefreshIcon, SearchIcon } from '../components/Icons';
import TaskTable from '../components/TaskTable';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'TODO', label: 'To Do' },
  { key: 'DONE', label: 'Done' },
  { key: 'CLOSED', label: 'Closed' },
];

export default function TasksPage({ mode = 'all' }) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const isMyTasksView = mode === 'mine' || !isAdmin;

  const cacheKey = isMyTasksView ? 'tasks:mine' : 'tasks:all';
  const [tasks, setTasks] = useState(() => dataCache.get(cacheKey) || []);
  const [users, setUsers] = useState(() => dataCache.get('users:list') || []);
  const [loading, setLoading] = useState(() => !dataCache.get(cacheKey));
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = async (silent = false) => {
    if (!silent && !dataCache.get(cacheKey)) {
      setLoading(true);
    }
    try {
      const res = isMyTasksView ? await taskApi.listMine() : await taskApi.listAll();
      setTasks(res.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load tasks.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const cached = dataCache.get(cacheKey);
    if (cached) {
      setTasks(cached);
      setLoading(false);
    }
    loadTasks(Boolean(cached));
    if (isAdmin) {
      taskApi
        .listUsers()
        .then((res) => setUsers(res.data || []))
        .catch(() => {});
    }
  }, [isMyTasksView, isAdmin]);

  const counts = useMemo(() => {
    const map = { ALL: tasks.length, TODO: 0, IN_PROGRESS: 0, DONE: 0, OVERDUE: 0, CLOSED: 0 };
    for (const t of tasks) {
      if (map[t.status] !== undefined) map[t.status] += 1;
    }
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== 'ALL' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) return false;
      if (q) {
        const matchTitle = task.title.toLowerCase().includes(q);
        const matchProj = (task.project?.name || '').toLowerCase().includes(q);
        const matchAssignee = (task.assignee?.name || '').toLowerCase().includes(q);
        if (!matchTitle && !matchProj && !matchAssignee) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, search]);

  const handleStatusChange = async (task, newStatus) => {
    setBusyTaskId(task.id);
    try {
      const res = await taskApi.updateStatus(task.id, newStatus);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.data : t)));
      toast.success(`Status changed to ${newStatus.replace('_', ' ')}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update status.'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleCloseOverdue = async (task) => {
    setBusyTaskId(task.id);
    try {
      const res = await taskApi.closeOverdue(task.id);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.data : t)));
      toast.success(`Closed overdue task "${task.title}".`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not close overdue task.'));
    } finally {
      setBusyTaskId(null);
    }
  };

  const confirmDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskApi.remove(deleteTarget.id);
      const deletedId = deleteTarget.id;
      setTasks((prev) => prev.filter((t) => t.id !== deletedId));
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSyncOverdue = async () => {
    setSyncing(true);
    try {
      const res = await taskApi.syncOverdue();
      const count = res.data?.updated_count ?? 0;
      toast.info(
        count > 0
          ? `${count} task${count === 1 ? '' : 's'} marked overdue.`
          : 'No new overdue tasks found.'
      );
      await loadTasks();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Overdue sync failed.'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isMyTasksView ? 'My Tasks' : 'All Tasks'}</h1>
          <p className="page-subtitle">
            {isMyTasksView
              ? 'Tasks assigned to you across all projects.'
              : 'Track every task, catch overdue deadlines, and close past-due work.'}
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
              <RefreshIcon />
              <span>{syncing ? 'Checking...' : 'Check Overdue'}</span>
            </button>
            <Link to="/tasks/new" className="btn btn-primary">
              <PlusIcon />
              <span>New Task</span>
            </Link>
          </div>
        )}
      </div>

      <div className="tabs-row">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`tab-pill ${statusFilter === tab.key ? 'active' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            <span>{tab.label}</span>
            <span className="tab-count">{counts[tab.key]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">
            <SearchIcon />
          </span>
          <input
            id="tasks-search"
            name="search"
            type="search"
            className="search-input"
            placeholder="Search by task, project, or assignee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          id="tasks-priority"
          name="priority"
          className="filter-select"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="ALL">All Priorities</option>
          <option value="HIGH">High Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="LOW">Low Priority</option>
        </select>
      </div>

      {loading ? (
        <div className="empty-card">
          <div className="empty-title">Loading tasks...</div>
        </div>
      ) : (
        <TaskTable
          tasks={filteredTasks}
          currentUser={user}
          isAdmin={isAdmin}
          showProjectColumn
          busyTaskId={busyTaskId}
          onStatusChange={handleStatusChange}
          onCloseOverdue={handleCloseOverdue}
          onEditTask={isAdmin ? setEditingTask : null}
          onDeleteTask={isAdmin ? setDeleteTarget : null}
        />
      )}

      <EditTaskModal
        task={editingTask}
        users={users}
        onClose={() => setEditingTask(null)}
        onSaved={async () => {
          setEditingTask(null);
          toast.success('Task updated.');
          await loadTasks();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={confirmDeleteTask}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
