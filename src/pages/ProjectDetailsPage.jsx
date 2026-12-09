import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { dataCache, projectApi, taskApi } from '../api/services';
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

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(() => dataCache.get(`projects:${projectId}`) || null);
  const [users, setUsers] = useState(() => dataCache.get('users:list') || []);
  const [loading, setLoading] = useState(() => !dataCache.get(`projects:${projectId}`));
  const [loadError, setLoadError] = useState('');
  const [busyTaskId, setBusyTaskId] = useState(null);
  const [syncing, setSyncing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProject = async (silent = false) => {
    const cached = dataCache.get(`projects:${projectId}`);
    if (cached && !project) {
      setProject(cached);
    }
    if (!silent && !cached) {
      setLoading(true);
    }
    setLoadError('');
    try {
      const res = await projectApi.get(projectId);
      setProject(res.data);
    } catch (err) {
      if (!cached) {
        setLoadError(extractErrorMessage(err, 'Could not load project.'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const cached = dataCache.get(`projects:${projectId}`);
    setProject(cached || null);
    setLoading(!cached);
    loadProject(Boolean(cached));
    if (isAdmin) {
      taskApi
        .listUsers()
        .then((res) => setUsers(res.data || []))
        .catch(() => {});
    }
  }, [projectId, isAdmin]);

  const tasks = project?.tasks || [];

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
        const matchDesc = (task.description || '').toLowerCase().includes(q);
        const matchAssignee = (task.assignee?.name || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchAssignee) return false;
      }
      return true;
    });
  }, [tasks, statusFilter, priorityFilter, search]);

  const handleStatusChange = async (task, newStatus) => {
    setBusyTaskId(task.id);
    try {
      const res = await taskApi.updateStatus(task.id, newStatus);
      const updated = res.data;
      setProject((prev) =>
        prev
          ? {
              ...prev,
              tasks: (prev.tasks || []).map((t) => (t.id === task.id ? updated : t)),
            }
          : prev
      );
      toast.success(`Updated status to ${newStatus.replace('_', ' ')}.`);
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
      const closed = res.data;
      setProject((prev) =>
        prev
          ? {
              ...prev,
              tasks: (prev.tasks || []).map((t) => (t.id === task.id ? closed : t)),
            }
          : prev
      );
      toast.success(`Closed "${task.title}".`);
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
      setProject((prev) =>
        prev
          ? {
              ...prev,
              tasks: (prev.tasks || []).filter((t) => t.id !== deletedId),
            }
          : prev
      );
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
          : 'All due dates are up to date.'
      );
      await loadProject();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Overdue sync failed.'));
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="empty-card">
        <div className="empty-title">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="empty-card">
        <div className="empty-title">{loadError || 'Project not found'}</div>
        <Link to="/projects" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
          Back to Projects
        </Link>
      </div>
    );
  }

  const pct = counts.ALL > 0 ? Math.round((counts.DONE / counts.ALL) * 100) : 0;

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <span>{project.name}</span>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">
            {project.description || 'No project description.'}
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
              <RefreshIcon />
              <span>{syncing ? 'Checking...' : 'Check Overdue'}</span>
            </button>
            <Link to={`/projects/${project.id}/tasks/new`} className="btn btn-primary">
              <PlusIcon />
              <span>Add Task</span>
            </Link>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div className="progress-meta" style={{ marginBottom: '0.45rem' }}>
          <span style={{ fontWeight: 600, color: 'var(--text)' }}>
            Completion Progress ({counts.DONE}/{counts.ALL} done)
          </span>
          <span style={{ fontWeight: 600 }}>{pct}%</span>
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${pct === 100 && counts.ALL > 0 ? 'complete' : ''}`}
            style={{ width: `${pct}%` }}
          />
        </div>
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
            id="project-tasks-search"
            name="search"
            type="search"
            className="search-input"
            placeholder="Search tasks or assignees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          id="project-tasks-priority"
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

      <TaskTable
        tasks={filteredTasks}
        currentUser={user}
        isAdmin={isAdmin}
        busyTaskId={busyTaskId}
        onStatusChange={handleStatusChange}
        onCloseOverdue={handleCloseOverdue}
        onEditTask={isAdmin ? setEditingTask : null}
        onDeleteTask={isAdmin ? setDeleteTarget : null}
      />

      <EditTaskModal
        task={editingTask}
        users={users}
        onClose={() => setEditingTask(null)}
        onSaved={async () => {
          setEditingTask(null);
          toast.success('Task updated.');
          await loadProject();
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
