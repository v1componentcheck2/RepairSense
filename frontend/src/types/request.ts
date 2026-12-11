
export type RequestStatus =
  | "pending"
  | "progress"
  | "resolved";

export type Priority =
  | "Low"
  | "Medium"
  | "High";

// "history" is a sidebar view, not a real ticket status
export type NavFilter = "all" | RequestStatus | "history";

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
  fullName: string;
  role: string;
  department: string;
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
