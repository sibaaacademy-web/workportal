export type UserRole = "Admin" | "Advisor" | "Staf";

export interface PortalUser {
  id: string;
  name: string;
  role: UserRole;
  division: string;
  pin: string;
  avatarColor: string;
  lastSeen?: string;
}

export interface DriveLinkItem {
  id: string;
  title: string;
  url: string;
  division: string;
  category: "Spreadsheet" | "Dokumen" | "Presentasi" | "Folder" | "Form & Lainnya";
  description: string;
  addedBy: string;
  createdAt: string;
  pinned?: boolean;
}

export type TaskStatus = "Belum Mulai" | "Sedang Berjalan" | "Selesai" | "Tertunda";
export type TaskPriority = "Rendah" | "Sedang" | "Tinggi" | "Mendesak";

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  division: string;
  assigneeId: string;
  assigneeName: string;
  month: number; // 1 - 12
  year: number; // e.g. 2026, 2027
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  priority: TaskPriority;
  progress: number; // 0 - 100
  createdBy: string;
  updatedAt: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  division: string;
  targetDate: string; // YYYY-MM-DD
  notes: string;
  owner: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  channel: string;
  text: string;
  mentions: string[]; // array of user names tagged
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface PortalData {
  version: string;
  updatedAt: string;
  divisions: string[];
  users: PortalUser[];
  links: DriveLinkItem[];
  tasks: TaskItem[];
  deadlines: DeadlineItem[];
  messages: ChatMessage[];
  activities: ActivityLog[];
}
