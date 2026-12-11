import { LuClock, LuCircleCheck, LuLoader, LuMapPin, LuCalendar } from "react-icons/lu";
import type { RepairRequest } from "../types/request";
import "./PendingRequests.css";

export default function PendingRequests({ requests, onOpen }: { requests: RepairRequest[]; onOpen: (id: string) => void }) {
  return <section className="pending-list" aria-label="Pending repair requests">
    <div className="pending-notice"><LuClock aria-hidden="true" /><div><strong>Awaiting review</strong><p>Your pending requests are waiting for maintenance staff to review them. Check back for status updates.</p></div></div>
    {requests.length === 0 ? <div className="empty-state"><h2>No matching pending requests</h2><p>Newly submitted requests will appear here until their status changes.</p></div> : requests.map(request => <article className="pending-request" key={request.id}>
      <div className="pending-heading"><div><span className="tag">{request.category}</span><h2>{request.title}</h2></div><span className="status-badge pending">Pending</span></div>
      <div className="pending-meta"><span><LuMapPin /> {request.location}</span><span><LuCalendar /> Submitted {new Date(request.createdAt).toLocaleDateString()}</span><span className={`priority priority-${request.priority.toLowerCase()}`}>{request.priority} priority</span></div>
      <ol className="pending-steps" aria-label="Request progress">
        <li className="done"><LuCircleCheck /><strong>Submitted</strong><small>Request recorded</small></li>
        <li className="current" aria-current="step"><LuClock /><strong>Pending</strong><small>Awaiting review</small></li>
        <li><LuLoader /><strong>In Progress</strong><small>Not started</small></li>
        <li><LuCircleCheck /><strong>Resolved</strong><small>Not yet completed</small></li>
      </ol>
      <div className="pending-bottom"><p>{request.description || "No description provided."}</p><button className="btn-primary" type="button" onClick={() => onOpen(request.id)}>View Details</button></div>
    </article>)}
  </section>;
}
