import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div>
      <header className="navbar">
        <div className="navbar-inner">
          <NavLink to="/projects" className="brand">
            <span>TaskFlow</span>
          </NavLink>

          <nav className="nav-links">
            <NavLink
              to="/projects"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Projects
            </NavLink>

            {isAdmin ? (
              <>
                <NavLink
                  to="/tasks"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  All Tasks
                </NavLink>
                <NavLink
                  to="/tasks/new"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  + Create Task
                </NavLink>
              </>
            ) : (
              <NavLink
                to="/my-tasks"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Assigned Tasks
              </NavLink>
            )}
          </nav>

          <div className="user-menu">
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>{user?.name}</div>
              <span className={`role-pill ${user?.role}`}>{user?.role}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="container">{children}</main>
    </div>
  );
}
