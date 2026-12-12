export type RequestStatus = "pending" | "progress" | "resolved";

export type Priority = "Low" | "Medium" | "High";

export type NavFilter = "all" | RequestStatus | "ticket-progress" | "history";

export type RepairRequest = {
  id: string;
  user_id: string;
  title: string;
  fullName: string;
  role: string;
  department: string;
  location: string;
  description: string;
  category: string;
  category_id: string;
  priority: Priority;
  priority_id: string;
  photo: string;
  status: RequestStatus;
  createdAt: string;
};

export type NewRequestInput = {
  title: string;
  location: string;
  description: string;
  category_id: string;
  priority_id: string;
  photo: File | null;
};

export type Category = {
  category_id: number;
  category_name: string;
};

export type User = {
  user_id: number;
  full_name: string;
  email: string;
  role: string;
  department: string;
};

export type AdminUser = {
  user_id: number;
  full_name: string;
  email: string;
  role: string;
  department: string;
  tickets: number;
};

export type HistoryEntry = {
  history_id: number;
  ticket_id: number;
  title: string | null;
  old_status: string | null;
  new_status: string;
  remarks: string | null;
  created_at: string;
  changed_by: string;
};