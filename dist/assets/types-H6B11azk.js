var e=`export type Role = 'admin' | 'teacher';

export type AccountStatus = 'active' | 'inactive';

export type StudentStatus = 'active' | 'inactive' | 'paused' | 'graduated';

export type DayOfWeek =
  | 'Dushanba'
  | 'Seshanba'
  | 'Chorshanba'
  | 'Payshanba'
  | 'Juma'
  | 'Shanba'
  | 'Yakshanba';

export type AttendanceStatus = 'keldi' | 'sababli' | 'sababsiz';

export type ExcuseReason = 'Kasallik' | 'Oilaviy sabab' | 'Boshqa sabab';

export interface UserAccount {
  id: string;
  username: string;
  passwordHash: string;
  role: Role;
  fullName: string;
  teacherId?: string;
  status: AccountStatus;
  createdAt: string;
}

export interface Teacher {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  username: string;
  email?: string;
  authUid?: string;
  phone: string;
  specialization: string;
  avatarUrl?: string;
  status: AccountStatus;
  createdAt: string;
}

export interface Group {
  id: string;
  name: string;
  teacherId: string;
  course: string;
  lessonDays: DayOfWeek[];
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  startDate: string; // YYYY-MM-DD
  room?: string;
  description?: string;
  status: AccountStatus;
  createdAt: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  parentPhone?: string;
  groupId: string;
  registrationDate: string; // YYYY-MM-DD
  status: StudentStatus;
  notes?: string;
  createdAt: string;
}

export interface GroupEnrollment {
  id: string;
  studentId: string;
  groupId: string;
  groupNameSnapshot: string;
  joinedAt: string; // YYYY-MM-DD
  leftAt?: string;  // YYYY-MM-DD
  status: 'active' | 'transferred' | 'removed';
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentNameSnapshot: string;
  groupId: string;
  groupNameSnapshot: string;
  teacherId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  excuseReason?: ExcuseReason;
  customReason?: string;
  markedByUserId: string;
  markedByName: string;
  correctedByAdmin?: boolean;
  updatedAt: string;
}

export interface ScheduleSlot {
  id: string;
  groupId: string;
  groupName: string;
  course: string;
  teacherId: string;
  teacherName: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  status: AccountStatus;
}

export type ActivityActionType =
  | 'teacher_created'
  | 'teacher_updated'
  | 'teacher_deleted'
  | 'teacher_status_changed'
  | 'teacher_password_changed'
  | 'group_created'
  | 'group_updated'
  | 'group_deleted'
  | 'group_teacher_reassigned'
  | 'student_created'
  | 'student_updated'
  | 'student_deleted'
  | 'student_transferred'
  | 'attendance_saved'
  | 'attendance_corrected'
  | 'schedule_updated'
  | 'settings_updated';

export interface ActivityLog {
  id: string;
  actionType: ActivityActionType;
  userId: string;
  userName: string;
  userRole: Role;
  targetType: 'teacher' | 'group' | 'student' | 'attendance' | 'schedule' | 'settings';
  targetId: string;
  targetName: string;
  description: string;
  timestamp: string;
}

export interface CenterSettings {
  centerName: string;
  city: string;
  address: string;
  phone: string;
  workingHours: string;
  academicTerm: string;
}

export interface SmartMizDatabase {
  version: number;
  users: UserAccount[];
  teachers: Teacher[];
  groups: Group[];
  students: Student[];
  enrollments: GroupEnrollment[];
  attendance: AttendanceRecord[];
  activityLogs: ActivityLog[];
  settings: CenterSettings;
}

export interface AuthSession {
  userId: string;
  username: string;
  email?: string;
  role: Role;
  fullName: string;
  teacherId?: string;
  authMode?: 'firebase' | 'local';
  rememberMe: boolean;
  loggedInAt: string;
}
`;export{e as default};