import React from 'react';
import { Link } from 'react-router-dom';
import {
  PriorityBadge,
  StatusBadge,
  formatDueDate,
  formatRelativeDue,
  getInitials,
} from './Badges';

export default function TaskTable({
  tasks,
  currentUser,
  isAdmin,
  showProjectColumn = false,
  busyTaskId = null,
  onStatusChange,
  onCloseOverdue,
  onEditTask,
  onDeleteTask,
}) {
  if (!tasks || tasks.length === 0) {
    return (
      <div className="empty-card">
        <div className="empty-title">No tasks found</div>
        <p className="empty-text">Try adjusting your search or filter criteria.</p>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Task</th>
              {showProjectColumn && <th>Project</th>}
              <th>Assignee</th>
              <th>Priority</th>
              <th>Due Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const isOverdue = task.status === 'OVERDUE';
              const isClosed = task.status === 'CLOSED';
              const canUpdateStatus =
                !isClosed && (isAdmin || Number(task.assigned_to) === Number(currentUser?.id));
              const isBusy = busyTaskId === task.id;
              const relative = formatRelativeDue(task.due_date, task.status);

              return (
                <tr key={task.id} className={isOverdue ? 'row-overdue' : ''}>
                  <td className="col-task">
                    <div className="task-title">{task.title}</div>
                    {task.description && <div className="task-desc">{task.description}</div>}
                  </td>

                  {showProjectColumn && (
                    <td>
                      {task.project ? (
                        <Link to={`/projects/${task.project.id}`} className="project-link">
                          {task.project.name}
                        </Link>
                      ) : (
                        <span className="muted">Project #{task.project_id}</span>
                      )}
                    </td>
                  )}

                  <td>
                    <div className="assignee-cell">
                      <span className="avatar avatar-sm">
                        {getInitials(task.assignee?.name || 'U')}
                      </span>
                      <div>
                        <div className="assignee-name">
                          {task.assignee?.name || `User #${task.assigned_to}`}
                        </div>
                        {task.assignee?.email && (
                          <div className="assignee-email">{task.assignee.email}</div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>
                    <PriorityBadge priority={task.priority} />
                  </td>

                  <td className="col-due">
                    <div className={isOverdue ? 'due-text overdue' : 'due-text'}>
                      {formatDueDate(task.due_date)}
                    </div>
                    {relative && (
                      <div className={`due-rel ${isOverdue ? 'overdue' : ''}`}>{relative}</div>
                    )}
                    {isClosed && task.closer && (
                      <div className="due-rel">Closed by {task.closer.name}</div>
                    )}
                  </td>

                  <td>
                    <StatusBadge status={task.status} />
                    {isOverdue && <div className="rule-hint">WIP disabled</div>}
                  </td>

                  <td className="col-actions">
                    <div className="actions-stack">
                      {canUpdateStatus && (
                        <select
                          id={`task-status-${task.id}`}
                          name={`task-status-${task.id}`}
                          className="status-select"
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          disabled={isBusy}
                          onChange={(e) => onStatusChange(task, e.target.value)}
                        >
                          {isOverdue && (
                            <option value="OVERDUE" disabled>
                              Overdue
                            </option>
                          )}
                          <option value="TODO">To Do</option>
                          <option value="IN_PROGRESS" disabled={isOverdue}>
                            {isOverdue ? 'In Progress (locked)' : 'In Progress'}
                          </option>
                          <option value="DONE">Done</option>
                          {isAdmin && <option value="CLOSED">Closed</option>}
                        </select>
                      )}

                      <div className="action-btn-row">
                        {isAdmin && isOverdue && (
                          <button
                            type="button"
                            className="btn btn-danger btn-xs"
                            disabled={isBusy}
                            onClick={() => onCloseOverdue(task)}
                          >
                            Close Overdue
                          </button>
                        )}
                        {isAdmin && !isClosed && onEditTask && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            disabled={isBusy}
                            onClick={() => onEditTask(task)}
                          >
                            Edit
                          </button>
                        )}
                        {isAdmin && onDeleteTask && (
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-xs"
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
    </div>
  );
}
