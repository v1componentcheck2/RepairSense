import type {
  AdminUser,
  Category,
  HistoryEntry,
  NewRequestInput,
  Priority,
  RepairRequest,
  RequestStatus,
  User,
} from "../types/request";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type DatabaseTicket = {
  ticket_id: number;
  user_id: number;
  title: string;
  full_name: string;
  role: string;
  department: string;
  location: string;
  description: string | null;
  category: string;
  category_id: number;
  priority_id: number;
  photo: string | null;
  status: string;
  created_at: string;
};

// database text -> frontend value
const STATUS_MAP: Record<string, RequestStatus> = {
  Pending: "pending",
  "In Progress": "progress",
  Resolved: "resolved",
};

// frontend value -> database text
const STATUS_TO_DB: Record<RequestStatus, string> = {
  pending: "Pending",
  progress: "In Progress",
  resolved: "Resolved",
};

const PRIORITY_MAP: Record<number, Priority> = {
  1: "Low",
  2: "Medium",
  3: "High",
};

function mapTicket(t: DatabaseTicket): RepairRequest {
  return {
    id: String(t.ticket_id),
    user_id: String(t.user_id),
    title: t.title,
    fullName: t.full_name,
    role: t.role,
    department: t.department,
    location: t.location,
    description: t.description || "",
    category: t.category,
    category_id: String(t.category_id),
    priority_id: String(t.priority_id),
    priority: PRIORITY_MAP[t.priority_id] || "Low",
    status: STATUS_MAP[t.status] || "pending",
    photo: t.photo ? `${SERVER_URL}/uploads/${encodeURIComponent(t.photo)}` : "",
    createdAt: t.created_at,
  };
}

// One place for every request: sends the login cookie and turns errors into ApiError
async function api(path: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.error || `Request failed: ${response.status}`, response.status);
  }

  return response;
}

function jsonOptions(body: unknown, method = "POST"): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

function ticketForm(input: NewRequestInput): FormData {
  const formData = new FormData();
  formData.append("title", input.title);
  formData.append("description", input.description);
  formData.append("location", input.location);
  formData.append("category_id", input.category_id);
  formData.append("priority_id", input.priority_id);
  if (input.photo) formData.append("photo", input.photo);
  return formData;
}

// AUTH
export async function signupUser(input: {
  name: string;
  email: string;
  password: string;
  role: string;
  department: string;
}): Promise<User> {
  const res = await api("/auth/signup", jsonOptions(input));
  return res.json();
}

export async function loginUser(email: string, password: string): Promise<User> {
  const res = await api("/auth/login", jsonOptions({ email, password }));
  return res.json();
}

export async function logoutUser(): Promise<void> {
  await api("/auth/logout", { method: "POST" });
}

export async function getMe(): Promise<User> {
  const res = await api("/auth/me");
  return res.json();
}

// CATEGORIES
export async function getCategories(): Promise<Category[]> {
  const res = await api("/categories");
  return res.json();
}

// REQUESTS
export async function getRequests(): Promise<RepairRequest[]> {
  const res = await api("/requests");
  const data: DatabaseTicket[] = await res.json();
  return data.map(mapTicket);
}

export async function createRequest(input: NewRequestInput): Promise<RepairRequest> {
  const res = await api("/requests", { method: "POST", body: ticketForm(input) });
  return mapTicket(await res.json());
}

export async function updateRequest(id: string, input: NewRequestInput): Promise<RepairRequest> {
  const res = await api(`/requests/${id}`, { method: "PUT", body: ticketForm(input) });
  return mapTicket(await res.json());
}

export async function deleteRequest(id: string): Promise<void> {
  await api(`/requests/${id}`, { method: "DELETE" });
}

// ADMIN
export async function updateRequestStatus(
  id: string,
  status: RequestStatus,
  remarks: string,
): Promise<RepairRequest> {
  const res = await api(
    `/requests/${id}/status`,
    jsonOptions({ status: STATUS_TO_DB[status], remarks }, "PATCH"),
  );
  return mapTicket(await res.json());
}

export async function getUsers(): Promise<AdminUser[]> {
  const res = await api("/admin/users");
  return res.json();
}

export async function updateUser(
  id: number,
  input: { full_name: string; role: string; department: string },
): Promise<void> {
  await api(`/admin/users/${id}`, jsonOptions(input, "PUT"));
}

export async function deleteUser(id: number): Promise<void> {
  await api(`/admin/users/${id}`, { method: "DELETE" });
}

export async function getHistory(): Promise<HistoryEntry[]> {
  const res = await api("/admin/history");
  return res.json();
}