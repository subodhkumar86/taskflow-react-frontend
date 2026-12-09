import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { projectApi } from '../api/services';
import { useAuth } from '../context/AuthContext';

export default function ProjectsPage() {
  const { isAdmin } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectApi.list();
      setProjects(res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const openCreateModal = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setShowModal(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description || '');
    setShowModal(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      if (editingProject) {
        await projectApi.update(editingProject.id, { name, description });
        setFeedback('Project updated successfully.');
      } else {
        await projectApi.create({ name, description });
        setFeedback('Project created successfully.');
      }
      setShowModal(false);
      await loadProjects();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (project) => {
    if (!window.confirm(`Delete project "${project.name}" and all of its tasks?`)) {
      return;
    }

    setError('');
    setFeedback('');
    try {
      await projectApi.remove(project.id);
      setFeedback(`Deleted project "${project.name}".`);
      await loadProjects();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete project.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Create, monitor, and manage projects and task assignments.'
              : 'Projects containing tasks assigned to you.'}
          </p>
        </div>

        {isAdmin && (
          <div className="header-actions">
            <Link to="/tasks/new" className="btn btn-secondary">
              + Create Task
            </Link>
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              + New Project
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {loading ? (
        <div className="card empty-state">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card empty-state">
          <p style={{ marginBottom: isAdmin ? '1rem' : 0 }}>
            {isAdmin
              ? 'No projects created yet. Create your first project to begin assigning tasks.'
              : 'You currently have no projects with assigned tasks.'}
          </p>
          {isAdmin && (
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              + Create First Project
            </button>
          )}
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div key={project.id} className="project-card">
              <div>
                <h3>
                  <Link to={`/projects/${project.id}`} style={{ color: 'var(--text)' }}>
                    {project.name}
                  </Link>
                </h3>
                <p className="project-desc">
                  {project.description || 'No description provided.'}
                </p>

                <div className="stats-row">
                  <span className="stat-chip">
                    {project.tasks_count ?? 0} Task{(project.tasks_count ?? 0) === 1 ? '' : 's'}
                  </span>
                  {(project.done_tasks_count ?? 0) > 0 && (
                    <span className="stat-chip success">
                      {project.done_tasks_count} Done
                    </span>
                  )}
                  {(project.overdue_tasks_count ?? 0) > 0 && (
                    <span className="stat-chip danger">
                      {project.overdue_tasks_count} Overdue
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '0.85rem',
                }}
              >
                <Link to={`/projects/${project.id}`} className="btn btn-primary btn-sm">
                  View Tasks →
                </Link>

                {isAdmin && (
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditModal(project)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleDeleteProject(project)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>
              {editingProject ? 'Edit Project' : 'Create Project'}
            </h2>
            <form onSubmit={handleSaveProject}>
              <div className="form-group">
                <label className="form-label" htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Mobile App V2"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="project-desc">
                  Description
                </label>
                <textarea
                  id="project-desc"
                  rows={4}
                  className="form-control"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope, goals, and key milestones..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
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
    </div>
  );
}
