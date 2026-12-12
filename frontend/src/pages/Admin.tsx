import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/RepairSenseLogo_RemovedBackground.png";
import RequestDetailModal from "../components/RequestDetailModal";
import { DEPARTMENTS, STATUSES, STATUS_LABELS } from "../constants/requestOptions";
import {
  deleteRequest,
  deleteUser,
  getHistory,
  getRequests,
  getUsers,
  logoutUser,
  updateRequest,
  updateRequestStatus,
  updateUser,
} from "../services/api";
import type {
  AdminUser,
  HistoryEntry,
  NewRequestInput,
  RepairRequest,
  RequestStatus,
} from "../types/request";
import "./Dashboard.css";
import "../components/Sidebar.css";
import "./Admin.css";

const sections = [
  "Overview",
  "All Requests",
  "Ticket Progress",
  "Ticket History",
  "User Management",
  "Roles & Permissions",
  "Activity Logs",
] as const;
type Section = (typeof sections)[number];

const USER_ROLES = ["Student", "Faculty", "admin"];

export default function Admin() {
  const navigate = useNavigate();

  const [section, setSection] = useState<Section>("Overview");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "all">("all");

  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      setLoading(true);
      setError("");
      const [r, u, h] = await Promise.all([getRequests(), getUsers(), getHistory()]);
      setRequests(r);
      setUsers(u);
      setHistory(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleStatusChange(r: RepairRequest, status: RequestStatus) {
    if (status === r.status) return;

    const remarks = window.prompt(
      `Change "${r.title}" to ${STATUS_LABELS[status]}.\nRemarks (optional):`,
      "",
    );
    if (remarks === null) return; // cancelled

    try {
      setError("");
      const updated = await updateRequestStatus(r.id, status, remarks);
      setRequests((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
      setHistory(await getHistory());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    }
  }

  async function handleDeleteRequest(id: string) {
    const r = requests.find((x) => x.id === id);
    if (!window.confirm(`Delete "${r?.title}"?`)) return;

    try {
      setError("");
      await deleteRequest(id);
      setRequests((prev) => prev.filter((x) => x.id !== id));
      setDetailId(null);
      setHistory(await getHistory());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete request.");
    }
  }

  async function handleUpdateRequest(id: string, input: NewRequestInput) {
    const updated = await updateRequest(id, input);
    setRequests((prev) => prev.map((x) => (x.id === id ? updated : x)));
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;

    try {
      setError("");
      await updateUser(editingUser.user_id, {
        full_name: editingUser.full_name,
        role: editingUser.role,
        department: editingUser.department,
      });
      setUsers((prev) =>
        prev.map((u) => (u.user_id === editingUser.user_id ? editingUser : u)),
      );
      setEditingUser(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save user.");
    }
  }

  async function handleDeleteUser(u: AdminUser) {
    if (!window.confirm(`Delete ${u.full_name}?`)) return;

    try {
      setError("");
      await deleteUser(u.user_id);
      setUsers((prev) => prev.filter((x) => x.user_id !== u.user_id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete user.");
    }
  }

  async function handleLogout() {
    await logoutUser().catch(() => {});
    navigate("/login");
  }

  const count = (s: RequestStatus) => requests.filter((r) => r.status === s).length;

  const ticketView = ["Overview", "All Requests", "Ticket Progress", "Ticket History"].includes(section);

  const visible = requests.filter((r) => {
    const matchesStatus =
      section === "Ticket History"
        ? r.status === "resolved"
        : section !== "Ticket Progress" || statusFilter === "all" || r.status === statusFilter;

    const text = `${r.title} ${r.fullName} ${r.location} ${r.id}`.toLowerCase();
    return matchesStatus && text.includes(query.toLowerCase());
  });

  const detail = requests.find((r) => r.id === detailId) ?? null;

  return (
    <div className="app rs-admin">
      <aside className="sidebar">
        <Link className="brand" to="/">
          <div className="brand-icon">
            <img src={logo} alt="" width={36} />
          </div>
          <div className="brand-text">
            <strong>
              Repair<span>Sense</span>
            </strong>
            <small>Administration</small>
          </div>
        </Link>

        <nav className="nav">
          {sections.map((s) => (
            <button
              key={s}
              className={`nav-item ${section === s ? "active" : ""}`}
              onClick={() => {
                setSection(s);
                setQuery("");
                setStatusFilter("all");
              }}
            >
              {s}
            </button>
          ))}
        </nav>

        <Link className="admin-back" to="/dashboard">
          ← User dashboard
        </Link>
      </aside>

      <main className="main">
        <header className="page-head">
          <div>
            <h1>{section === "Overview" ? "Admin Dashboard" : section}</h1>
            <p>Manage campus maintenance requests and administrative records.</p>
          </div>
          <button className="btn-secondary" type="button" onClick={handleLogout}>
            Log out
          </button>
        </header>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {loading && <p>Loading from database...</p>}

        {!loading && section === "Overview" && (
          <section className="stats">
            <div className="stat"><span>Total Requests</span><strong>{requests.length}</strong></div>
            <div className="stat"><span>Pending</span><strong>{count("pending")}</strong></div>
            <div className="stat"><span>In Progress</span><strong>{count("progress")}</strong></div>
            <div className="stat"><span>Resolved</span><strong>{count("resolved")}</strong></div>
            <div className="stat"><span>Users</span><strong>{users.length}</strong></div>
          </section>
        )}

        {!loading && ticketView && (
          <section className="admin-panel">
            <h2>{section === "Overview" ? "Maintenance requests" : section}</h2>

            <input
              className="admin-search"
              aria-label="Search requests"
              placeholder="Search requests…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            {section === "Ticket Progress" && (
              <label className="admin-progress-filter">
                Status{" "}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as RequestStatus | "all")}
                >
                  <option value="all">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </label>
            )}

            <div className="admin-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ticket / Issue</th>
                    <th>Requester</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.title}</strong>
                        <small>#{r.id} · {r.location}</small>
                      </td>
                      <td>{r.fullName}</td>
                      <td>{r.priority}</td>
                      <td>
                        <select
                          aria-label={`Status for ${r.title}`}
                          value={r.status}
                          onChange={(e) => handleStatusChange(r, e.target.value as RequestStatus)}
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                          ))}
                        </select>

                        {section === "Ticket Progress" && (
                          <ol className="admin-ticket-steps" aria-label="Ticket progress">
                            {STATUSES.map((s, i) => (
                              <li
                                key={s}
                                className={i <= STATUSES.indexOf(r.status) ? "reached" : ""}
                                aria-current={s === r.status ? "step" : undefined}
                              >
                                {STATUS_LABELS[s]}
                              </li>
                            ))}
                          </ol>
                        )}
                      </td>
                      <td>
                        <div className="admin-actions">
                          <button onClick={() => setDetailId(r.id)}>View</button>
                          <button className="danger" onClick={() => handleDeleteRequest(r.id)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visible.length && <p className="admin-empty">No matching requests.</p>}
            </div>
          </section>
        )}

        {!loading && section === "User Management" && (
          <section className="admin-panel">
            <h2>Users</h2>
            <p>Users create their own accounts on the Sign up page.</p>

            <div className="admin-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Tickets</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.user_id}>
                      <td>{u.full_name}</td>
                      <td>{u.email || "—"}</td>
                      <td>{u.role}</td>
                      <td>{u.department}</td>
                      <td>{u.tickets}</td>
                      <td>
                        <div className="admin-actions">
                          <button onClick={() => setEditingUser({ ...u })}>Edit</button>
                          <button className="danger" onClick={() => handleDeleteUser(u)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!users.length && <p className="admin-empty">No users yet.</p>}
            </div>
          </section>
        )}

        {!loading && section === "Roles & Permissions" && (
          <section className="admin-panel">
            <h2>Roles</h2>
            <p>These rules are enforced by the server.</p>
            <div className="admin-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>What they can do</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Student / Faculty</td>
                    <td>Submit requests, view their own requests, edit or delete their own pending requests.</td>
                  </tr>
                  <tr>
                    <td>admin</td>
                    <td>View all requests, change ticket status, delete requests, manage users, view the activity log.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!loading && section === "Activity Logs" && (
          <section className="admin-panel">
            <h2>Ticket history</h2>
            {history.map((h) => (
              <div className="admin-log" key={h.history_id}>
                <strong>
                  #{h.ticket_id} {h.title ?? "(deleted ticket)"}:{" "}
                  {h.old_status ? `${h.old_status} → ${h.new_status}` : h.new_status}
                  {h.remarks ? ` · ${h.remarks}` : ""}
                </strong>
                <small>
                  {h.changed_by} · {new Date(h.created_at).toLocaleString()}
                </small>
              </div>
            ))}
            {!history.length && <p>No activity yet.</p>}
          </section>
        )}
      </main>

      {detail && (
        <RequestDetailModal
          key={detail.id}
          request={detail}
          startInEditMode={false}
          onClose={() => setDetailId(null)}
          onDelete={handleDeleteRequest}
          onUpdate={handleUpdateRequest}
        />
      )}

      {editingUser && (
        <div className="admin-overlay">
          <form className="admin-editor" onSubmit={handleSaveUser} role="dialog" aria-modal="true" aria-label="User editor">
            <h2>Edit user</h2>

            <label>
              Name
              <input
                required
                value={editingUser.full_name}
                onChange={(e) => setEditingUser({ ...editingUser, full_name: e.target.value })}
              />
            </label>

            <label>
              Role
              <select
                value={editingUser.role}
                onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>

            <label>
              Department
              <select
                value={editingUser.department}
                onChange={(e) => setEditingUser({ ...editingUser, department: e.target.value })}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </label>

            <div className="admin-actions">
              <button type="button" onClick={() => setEditingUser(null)}>Cancel</button>
              <button className="btn-primary" type="submit">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}