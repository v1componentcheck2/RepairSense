import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import {
  LuCalendar,
  LuImageOff,
  LuMapPin,
  LuPencil,
  LuTrash2,
  LuUser,
  LuX,
} from "react-icons/lu";
import { STATUS_LABELS } from "../constants/requestOptions";
import { getCategories } from "../services/api";
import type { Category, NewRequestInput, RepairRequest } from "../types/request";
import "./RequestDetailModal.css";

type RequestDetailModalProps = {
  request: RepairRequest;
  startInEditMode: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, input: NewRequestInput) => Promise<void>;
};

function toForm(r: RepairRequest) {
  return {
    title: r.title,
    location: r.location,
    description: r.description,
    category_id: r.category_id,
    priority_id: r.priority_id,
  };
}

function RequestDetailModal({
  request,
  startInEditMode,
  onClose,
  onDelete,
  onUpdate,
}: RequestDetailModalProps) {
  const [isEditing, setIsEditing] = useState(startInEditMode);
  const [form, setForm] = useState(() => toForm(request));
  const [categories, setCategories] = useState<Category[]>([]);
  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [newPreview, setNewPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Categories for the edit dropdown
  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  // Preview of a newly chosen photo
  useEffect(() => {
    if (!newPhoto) {
      setNewPreview("");
      return;
    }
    const url = URL.createObjectURL(newPhoto);
    setNewPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [newPhoto]);

  // Close on Escape and lock page scrolling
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

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The image must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setNewPhoto(file);
  }

  function handleEdit() {
    setForm(toForm(request));
    setNewPhoto(null);
    setError("");
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setForm(toForm(request));
    setNewPhoto(null);
    setError("");
    setIsEditing(false);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    try {
      setSaving(true);
      setError("");
      await onUpdate(request.id, {
        ...form,
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        photo: newPhoto,
      });
      setNewPhoto(null);
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  const submittedAt = new Date(request.createdAt).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const editPhoto = newPreview || request.photo;

  return (
    <div className="detail-overlay" onClick={onClose}>
      <section
        className="detail-box"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="detail-close" onClick={onClose} aria-label="Close details">
          <LuX aria-hidden="true" />
        </button>

        {!isEditing && (
          <div className="detail-photo">
            {request.photo ? (
              <img src={request.photo} alt={`Evidence for ${request.title}`} />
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
            <form onSubmit={handleSave} className="detail-edit-form">
              <h2 id="detail-title" className="detail-title">
                Edit Maintenance Request
              </h2>

              {error && (
                <p className="error-message" role="alert">
                  {error}
                </p>
              )}

              <div className="photo-edit-section">
                <span className="photo-edit-label">Request Photo</span>

                <div className="photo-edit-preview">
                  {editPhoto ? (
                    <img src={editPhoto} alt="Selected request" />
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
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                    />
                  </label>
                </div>

                <small>JPG, PNG or WEBP. Maximum size: 5 MB.</small>
              </div>

              <label>
                Request Title
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </label>

              <label>
                Location
                <input
                  type="text"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  maxLength={200}
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                />
              </label>

              <div className="row">
                <label>
                  Category
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={String(c.category_id)}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority
                  <select
                    name="priority_id"
                    value={form.priority_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="1">Low</option>
                    <option value="2">Medium</option>
                    <option value="3">High</option>
                  </select>
                </label>
              </div>

              <div className="detail-edit-actions">
                <button type="button" className="btn-cancel" onClick={handleCancelEdit} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn-save" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="detail-meta">
                <span className="tag">{request.category}</span>
                <span className={`priority priority-${request.priority.toLowerCase()}`}>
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

              <h3 className="detail-section-title">Description</h3>
              <p className="detail-desc">{request.description || "No description provided."}</p>

              <div className="detail-foot">
                <span className={`status-badge ${request.status}`}>
                  {STATUS_LABELS[request.status]}
                </span>

                <div className="detail-buttons">
                  {request.status === "pending" && (
                    <button type="button" className="btn-edit" onClick={handleEdit}>
                      <LuPencil aria-hidden="true" />
                      Edit
                    </button>
                  )}

                  <button type="button" className="btn-danger" onClick={() => onDelete(request.id)}>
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