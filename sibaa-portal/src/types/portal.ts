export type UserRole = "Admin" | "Advisor" | "Staf";

export interface PortalUser {
  id: string;
  name: string;
  title: string; // Jabatan, e.g., Manajer Program dan Operasional, Sensei, Marketing & Sosmed, Advisor
  role: UserRole;
  division: string;
  pin: string;
  avatarColor: string;
  lastSeen?: string;
  isOnline?: boolean;
}

export interface DriveLinkItem {
  id: string;
  title: string;
  url: string;
  division: string;
  category: "Spreadsheet" | "Dokumen" | "Presentasi" | "Folder" | "Form & Lainnya";
  description: string;
  addedBy: string;
  addedByDivision: string;
  createdAt: string;
  pinned?: boolean;
}

export type TaskStatus = "Belum Mulai" | "Sedang Berjalan" | "Selesai" | "Tertunda";
export type TaskPriority = "Rendah" | "Sedang" | "Tinggi" | "Mendesak";

export interface TaskResponseItem {
  id: string;
  responderId: string;
  responderName: string;
  responderDivision: string;
  message: string;
  progressSnapshot: number;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  division: string; // Divisi target yang ditugaskan (hanya divisi ini yang bisa merespon)
  month: number; // 1 - 12
  year: number;
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  priority: TaskPriority;
  progress: number; // 0 - 100
  createdBy: string;
  createdByRole: UserRole;
  responses: TaskResponseItem[];
  updatedAt: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  division: string;
  targetDate: string; // YYYY-MM-DD
  notes: string;
  createdBy: string;
  createdByRole: UserRole;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderTitle: string;
  senderDivision: string;
  senderRole: UserRole;
  channel: string;
  text: string;
  mentions: string[];
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorDivision: string;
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
