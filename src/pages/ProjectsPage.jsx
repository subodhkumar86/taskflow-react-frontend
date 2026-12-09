import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { dataCache, projectApi } from '../api/services';
import ConfirmDialog from '../components/ConfirmDialog';
import { PlusIcon, SearchIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProjectsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState(() => dataCache.get('projects:list') || []);
  const [loading, setLoading] = useState(() => !dataCache.get('projects:list'));
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = async (silent = false) => {
    if (!silent && !dataCache.get('projects:list')) {
      setLoading(true);
    }
    try {
      const res = await projectApi.list();
      setProjects(res.data || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load projects.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects(Boolean(dataCache.get('projects:list')));
  }, []);

  const summary = useMemo(() => {
    return projects.reduce(
      (acc, p) => {
        acc.totalTasks += p.tasks_count ?? 0;
        acc.doneTasks += p.done_tasks_count ?? 0;
        acc.overdueTasks += p.overdue_tasks_count ?? 0;
        return acc;
      },
      { totalTasks: 0, doneTasks: 0, overdueTasks: 0 }
    );
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

  const openCreateModal = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description || '');
    setFormError('');
    setShowModal(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Project name is required.');
      return;
    }
    setSaving(true);
    setFormError('');

    try {
      if (editingProject) {
        await projectApi.update(editingProject.id, {
          name: name.trim(),
          description: description.trim() || null,
        });
        toast.success('Project updated.');
      } else {
        await projectApi.create({
          name: name.trim(),
          description: description.trim() || null,
        });
        toast.success('Project created.');
      }
      setShowModal(false);
      await loadProjects();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteProject = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectApi.remove(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Manage projects, track progress, and monitor overdue work.'
              : 'Projects with tasks currently assigned to you.'}
          </p>
        </div>

        {isAdmin && (
          <div className="header-actions">
            <Link to="/tasks/new" className="btn btn-secondary">
              <PlusIcon />
              <span>New Task</span>
            </Link>
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              <PlusIcon />
              <span>New Project</span>
            </button>
          </div>
        )}
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Projects</div>
          <div className="metric-value">{projects.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Tasks</div>
          <div className="metric-value primary">{summary.totalTasks}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Completed</div>
          <div className="metric-value success">{summary.doneTasks}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Overdue</div>
          <div className="metric-value danger">{summary.overdueTasks}</div>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon">
            <SearchIcon />
          </span>
          <input
            id="projects-search"
            name="search"
            type="search"
            className="search-input"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="empty-card">
          <div className="empty-title">Loading projects...</div>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="empty-card">
          <div className="empty-title">
            {projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          </div>
          <p className="empty-text">
            {projects.length === 0
              ? isAdmin
                ? 'Create your first project to start assigning tasks.'
                : 'Projects will appear here once tasks are assigned to you.'
              : 'Try a different search term.'}
          </p>
          {isAdmin && projects.length === 0 && (
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: '1rem' }}
              onClick={openCreateModal}
            >
              Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => {
            const total = project.tasks_count ?? 0;
            const done = project.done_tasks_count ?? 0;
            const overdue = project.overdue_tasks_count ?? 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <div key={project.id} className="project-card">
                <div>
                  <div className="project-card-top">
                    <Link to={`/projects/${project.id}`} className="project-card-title">
                      {project.name}
                    </Link>
                    {overdue > 0 && <span className="overdue-chip">{overdue} overdue</span>}
                  </div>

                  <p className="project-card-desc">
                    {project.description || 'No description added yet.'}
                  </p>

                  <div className="progress-block">
                    <div className="progress-meta">
                      <span>
                        {done} of {total} task{total === 1 ? '' : 's'} done
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${pct === 100 && total > 0 ? 'complete' : ''}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="project-card-footer">
                  <Link to={`/projects/${project.id}`} className="btn btn-secondary btn-sm">
                    Open Project
                  </Link>

                  {isAdmin && (
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => openEditModal(project)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost-danger btn-xs"
                        onClick={() => setDeleteTarget(project)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">
              {editingProject ? 'Edit Project' : 'New Project'}
            </h3>
            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleSaveProject}>
              <div className="form-group">
                <label className="form-label" htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  name="name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mobile App Q3"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="project-desc">
                  Description
                </label>
                <textarea
                  id="project-desc"
                  name="description"
                  rows={3}
                  className="form-control"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary of deliverables..."
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        message={`This will permanently remove "${deleteTarget?.name}" and all tasks inside it.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={confirmDeleteProject}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
