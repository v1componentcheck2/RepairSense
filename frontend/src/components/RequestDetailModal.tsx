import { useEffect, useState, type ChangeEvent, type FormEvent, } from "react";
import {
  LuCalendar,
  LuImageOff,
  LuMapPin,
  LuPencil,
  LuTrash2,
  LuUser,
  LuX,
} from "react-icons/lu";
import { CATEGORIES, DEPARTMENTS, PRIORITIES, ROLES, STATUS_LABELS, } from "../constants/requestOptions";
import type { RepairRequest } from "../types/request";
import "./RequestDetailModal.css";

type EditableFields = Pick<
  RepairRequest,
  | "title"
  | "category"
  | "priority"
  | "fullName"
  | "role"
  | "department"
  | "location"
  | "description"
  | "photo"
>;

type RequestDetailModalProps = {
  request: RepairRequest;
  startInEditMode: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: EditableFields) => void;
};

function RequestDetailModal({
  request,
  startInEditMode,
  onClose,
  onDelete,
  onUpdate,
}: RequestDetailModalProps) {
  const [isEditing, setIsEditing] = useState(startInEditMode);

  // Editable request information.
  const [formData, setFormData] = useState<EditableFields>({
    title: request.title,
    category: request.category,
    priority: request.priority,
    fullName: request.fullName,
    role: request.role,
    department: request.department,
    location: request.location,
    description: request.description,
    photo: request.photo,
  });

  // Update a form field.
  function handleChange<K extends keyof EditableFields>(
    field: K,
    value: EditableFields[K],
  ) {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  // Load the latest request information when entering edit mode.
  function handleEdit() {
    setFormData({
      title: request.title,
      category: request.category,
      priority: request.priority,
      fullName: request.fullName,
      role: request.role,
      department: request.department,
      location: request.location,
      description: request.description,
      photo: request.photo,
    });

    setIsEditing(true);
  }

  // Upload and preview a replacement photo.
  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      e.target.value = "";
      return;
    }

    // Limit uploaded images to 5 MB.
    if (file.size > 5 * 1024 * 1024) {
      alert("The image must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        handleChange("photo", reader.result);
      }
    };

    reader.onerror = () => {
      alert("Unable to read the selected image.");
      e.target.value = "";
    };

    reader.readAsDataURL(file);
  }

  // Save edited information.
  function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    onUpdate(request.id, formData);
    setIsEditing(false);
  }

  // Cancel editing without saving changes.
  function handleCancelEdit() {
    setFormData({
      title: request.title,
      category: request.category,
      priority: request.priority,
      fullName: request.fullName,
      role: request.role,
      department: request.department,
      location: request.location,
      description: request.description,
      photo: request.photo,
    });

    setIsEditing(false);
  }

  // Close on Escape and lock page scrolling.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("no-scroll");

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("no-scroll");
    };
  }, [onClose]);

  const submittedAt = new Date(request.createdAt).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="detail-overlay" onClick={onClose}>
      <section
        className="detail-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="detail-close"
          onClick={onClose}
          aria-label="Close details"
        >
          <LuX aria-hidden="true" />
        </button>

        {/* Photo in view mode */}
        {!isEditing && (
          <div className="detail-photo">
            {request.photo ? (
              <img
                src={request.photo}
                alt={`Evidence for ${request.title}`}
              />
            ) : (
              <div className="detail-photo-empty">
                <LuImageOff aria-hidden="true" />
                <span>No photo attached</span>
              </div>
            )}
          </div>
        )}

        <div className="detail-body">
          {isEditing ? (
            /* EDIT MODE */
            <form onSubmit={handleSave} className="detail-edit-form">
              <h2 id="detail-title" className="detail-title">
                Edit Maintenance Request
              </h2>

              {/* Photo Upload */}
              <div className="photo-edit-section">
                <span className="photo-edit-label">
                  Request Photo
                </span>

                <div className="photo-edit-preview">
                  {formData.photo ? (
                    <img
                      src={formData.photo}
                      alt="Selected request"
                    />
                  ) : (
                    <div className="detail-photo-empty">
                      <LuImageOff aria-hidden="true" />
                      <span>No photo attached</span>
                    </div>
                  )}
                </div>

                <div className="photo-edit-actions">
                  <label className="btn-upload">
                    Choose Photo

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                    />
                  </label>

                  {formData.photo && (
                    <button
                      type="button"
                      className="btn-remove-photo"
                      onClick={() => handleChange("photo", "")}
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <small>
                  Supported image files only. Maximum size: 5 MB.
                </small>
              </div>

              {/* Request Title */}
              <label>
                Request Title
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    handleChange("title", e.target.value)
                  }
                  required
                />
              </label>

              {/* Full Name */}
              <label>
                Full Name
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) =>
                    handleChange("fullName", e.target.value)
                  }
                  required
                />
              </label>

              {/* Role and Department */}
              <div className="row">
                <label>
                  Role
                  <select
                    value={formData.role}
                    onChange={(e) => handleChange("role", e.target.value)}
                    required
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Department
                  <select
                    value={formData.department}
                    onChange={(e) => handleChange("department", e.target.value)}
                    required
                  >
                    {DEPARTMENTS.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Location */}
              <label>
                Location
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    handleChange("location", e.target.value)
                  }
                  required
                />
              </label>

              {/* Description */}
              <label>
                Description
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    handleChange("description", e.target.value)
                  }
                  rows={4}
                />
              </label>

              {/* Category and Priority */}
              <div className="row">
                <label>
                  Category
                  <select
                    value={formData.category}
                    onChange={(e) => handleChange("category", e.target.value)}
                    required
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority
                  <select
                    value={formData.priority}
                    onChange={(e) =>
                      handleChange("priority", e.target.value as RepairRequest["priority"])
                    }
                    required
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Form Buttons */}
              <div className="detail-edit-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>

                <button type="submit" className="btn-save">
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            /* VIEW MODE */
            <>
              <div className="detail-meta">
                <span className="tag">{request.category}</span>

                <span
                  className={`priority priority-${request.priority.toLowerCase()}`}
                >
                  {request.priority} priority
                </span>
              </div>

              <h2 id="detail-title" className="detail-title">
                {request.title}
              </h2>

              <ul className="detail-list">
                <li>
                  <LuUser aria-hidden="true" />
                  {request.fullName} · {request.role} · {request.department}
                </li>

                <li>
                  <LuMapPin aria-hidden="true" />
                  {request.location}
                </li>

                <li>
                  <LuCalendar aria-hidden="true" />
                  Submitted {submittedAt}
                </li>
              </ul>

              <h3 className="detail-section-title">
                Description
              </h3>

              <p className="detail-desc">
                {request.description || "No description provided."}
              </p>

              <div className="detail-foot">
                <span className={`status-badge ${request.status}`}>
                  {STATUS_LABELS[request.status]}
                </span>

                <div className="detail-buttons">
                  {request.status === "pending" && (
                    <button
                      type="button"
                      className="btn-edit"
                      onClick={handleEdit}
                    >
                      <LuPencil aria-hidden="true" />
                      Edit
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => onDelete(request.id)}
                  >
                    <LuTrash2 aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default RequestDetailModal;
