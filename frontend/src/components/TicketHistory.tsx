import { useState } from "react";
import { LuHistory, LuCalendar, LuMapPin, LuCircleCheck, LuClock, LuLoader } from "react-icons/lu";
import { STATUS_LABELS, STATUSES } from "../constants/requestOptions";
import type { RepairRequest, RequestStatus } from "../types/request";
import "./TicketHistory.css";

export default function TicketHistory({ requests, onOpen, progress = false }: { requests: RepairRequest[]; onOpen: (id: string) => void; progress?: boolean }) {
  const [status, setStatus] = useState<RequestStatus | "all">("all");
  const [order, setOrder] = useState("newest");
  const visible = requests.filter(r => status === "all" || r.status === status).sort((a,b) => (Date.parse(b.createdAt) - Date.parse(a.createdAt)) * (order === "newest" ? 1 : -1));
  return <section className="history-view" aria-label={progress ? "Ticket progress" : "Ticket history"}>
    <div className="history-toolbar"><div><h2><LuHistory aria-hidden="true" /> {progress ? "Track ticket progress" : "Request history"}</h2><p aria-live="polite">{visible.length} matching request{visible.length === 1 ? "" : "s"}</p></div><div className="history-filters">
      <label>Status<select value={status} onChange={e => setStatus(e.target.value as RequestStatus | "all")}><option value="all">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></label>
      <label>Sort by<select value={order} onChange={e => setOrder(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
    </div></div>
    {visible.length === 0 ? <div className="empty-state"><h2>No matching tickets</h2><p>Submitted requests will appear here. Try changing your search or filters.</p></div> : visible.map(r => {
      const current = STATUSES.indexOf(r.status);
      return <article className="history-ticket" key={r.id}>
        <div className="history-heading"><div><small>Ticket #{r.id}</small><h3>{r.title}</h3></div><span className={`status-badge ${r.status}`}>{STATUS_LABELS[r.status]}</span></div>
        <div className="history-meta"><span><LuCalendar /> Submitted {new Date(r.createdAt).toLocaleDateString()}</span><span><LuMapPin /> {r.location}</span><span className="tag">{r.category}</span><span className={`priority priority-${r.priority.toLowerCase()}`}>{r.priority} priority</span></div>
        <ol className="history-steps" aria-label="Current request progress">{["Submitted", "Pending", "In Progress", "Resolved"].map((label,i) => { const Icon = i === 1 ? LuClock : i === 2 ? LuLoader : LuCircleCheck; return <li key={label} className={i === current + 1 ? "current" : i < current + 1 ? "done" : ""} aria-current={i === current + 1 ? "step" : undefined}><Icon aria-hidden="true"/><span>{label}</span></li>; })}</ol>
        <div className="history-bottom"><p>{r.status === "resolved" ? "This request is marked resolved." : r.status === "progress" ? "This request is marked in progress." : "Awaiting review by maintenance staff."}</p><button className="btn-primary" type="button" onClick={() => onOpen(r.id)}>View Details</button></div>
      </article>;
    })}
  </section>;
}
