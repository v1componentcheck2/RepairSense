import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuCircleCheck,
  LuClock,
  LuLayoutGrid,
  LuLoader,
  LuPlus,
} from "react-icons/lu";

import EmptyState from "../components/EmptyState";
import NewRequestModal from "../components/NewRequestModal";
import RequestCard from "../components/RequestCard";
import RequestDetailModal from "../components/RequestDetailModal";
import SearchBar from "../components/Searchbar";
import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import TicketHistory from "../components/TicketHistory";

import {
  ApiError,
  createRequest,
  deleteRequest,
  getRequests,
  logoutUser,
  updateRequest,
} from "../services/api";

import type {
  NavFilter,
  NewRequestInput,
  RepairRequest,
  RequestStatus,
} from "../types/request";

import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [filter, setFilter] = useState<NavFilter>("all");
  const [query, setQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openInEditMode, setOpenInEditMode] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Load this user's tickets (admins get all). Not logged in -> go to login.
  useEffect(() => {
    async function loadRequests() {
      try {
        setLoading(true);
        setError("");
        setRequests(await getRequests());
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          navigate("/login");
          return;
        }
        setError(err instanceof Error ? err.message : "Could not load requests.");
      } finally {
        setLoading(false);
      }
    }

    loadRequests();
  }, [navigate]);

  const selectedRequest = requests.find((r) => r.id === selectedId) ?? null;

  const countByStatus = (status: RequestStatus) =>
    requests.filter((r) => r.status === status).length;

  const counts = {
    all: requests.length,
    pending: countByStatus("pending"),
    progress: countByStatus("progress"),
    resolved: countByStatus("resolved"),
  };

  const visibleRequests = requests.filter((r) => {
    const matchesFilter =
      filter === "all" ||
      filter === "ticket-progress" ||
      filter === "history" ||
      r.status === filter;

    const text = `${r.title} ${r.location}`.toLowerCase();
    return matchesFilter && text.includes(query.trim().toLowerCase());
  });

  async function handleAddRequest(input: NewRequestInput) {
    if (saving) return;

    try {
      setSaving(true);
      setError("");
      const created = await createRequest(input);
      setRequests((prev) => [created, ...prev]);
      setIsModalOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create request.";
      setError(message);
      throw new Error(message); // lets the modal show it too
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateRequest(id: string, input: NewRequestInput) {
    const updated = await updateRequest(id, input);
    setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this request?")) return;

    try {
      setError("");
      await deleteRequest(id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
      setSelectedId((current) => (current === id ? null : current));
      setOpenInEditMode(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete request.";
      setError(message);
      window.alert(message);
    }
  }

  function handleEditRequest(id: string) {
    setSelectedId(id);
    setOpenInEditMode(true);
  }

  function handleOpen(id: string) {
    setSelectedId(id);
    setOpenInEditMode(false);
  }

  function handleCloseDetails() {
    setSelectedId(null);
    setOpenInEditMode(false);
  }

  async function handleLogout() {
    await logoutUser().catch(() => {});
    navigate("/login");
  }

  return (
    <div className="app">
      <Sidebar activeFilter={filter} counts={counts} onFilterChange={setFilter} />

      <main className="main">
        <header className="page-head">
          <div>
            <h1>Requests</h1>
            <p>Report and track repair concerns</p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button className="btn-primary" type="button" onClick={() => setIsModalOpen(true)}>
              <LuPlus aria-hidden="true" />
              New Request
            </button>
            <button className="btn-secondary" type="button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </header>

        <section className="stats">
          <StatCard label="Total" value={counts.all} icon={LuLayoutGrid} tone="total" />
          <StatCard label="Pending" value={counts.pending} icon={LuClock} tone="pending" />
          <StatCard label="In Progress" value={counts.progress} icon={LuLoader} tone="progress" />
          <StatCard label="Resolved" value={counts.resolved} icon={LuCircleCheck} tone="resolved" />
        </section>

        <SearchBar value={query} onChange={setQuery} />

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <p>Loading requests from database...</p>
        ) : filter === "ticket-progress" ? (
          <TicketHistory key="progress" progress requests={visibleRequests} onOpen={handleOpen} />
        ) : filter === "history" ? (
          <TicketHistory key="history" requests={visibleRequests} onOpen={handleOpen} />
        ) : visibleRequests.length > 0 ? (
          <section className="grid">
            {visibleRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                onOpen={handleOpen}
                onEdit={handleEditRequest}
                onDelete={handleDelete}
              />
            ))}
          </section>
        ) : (
          <EmptyState hasRequests={requests.length > 0} />
        )}
      </main>

      {isModalOpen && (
        <NewRequestModal
          onClose={() => {
            if (!saving) setIsModalOpen(false);
          }}
          onSubmit={handleAddRequest}
        />
      )}

      {selectedRequest && (
        <RequestDetailModal
          key={selectedRequest.id}
          request={selectedRequest}
          startInEditMode={openInEditMode}
          onClose={handleCloseDetails}
          onDelete={handleDelete}
          onUpdate={handleUpdateRequest}
        />
      )}
    </div>
  );
}

export default Dashboard;