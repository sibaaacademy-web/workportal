export type UserRole = "staff" | "advisor" | "admin";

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
  category: "Spreadsheet" | "Dokumen" | "Folder Drive" | "Presentasi" | "Form" | "Lainnya";
  description?: string;
  isNew?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface PortalTask {
  id: string;
  title: string;
  divisionId: string;
  period: "Bulanan" | "Tahunan";
  assignee: string;
  assignedBy?: string;
  dueDate: string;
  progress: number; // 0 - 100
  status: "Belum Mulai" | "Berjalan" | "Selesai";
}

export interface DeadlineItem {
  id: string;
  title: string;
  date: string;
  division: string;
  priority: "Tinggi" | "Sedang" | "Normal";
  note?: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  role: string;
  message: string;
  mentions?: string[];
  isSystem?: boolean;
  timestamp: string;
}

export interface EmployeeBiodata {
  id: string;
  employeeCode: string;
  fullName: string;
  position: string;
  division: string;
  phone: string;
  email: string;
  joinDate: string;
  employmentStatus: "Tetap" | "Kontrak" | "Part-Time / Sensei" | "Magang";
  bankAccount: string;
  address: string;
  emergencyContact?: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeName: string;
  division: string;
  date: string;
  clockIn: string;
  clockOut: string;
  status: "Hadir" | "Izin" | "Sakit" | "WFA";
  note?: string;
}

export interface PayslipData {
  id: string;
  employeeId?: string;
  employeeName: string;
  position: string;
  division: string;
  period: string;
  baseSalary: number;
  allowance: number;
  bonus: number;
  deduction: number;
  status: "Draft" | "Disetujui";
  approvedBy?: string;
  note?: string;
  createdAt: string;
}

export interface PortalState {
  divisions: Division[];
  links: PortalLink[];
  tasks: PortalTask[];
  deadlines: DeadlineItem[];
  messages: ChatMessage[];
  employees: EmployeeBiodata[];
  attendance: AttendanceRecord[];
  payslips: PayslipData[];
  lastUpdated: string;
}
