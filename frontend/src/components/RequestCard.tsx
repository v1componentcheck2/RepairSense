
import {
  LuImageOff,
  LuMapPin,
  LuPencil,
  LuTrash2,
} from "react-icons/lu";
import { STATUS_LABELS } from "../constants/requestOptions";
import type { RepairRequest } from "../types/request";
import "./RequestCard.css";

type RequestCardProps = {
  request: RepairRequest;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
};

function RequestCard({
  request,
  onOpen,
  onEdit,
  onDelete,
}: RequestCardProps) {
  return (
    <article
      className="card"
      tabIndex={0}
      onClick={() => onOpen(request.id)}
      onKeyDown={(e) => {
        if (
          e.target === e.currentTarget &&
          (e.key === "Enter" || e.key === " ")
        ) {
          e.preventDefault();
          onOpen(request.id);
        }
      }}
    >
      {/* Request Photo */}
      <div className="thumb">
        {request.photo ? (
          <img
            src={request.photo}
            alt={`Evidence for ${request.title}`}
          />
        ) : (
          <span className="thumb-icon" title="No photo attached">
            <LuImageOff aria-label="No photo attached" />
          </span>
        )}
      </div>

      {/* Request Information */}
      <div className="body">
        <div className="meta">
          <span className="tag">{request.category}</span>

          <span
            className={`priority priority-${request.priority.toLowerCase()}`}
          >
            {request.priority}
          </span>
        </div>

        <h3 className="title">{request.title}</h3>

        <p className="role">
          {request.fullName} · {request.role} · {request.department}
        </p>

        <p className="location">
          <LuMapPin aria-hidden="true" />
          {request.location}
        </p>

        {request.description && (
          <p className="desc">{request.description}</p>
        )}

        {/* Footer */}
        <div className="foot">
          <span className={`status-badge ${request.status}`}>
            {STATUS_LABELS[request.status]}
          </span>

          <div className="card-actions">
            {/* Edit Button - Pending Requests Only */}
            {request.status === "pending" && (
              <button
                className="icon-btn"
                type="button"
                aria-label="Edit request"
                title="Edit request"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(request.id);
                }}
              >
                <LuPencil aria-hidden="true" />
              </button>
            )}

            {/* Delete Button */}
            <button
              className="icon-btn"
              type="button"
              aria-label="Delete request"
              title="Delete request"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(request.id);
              }}
            >
              <LuTrash2 aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default RequestCard;
