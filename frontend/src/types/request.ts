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