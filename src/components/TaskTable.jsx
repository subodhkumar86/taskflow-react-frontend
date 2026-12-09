import React from 'react';
import { Link } from 'react-router-dom';
import { PriorityBadge, StatusBadge, formatDueDate } from './Badges';

export default function TaskTable({
  tasks,
  currentUser,
  isAdmin,
  showProjectColumn = false,
  busyTaskId = null,
  onStatusChange,
  onCloseOverdue,
  onDeleteTask,
}) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="card empty-state">
        <p style={{ margin: 0 }}>No tasks match the current view.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>Task</th>
            {showProjectColumn && <th>Project</th>}
            <th>Assigned To</th>
            <th>Priority</th>
            <th>Due Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const isOverdue = task.status === 'OVERDUE';
            const isClosed = task.status === 'CLOSED';
            const canUpdateStatus =
              !isClosed && (isAdmin || Number(task.assigned_to) === Number(currentUser?.id));
            const isBusy = busyTaskId === task.id;

            return (
              <tr key={task.id} className={isOverdue ? 'row-overdue' : ''}>
                <td style={{ minWidth: 230 }}>
                  <div className="task-title">{task.title}</div>
                  {task.description && <div className="task-desc">{task.description}</div>}
                </td>

                {showProjectColumn && (
                  <td>
                    {task.project ? (
                      <Link
                        to={`/projects/${task.project.id}`}
                        style={{ color: 'var(--primary)', fontWeight: 600 }}
                      >
                        {task.project.name}
                      </Link>
                    ) : (
                      `Project #${task.project_id}`
                    )}
                  </td>
                )}

                <td>
                  <div style={{ fontWeight: 500 }}>
                    {task.assignee?.name || `User #${task.assigned_to}`}
                  </div>
                  {task.assignee?.email && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {task.assignee.email}
                    </div>
                  )}
                </td>

                <td>
                  <PriorityBadge priority={task.priority} />
                </td>

                <td style={{ whiteSpace: 'nowrap' }}>
                  <div style={{ color: isOverdue ? 'var(--danger)' : 'inherit', fontWeight: isOverdue ? 600 : 400 }}>
                    {formatDueDate(task.due_date)}
                  </div>
                  {isClosed && task.closer && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Closed by {task.closer.name}
                    </div>
                  )}
                </td>

                <td>
                  <StatusBadge status={task.status} />
                  {isOverdue && (
                    <div className="helper-note">Cannot return to WIP</div>
                  )}
                </td>

                <td style={{ minWidth: 185 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {canUpdateStatus && (
                      <select
                        className="inline-select"
                        aria-label={`Change status for ${task.title}`}
                        value={task.status}
                        disabled={isBusy}
                        onChange={(e) => onStatusChange(task, e.target.value)}
                      >
                        {isOverdue && (
                          <option value="OVERDUE" disabled>
                            Overdue (Current)
                          </option>
                        )}
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS" disabled={isOverdue}>
                          In Progress {isOverdue ? '(Blocked for Overdue)' : ''}
                        </option>
                        <option value="DONE">Done</option>
                        {isAdmin && <option value="CLOSED">Closed</option>}
                      </select>
                    )}

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {isAdmin && isOverdue && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => onCloseOverdue(task)}
                        >
                          {isBusy ? 'Closing...' : 'Close Overdue'}
                        </button>
                      )}

                      {isAdmin && onDeleteTask && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => onDeleteTask(task)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
