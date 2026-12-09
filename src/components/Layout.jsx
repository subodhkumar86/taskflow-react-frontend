import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getInitials } from './Badges';
import { CheckSquareIcon, FolderIcon, LogOutIcon, MenuIcon, PlusIcon } from './Icons';

export default function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">TF</div>
          <div>
            <div className="brand-name">TaskFlow</div>
            <div className="brand-sub">Project Workspace</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Workspace</div>

          <NavLink
            to="/projects"
            onClick={closeSidebar}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <FolderIcon />
            <span>Projects</span>
          </NavLink>

          {isAdmin ? (
            <>
              <NavLink
                to="/tasks"
                onClick={closeSidebar}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <CheckSquareIcon />
                <span>All Tasks</span>
              </NavLink>

              <NavLink
                to="/tasks/new"
                onClick={closeSidebar}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <PlusIcon />
                <span>Create Task</span>
              </NavLink>
            </>
          ) : (
            <NavLink
              to="/my-tasks"
              onClick={closeSidebar}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <CheckSquareIcon />
              <span>My Tasks</span>
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar avatar-dark">{getInitials(user?.name)}</div>
            <div className="user-card-info">
              <div className="user-card-name">{user?.name}</div>
              <div className="user-card-meta">
                <span className={`role-tag role-${user?.role}`}>{user?.role}</span>
              </div>
            </div>
          </div>
          <button type="button" className="btn-signout" onClick={handleLogout}>
            <LogOutIcon />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-header">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <MenuIcon />
          </button>
          <span className="mobile-brand">TaskFlow</span>
          <span className={`role-tag role-${user?.role}`}>{user?.role}</span>
        </header>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}
