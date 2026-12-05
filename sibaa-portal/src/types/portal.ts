export type UserRole = "staff" | "admin";

export interface Division {
  id: string;
  name: string;
  color: string;
  description?: string;
}

export interface PortalLink {
  id: string;
  title: string;
  url: string;
  divisionId: string;
  category: "Spreadsheet" | "Dokumen" | "Folder Drive" | "Form" | "Lainnya";
  description?: string;
  addedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  senderName: string;
  message: string;
  actionType: "add" | "edit" | "delete" | "division" | "reminder" | "restore";
  timestamp: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueDate: string;
  divisionId: string;
  priority: "Tinggi" | "Sedang" | "Rendah";
  completed: boolean;
  createdBy: string;
}

export interface PortalData {
  divisions: Division[];
  links: PortalLink[];
  logs: ActivityLog[];
  reminders: ReminderItem[];
  lastUpdated: string;
}
