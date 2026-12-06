var e=`import { createSeedDatabase } from '../data/seedData';
import {
  ActivityActionType,
  ActivityLog,
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  CenterSettings,
  DayOfWeek,
  ExcuseReason,
  Group,
  Role,
  ScheduleSlot,
  SmartMizDatabase,
  Student,
  StudentStatus,
  Teacher,
  UserAccount,
} from '../types';
import {
  formatUzPhone,
  generateId,
  getTodayISO,
  hashPasswordSync,
  timesOverlap,
} from '../utils/formatters';

const DB_STORAGE_KEY = 'smartmiz_db_v1';
const SESSION_KEY = 'smartmiz_session_v1';

export function loadDatabase(): SmartMizDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as SmartMizDatabase;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.teachers)) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    saveDatabase(seed);
    return seed;
  }
}

export function saveDatabase(db: SmartMizDatabase): void {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

export function resetDatabaseToDemo(): SmartMizDatabase {
  const seed = createSeedDatabase();
  saveDatabase(seed);
  return seed;
}

export function loadStoredSession(): AuthSession | null {
  try {
    const localRaw = localStorage.getItem(SESSION_KEY);
    if (localRaw) return JSON.parse(localRaw) as AuthSession;
    const sessRaw = sessionStorage.getItem(SESSION_KEY);
    if (sessRaw) return JSON.parse(sessRaw) as AuthSession;
    return null;
  } catch {
    return null;
  }
}

export function persistSession(session: AuthSession | null): void {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (!session) return;
  if (session.rememberMe) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

function appendLog(
  db: SmartMizDatabase,
  params: {
    actionType: ActivityActionType;
    actingUser: { userId: string; fullName: string; role: Role };
    targetType: ActivityLog['targetType'];
    targetId: string;
    targetName: string;
    description: string;
  }
): ActivityLog[] {
  const entry: ActivityLog = {
    id: generateId('log'),
    actionType: params.actionType,
    userId: params.actingUser.userId,
    userName: params.actingUser.fullName,
    userRole: params.actingUser.role,
    targetType: params.targetType,
    targetId: params.targetId,
    targetName: params.targetName,
    description: params.description,
    timestamp: new Date().toISOString(),
  };
  return [entry, ...db.activityLogs].slice(0, 500);
}

export function authenticateUser(
  db: SmartMizDatabase,
  username: string,
  password: string
): { ok: true; user: UserAccount } | { ok: false; error: string } {
  const cleanUsername = username.trim().toLowerCase();
  if (!cleanUsername || !password) {
    return { ok: false, error: 'Login va parolni kiriting.' };
  }
  const user = db.users.find((u) => u.username.toLowerCase() === cleanUsername);
  if (!user) {
    return { ok: false, error: "Login yoki parol noto'g'ri." };
  }
  const hashed = hashPasswordSync(password);
  if (user.passwordHash !== hashed) {
    return { ok: false, error: "Login yoki parol noto'g'ri." };
  }
  if (user.status !== 'active') {
    return {
      ok: false,
      error: "Hisobingiz faolsizlantirilgan. Administrator bilan bog'laning.",
    };
  }
  if (user.role === 'teacher' && user.teacherId) {
    const teacher = db.teachers.find((t) => t.id === user.teacherId);
    if (!teacher || teacher.status !== 'active') {
      return {
        ok: false,
        error: "O'qituvchi hisobi faol emas. Administrator bilan bog'laning.",
      };
    }
  }
  return { ok: true, user };
}

export interface CreateTeacherInput {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  email?: string;
  phone: string;
  specialization: string;
  status: 'active' | 'inactive';
  avatarUrl?: string;
}

export function createTeacherRecord(
  db: SmartMizDatabase,
  input: CreateTeacherInput,
  actingUser: { userId: string; fullName: string; role: Role }
): { db: SmartMizDatabase; teacher: Teacher } {
  if (actingUser.role !== 'admin') {
    throw new Error("Faqat administrator o'qituvchi qo'sha oladi.");
  }
  const cleanUsername = input.username.trim().toLowerCase();
  if (!cleanUsername) throw new Error('Login kiritilishi shart.');
  if (input.password.length < 4) throw new Error("Parol kamida 4 ta belgidan iborat bo'lishi kerak.");

  const duplicate = db.users.some((u) => u.username.toLowerCase() === cleanUsername);
  if (duplicate) {
    throw new Error(\`"\${cleanUsername}" logini allaqachon band. Boshqa login tanlang.\`);
  }

  const now = new Date().toISOString();
  const userId = generateId('usr');
  const teacherId = generateId('tch');
  const fullName = \`\${input.lastName.trim()} \${input.firstName.trim()}\`;

  const newUser: UserAccount = {
    id: userId,
    username: cleanUsername,
    passwordHash: hashPasswordSync(input.password),
    role: 'teacher',
    fullName,
    teacherId,
    status: input.status,
    createdAt: now,
  };

  const newTeacher: Teacher = {
    id: teacherId,
    userId,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    username: cleanUsername,
    email: input.email?.trim().toLowerCase() || undefined,
    phone: formatUzPhone(input.phone),
    specialization: input.specialization.trim(),
    avatarUrl: input.avatarUrl,
    status: input.status,
    createdAt: now,
  };

  const nextDb: SmartMizDatabase = {
    ...db,
    users: [...db.users, newUser],
    teachers: [...db.teachers, newTeacher],
    activityLogs: appendLog(db, {
      actionType: 'teacher_created',
      actingUser,
      targetType: 'teacher',
      targetId: teacherId,
      targetName: fullName,
      description: \`Yangi o'qituvchi qo'shildi: \${fullName} (login: \${cleanUsername}, mutaxassislik: \${newTeacher.specialization})\`,
    }),
  };

  saveDatabase(nextDb);
  return { db: nextDb, teacher: newTeacher };
}

export function updateTeacherRecord(
  db: SmartMizDatabase,
  teacherId: string,
  updates: {
    firstName: string;
    lastName: string;
    username: string;
    email?: string;
    phone: string;
    specialization: string;
    status: 'active' | 'inactive';
  },
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');

  const existing = db.teachers.find((t) => t.id === teacherId);
  if (!existing) throw new Error("O'qituvchi topilmadi.");

  const cleanUsername = updates.username.trim().toLowerCase();
  const duplicate = db.users.some(
    (u) => u.username.toLowerCase() === cleanUsername && u.id !== existing.userId
  );
  if (duplicate) {
    throw new Error(\`"\${cleanUsername}" logini boshqa foydalanuvchiga tegishli.\`);
  }

  const fullName = \`\${updates.lastName.trim()} \${updates.firstName.trim()}\`;

  const nextDb: SmartMizDatabase = {
    ...db,
    teachers: db.teachers.map((t) =>
      t.id === teacherId
        ? {
            ...t,
            firstName: updates.firstName.trim(),
            lastName: updates.lastName.trim(),
            username: cleanUsername,
            email: updates.email !== undefined ? updates.email.trim().toLowerCase() || undefined : t.email,
            phone: formatUzPhone(updates.phone),
            specialization: updates.specialization.trim(),
            status: updates.status,
          }
        : t
    ),
    users: db.users.map((u) =>
      u.id === existing.userId
        ? {
            ...u,
            username: cleanUsername,
            fullName,
            status: updates.status,
          }
        : u
    ),
    activityLogs: appendLog(db, {
      actionType: 'teacher_updated',
      actingUser,
      targetType: 'teacher',
      targetId: teacherId,
      targetName: fullName,
      description: \`O'qituvchi ma'lumotlari tahrirlandi (\${fullName})\`,
    }),
  };

  saveDatabase(nextDb);
  return nextDb;
}

export function toggleTeacherStatusRecord(
  db: SmartMizDatabase,
  teacherId: string,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
  const existing = db.teachers.find((t) => t.id === teacherId);
  if (!existing) throw new Error("O'qituvchi topilmadi.");

  const nextStatus: 'active' | 'inactive' = existing.status === 'active' ? 'inactive' : 'active';
  const fullName = \`\${existing.lastName} \${existing.firstName}\`;

  const nextDb: SmartMizDatabase = {
    ...db,
    teachers: db.teachers.map((t) => (t.id === teacherId ? { ...t, status: nextStatus } : t)),
    users: db.users.map((u) => (u.id === existing.userId ? { ...u, status: nextStatus } : u)),
    activityLogs: appendLog(db, {
      actionType: 'teacher_status_changed',
      actingUser,
      targetType: 'teacher',
      targetId: teacherId,
      targetName: fullName,
      description: \`O'qituvchi holati o'zgartirildi: \${nextStatus === 'active' ? 'Faol' : 'Faol emas'}\`,
    }),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function changeTeacherPasswordRecord(
  db: SmartMizDatabase,
  teacherId: string,
  newPassword: string,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
  if (newPassword.length < 4) throw new Error("Parol kamida 4 ta belgidan iborat bo'lishi kerak.");
  const existing = db.teachers.find((t) => t.id === teacherId);
  if (!existing) throw new Error("O'qituvchi topilmadi.");

  const fullName = \`\${existing.lastName} \${existing.firstName}\`;
  const nextDb: SmartMizDatabase = {
    ...db,
    users: db.users.map((u) =>
      u.id === existing.userId ? { ...u, passwordHash: hashPasswordSync(newPassword) } : u
    ),
    activityLogs: appendLog(db, {
      actionType: 'teacher_password_changed',
      actingUser,
      targetType: 'teacher',
      targetId: teacherId,
      targetName: fullName,
      description: \`\${fullName} hisobi paroli yangilandi\`,
    }),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteTeacherWithReassignmentRecord(
  db: SmartMizDatabase,
  teacherId: string,
  reassignToTeacherId: string | null,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
  const existing = db.teachers.find((t) => t.id === teacherId);
  if (!existing) throw new Error("O'qituvchi topilmadi.");

  const assignedGroups = db.groups.filter((g) => g.teacherId === teacherId);
  if (assignedGroups.length > 0 && reassignToTeacherId === teacherId) {
    throw new Error("Guruhlarni o'chirilayotgan o'qituvchining o'ziga biriktirib bo'lmaydi.");
  }

  const targetTeacher = reassignToTeacherId
    ? db.teachers.find((t) => t.id === reassignToTeacherId)
    : null;

  const fullName = \`\${existing.lastName} \${existing.firstName}\`;
  let logs = db.activityLogs;

  if (assignedGroups.length > 0) {
    const desc = targetTeacher
      ? \`\${assignedGroups.length} ta guruh \${targetTeacher.lastName} \${targetTeacher.firstName}ga qayta biriktirildi\`
      : \`\${assignedGroups.length} ta guruh o'qituvchisiz (biriktirilmagan) holatga o'tkazildi\`;

    logs = appendLog(
      { ...db, activityLogs: logs },
      {
        actionType: 'group_teacher_reassigned',
        actingUser,
        targetType: 'group',
        targetId: assignedGroups.map((g) => g.id).join(','),
        targetName: assignedGroups.map((g) => g.name).join(', '),
        description: desc,
      }
    );
  }

  logs = appendLog(
    { ...db, activityLogs: logs },
    {
      actionType: 'teacher_deleted',
      actingUser,
      targetType: 'teacher',
      targetId: teacherId,
      targetName: fullName,
      description: \`O'qituvchi o'chirildi: \${fullName}. Guruhlar va tarixiy davomat ma'lumotlari saqlab qolindi.\`,
    }
  );

  const nextDb: SmartMizDatabase = {
    ...db,
    teachers: db.teachers.filter((t) => t.id !== teacherId),
    users: db.users.filter((u) => u.id !== existing.userId),
    groups: db.groups.map((g) =>
      g.teacherId === teacherId ? { ...g, teacherId: reassignToTeacherId || '' } : g
    ),
    activityLogs: logs,
  };
  saveDatabase(nextDb);
  return nextDb;
}

export interface CreateGroupInput {
  name: string;
  teacherId: string;
  course: string;
  lessonDays: DayOfWeek[];
  startTime: string;
  endTime: string;
  startDate: string;
  room?: string;
  description?: string;
  status: 'active' | 'inactive';
}

export function createGroupRecord(
  db: SmartMizDatabase,
  input: CreateGroupInput,
  actingUser: { userId: string; fullName: string; role: Role }
): { db: SmartMizDatabase; group: Group } {
  if (actingUser.role !== 'admin') throw new Error('Faqat administrator guruh yarata oladi.');
  if (!input.name.trim()) throw new Error('Guruh nomi kiritilishi shart.');
  if (!input.teacherId) throw new Error("O'qituvchi tanlanishi shart.");
  if (input.lessonDays.length === 0) throw new Error('Kamida bitta dars kuni tanlang.');

  const teacher = db.teachers.find((t) => t.id === input.teacherId);
  const teacherName = teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : "Noma'lum";

  const newGroup: Group = {
    id: generateId('grp'),
    name: input.name.trim(),
    teacherId: input.teacherId,
    course: input.course.trim(),
    lessonDays: input.lessonDays,
    startTime: input.startTime,
    endTime: input.endTime,
    startDate: input.startDate || getTodayISO(),
    room: input.room?.trim() || 'Asosiy xona',
    description: input.description?.trim() || '',
    status: input.status,
    createdAt: new Date().toISOString(),
  };

  const nextDb: SmartMizDatabase = {
    ...db,
    groups: [...db.groups, newGroup],
    activityLogs: appendLog(db, {
      actionType: 'group_created',
      actingUser,
      targetType: 'group',
      targetId: newGroup.id,
      targetName: newGroup.name,
      description: \`Yangi guruh yaratildi: \${newGroup.name} (\${newGroup.course}) — O'qituvchi: \${teacherName}\`,
    }),
  };
  saveDatabase(nextDb);
  return { db: nextDb, group: newGroup };
}

export function updateGroupRecord(
  db: SmartMizDatabase,
  groupId: string,
  updates: CreateGroupInput,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Faqat administrator guruhni tahrirlay oladi.');
  const existing = db.groups.find((g) => g.id === groupId);
  if (!existing) throw new Error('Guruh topilmadi.');

  const teacherChanged = existing.teacherId !== updates.teacherId;
  const newTeacher = db.teachers.find((t) => t.id === updates.teacherId);
  const newTeacherName = newTeacher ? \`\${newTeacher.lastName} \${newTeacher.firstName}\` : 'Biriktirilmagan';

  let logs = appendLog(db, {
    actionType: 'group_updated',
    actingUser,
    targetType: 'group',
    targetId: groupId,
    targetName: updates.name.trim(),
    description: \`Guruh ma'lumotlari yangilandi: \${updates.name.trim()}\`,
  });

  if (teacherChanged) {
    logs = appendLog(
      { ...db, activityLogs: logs },
      {
        actionType: 'group_teacher_reassigned',
        actingUser,
        targetType: 'group',
        targetId: groupId,
        targetName: updates.name.trim(),
        description: \`\${updates.name.trim()} guruhi o'qituvchisi o'zgartirildi → \${newTeacherName}\`,
      }
    );
  }

  const nextDb: SmartMizDatabase = {
    ...db,
    groups: db.groups.map((g) =>
      g.id === groupId
        ? {
            ...g,
            name: updates.name.trim(),
            teacherId: updates.teacherId,
            course: updates.course.trim(),
            lessonDays: updates.lessonDays,
            startTime: updates.startTime,
            endTime: updates.endTime,
            startDate: updates.startDate,
            room: updates.room?.trim() || 'Asosiy xona',
            description: updates.description?.trim() || '',
            status: updates.status,
          }
        : g
    ),
    activityLogs: logs,
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function deleteGroupRecord(
  db: SmartMizDatabase,
  groupId: string,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error("Faqat administrator guruhni o'chira oladi.");
  const existing = db.groups.find((g) => g.id === groupId);
  if (!existing) throw new Error('Guruh topilmadi.');

  const today = getTodayISO();

  const nextDb: SmartMizDatabase = {
    ...db,
    groups: db.groups.filter((g) => g.id !== groupId),
    students: db.students.map((s) =>
      s.groupId === groupId ? { ...s, groupId: '', status: 'inactive' } : s
    ),
    enrollments: db.enrollments.map((e) =>
      e.groupId === groupId && e.status === 'active'
        ? { ...e, status: 'removed', leftAt: today }
        : e
    ),
    // Historical attendance records are intentionally preserved!
    activityLogs: appendLog(db, {
      actionType: 'group_deleted',
      actingUser,
      targetType: 'group',
      targetId: groupId,
      targetName: existing.name,
      description: \`Guruh o'chirildi: \${existing.name}. Tarixiy davomat yozuvlari arxivda saqlab qolindi.\`,
    }),
  };

  saveDatabase(nextDb);
  return nextDb;
}

export interface CreateStudentInput {
  firstName: string;
  lastName: string;
  phone: string;
  parentPhone?: string;
  groupId: string;
  registrationDate: string;
  status: StudentStatus;
  notes?: string;
}

export function createStudentRecord(
  db: SmartMizDatabase,
  input: CreateStudentInput,
  actingUser: { userId: string; fullName: string; role: Role }
): { db: SmartMizDatabase; student: Student } {
  if (actingUser.role !== 'admin') throw new Error("Faqat administrator o'quvchi qo'sha oladi.");
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  if (!firstName || !lastName) throw new Error('Ism va familiya kiritilishi shart.');

  const formattedPhone = formatUzPhone(input.phone);
  // Prevent duplicate student enrollment in same group
  const dup = db.students.some(
    (s) =>
      s.groupId === input.groupId &&
      s.firstName.toLowerCase() === firstName.toLowerCase() &&
      s.lastName.toLowerCase() === lastName.toLowerCase() &&
      s.phone.replace(/\\D/g, '') === formattedPhone.replace(/\\D/g, '')
  );
  if (dup) {
    throw new Error("Bu o'quvchi tanlangan guruhda allaqachon ro'yxatdan o'tgan.");
  }

  const group = db.groups.find((g) => g.id === input.groupId);
  const studentId = generateId('std');
  const regDate = input.registrationDate || getTodayISO();

  const newStudent: Student = {
    id: studentId,
    firstName,
    lastName,
    phone: formattedPhone,
    parentPhone: input.parentPhone?.trim() ? formatUzPhone(input.parentPhone) : '',
    groupId: input.groupId,
    registrationDate: regDate,
    status: input.status,
    notes: input.notes?.trim() || '',
    createdAt: new Date().toISOString(),
  };

  const newEnrollments = input.groupId
    ? [
        ...db.enrollments,
        {
          id: generateId('enr'),
          studentId,
          groupId: input.groupId,
          groupNameSnapshot: group?.name || 'Guruh',
          joinedAt: regDate,
          status: 'active' as const,
        },
      ]
    : db.enrollments;

  const fullName = \`\${lastName} \${firstName}\`;
  const nextDb: SmartMizDatabase = {
    ...db,
    students: [...db.students, newStudent],
    enrollments: newEnrollments,
    activityLogs: appendLog(db, {
      actionType: 'student_created',
      actingUser,
      targetType: 'student',
      targetId: studentId,
      targetName: fullName,
      description: \`Yangi o'quvchi qo'shildi: \${fullName}\${group ? \` (\${group.name} guruhiga)\` : ''}\`,
    }),
  };

  saveDatabase(nextDb);
  return { db: nextDb, student: newStudent };
}

export function updateStudentRecord(
  db: SmartMizDatabase,
  studentId: string,
  updates: CreateStudentInput,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error("Faqat administrator o'quvchini tahrirlay oladi.");
  const existing = db.students.find((s) => s.id === studentId);
  if (!existing) throw new Error("O'quvchi topilmadi.");

  // If group changed via edit modal, treat it cleanly as enrollment update
  let nextDb = db;
  if (updates.groupId !== existing.groupId) {
    nextDb = transferStudentRecord(db, studentId, updates.groupId, actingUser);
  }

  const fullName = \`\${updates.lastName.trim()} \${updates.firstName.trim()}\`;
  const finalDb: SmartMizDatabase = {
    ...nextDb,
    students: nextDb.students.map((s) =>
      s.id === studentId
        ? {
            ...s,
            firstName: updates.firstName.trim(),
            lastName: updates.lastName.trim(),
            phone: formatUzPhone(updates.phone),
            parentPhone: updates.parentPhone?.trim() ? formatUzPhone(updates.parentPhone) : '',
            registrationDate: updates.registrationDate,
            status: updates.status,
            notes: updates.notes?.trim() || '',
          }
        : s
    ),
    activityLogs: appendLog(nextDb, {
      actionType: 'student_updated',
      actingUser,
      targetType: 'student',
      targetId: studentId,
      targetName: fullName,
      description: \`O'quvchi ma'lumotlari tahrirlandi: \${fullName}\`,
    }),
  };

  saveDatabase(finalDb);
  return finalDb;
}

export function transferStudentRecord(
  db: SmartMizDatabase,
  studentId: string,
  targetGroupId: string,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error("Faqat administrator o'quvchini ko'chira oladi.");
  const student = db.students.find((s) => s.id === studentId);
  if (!student) throw new Error("O'quvchi topilmadi.");
  if (student.groupId === targetGroupId) return db;

  const fromGroup = db.groups.find((g) => g.id === student.groupId);
  const toGroup = db.groups.find((g) => g.id === targetGroupId);
  const today = getTodayISO();
  const fullName = \`\${student.lastName} \${student.firstName}\`;

  const updatedEnrollments = db.enrollments.map((e) =>
    e.studentId === studentId && e.status === 'active'
      ? { ...e, status: 'transferred' as const, leftAt: today }
      : e
  );

  if (targetGroupId && toGroup) {
    updatedEnrollments.push({
      id: generateId('enr'),
      studentId,
      groupId: targetGroupId,
      groupNameSnapshot: toGroup.name,
      joinedAt: today,
      status: 'active',
    });
  }

  const nextDb: SmartMizDatabase = {
    ...db,
    students: db.students.map((s) =>
      s.id === studentId
        ? { ...s, groupId: targetGroupId, status: targetGroupId ? 'active' : s.status }
        : s
    ),
    enrollments: updatedEnrollments,
    activityLogs: appendLog(db, {
      actionType: 'student_transferred',
      actingUser,
      targetType: 'student',
      targetId: studentId,
      targetName: fullName,
      description: \`\${fullName} "\${fromGroup?.name || 'Guruhsiz'}" guruhidan "\${toGroup?.name || 'Guruhsiz'}" guruhiga o'tkazildi\`,
    }),
  };

  saveDatabase(nextDb);
  return nextDb;
}

export function deleteStudentRecord(
  db: SmartMizDatabase,
  studentId: string,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error("Faqat administrator o'quvchini o'chira oladi.");
  const existing = db.students.find((s) => s.id === studentId);
  if (!existing) throw new Error("O'quvchi topilmadi.");
  const fullName = \`\${existing.lastName} \${existing.firstName}\`;
  const today = getTodayISO();

  const nextDb: SmartMizDatabase = {
    ...db,
    students: db.students.filter((s) => s.id !== studentId),
    enrollments: db.enrollments.map((e) =>
      e.studentId === studentId && e.status === 'active'
        ? { ...e, status: 'removed', leftAt: today }
        : e
    ),
    activityLogs: appendLog(db, {
      actionType: 'student_deleted',
      actingUser,
      targetType: 'student',
      targetId: studentId,
      targetName: fullName,
      description: \`O'quvchi o'chirildi: \${fullName}\`,
    }),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export interface AttendanceEntryInput {
  studentId: string;
  status: AttendanceStatus;
  excuseReason?: ExcuseReason;
  customReason?: string;
}

export function saveGroupAttendanceRecords(
  db: SmartMizDatabase,
  groupId: string,
  date: string,
  entries: AttendanceEntryInput[],
  actingUser: { userId: string; fullName: string; role: Role; teacherId?: string }
): SmartMizDatabase {
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) throw new Error('Guruh topilmadi.');

  // Strict RBAC check
  if (actingUser.role === 'teacher' && group.teacherId !== actingUser.teacherId) {
    throw new Error("Siz faqat o'zingizga biriktirilgan guruhlar davomatini belgilashingiz mumkin.");
  }

  const now = new Date().toISOString();
  const isAdminEdit = actingUser.role === 'admin';
  const existingForDate = db.attendance.filter((a) => a.groupId === groupId && a.date === date);
  const hadExisting = existingForDate.length > 0;

  // Deduplicate entries by studentId
  const entryMap = new Map<string, AttendanceEntryInput>();
  entries.forEach((e) => entryMap.set(e.studentId, e));

  const remaining = db.attendance.filter(
    (a) => !(a.groupId === groupId && a.date === date && entryMap.has(a.studentId))
  );

  const upserted: AttendanceRecord[] = Array.from(entryMap.values()).map((entry) => {
    const student = db.students.find((s) => s.id === entry.studentId);
    const prev = existingForDate.find((a) => a.studentId === entry.studentId);
    return {
      id: prev?.id || generateId('att'),
      studentId: entry.studentId,
      studentNameSnapshot: student ? \`\${student.lastName} \${student.firstName}\` : prev?.studentNameSnapshot || "O'quvchi",
      groupId,
      groupNameSnapshot: group.name,
      teacherId: group.teacherId,
      date,
      status: entry.status,
      excuseReason: entry.status === 'sababli' ? entry.excuseReason || 'Boshqa sabab' : undefined,
      customReason:
        entry.status === 'sababli' && entry.customReason?.trim()
          ? entry.customReason.trim()
          : undefined,
      markedByUserId: actingUser.userId,
      markedByName: actingUser.fullName,
      correctedByAdmin: isAdminEdit && hadExisting ? true : prev?.correctedByAdmin,
      updatedAt: now,
    };
  });

  const keldiCount = upserted.filter((r) => r.status === 'keldi').length;
  const sababliCount = upserted.filter((r) => r.status === 'sababli').length;
  const sababsizCount = upserted.filter((r) => r.status === 'sababsiz').length;

  const nextDb: SmartMizDatabase = {
    ...db,
    attendance: [...remaining, ...upserted],
    activityLogs: appendLog(db, {
      actionType: isAdminEdit && hadExisting ? 'attendance_corrected' : 'attendance_saved',
      actingUser,
      targetType: 'attendance',
      targetId: groupId,
      targetName: group.name,
      description:
        isAdminEdit && hadExisting
          ? \`Administrator tomonidan \${group.name} (\${date}) davomati tuzatildi: \${keldiCount} keldi, \${sababliCount} sababli, \${sababsizCount} sababsiz\`
          : \`\${group.name} (\${date}) davomati saqlandi: \${keldiCount} keldi, \${sababliCount} sababli, \${sababsizCount} sababsiz\`,
    }),
  };

  saveDatabase(nextDb);
  return nextDb;
}

export function updateSingleAttendanceRecord(
  db: SmartMizDatabase,
  recordId: string,
  updates: {
    status: AttendanceStatus;
    excuseReason?: ExcuseReason;
    customReason?: string;
  },
  actingUser: { userId: string; fullName: string; role: Role; teacherId?: string }
): SmartMizDatabase {
  const existing = db.attendance.find((a) => a.id === recordId);
  if (!existing) throw new Error('Davomat yozuvi topilmadi.');

  const group = db.groups.find((g) => g.id === existing.groupId);
  if (actingUser.role === 'teacher' && group?.teacherId !== actingUser.teacherId) {
    throw new Error("Siz faqat o'z guruhingiz davomatini tahrirlay olasiz.");
  }

  const nextDb: SmartMizDatabase = {
    ...db,
    attendance: db.attendance.map((a) =>
      a.id === recordId
        ? {
            ...a,
            status: updates.status,
            excuseReason: updates.status === 'sababli' ? updates.excuseReason || 'Boshqa sabab' : undefined,
            customReason: updates.status === 'sababli' ? updates.customReason?.trim() : undefined,
            markedByUserId: actingUser.userId,
            markedByName: actingUser.fullName,
            correctedByAdmin: actingUser.role === 'admin' ? true : a.correctedByAdmin,
            updatedAt: new Date().toISOString(),
          }
        : a
    ),
    activityLogs: appendLog(db, {
      actionType: actingUser.role === 'admin' ? 'attendance_corrected' : 'attendance_saved',
      actingUser,
      targetType: 'attendance',
      targetId: existing.groupId,
      targetName: existing.studentNameSnapshot,
      description: \`\${existing.studentNameSnapshot} (\${existing.groupNameSnapshot}, \${existing.date}) davomati "\${existing.status}" dan "\${updates.status}" ga o'zgartirildi\`,
    }),
  };

  saveDatabase(nextDb);
  return nextDb;
}

export function updateCenterSettingsRecord(
  db: SmartMizDatabase,
  settings: CenterSettings,
  actingUser: { userId: string; fullName: string; role: Role }
): SmartMizDatabase {
  if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
  const nextDb: SmartMizDatabase = {
    ...db,
    settings,
    activityLogs: appendLog(db, {
      actionType: 'settings_updated',
      actingUser,
      targetType: 'settings',
      targetId: 'center_settings',
      targetName: settings.centerName,
      description: \`Markaz sozlamalari yangilandi (\${settings.centerName})\`,
    }),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export function updateAdminPasswordRecord(
  db: SmartMizDatabase,
  userId: string,
  newPassword: string
): SmartMizDatabase {
  if (newPassword.length < 4) throw new Error("Parol kamida 4 ta belgidan iborat bo'lishi kerak.");
  const nextDb: SmartMizDatabase = {
    ...db,
    users: db.users.map((u) =>
      u.id === userId ? { ...u, passwordHash: hashPasswordSync(newPassword) } : u
    ),
  };
  saveDatabase(nextDb);
  return nextDb;
}

export interface ScheduleConflict {
  conflictingGroupId: string;
  conflictingGroupName: string;
  day: DayOfWeek;
  timeRange: string;
  reason: 'teacher' | 'room';
}

export function detectScheduleConflicts(
  db: SmartMizDatabase,
  params: {
    teacherId: string;
    lessonDays: DayOfWeek[];
    startTime: string;
    endTime: string;
    room?: string;
    excludeGroupId?: string;
  }
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  if (!params.startTime || !params.endTime || params.lessonDays.length === 0) return conflicts;

  db.groups
    .filter((g) => g.status === 'active' && g.id !== params.excludeGroupId)
    .forEach((group) => {
      const sameTeacher = params.teacherId && group.teacherId === params.teacherId;
      const sameRoom =
        params.room &&
        group.room &&
        params.room.trim().toLowerCase() === group.room.trim().toLowerCase();

      if (!sameTeacher && !sameRoom) return;

      if (!timesOverlap(params.startTime, params.endTime, group.startTime, group.endTime)) return;

      group.lessonDays.forEach((day) => {
        if (params.lessonDays.includes(day)) {
          conflicts.push({
            conflictingGroupId: group.id,
            conflictingGroupName: group.name,
            day,
            timeRange: \`\${group.startTime}–\${group.endTime}\`,
            reason: sameTeacher ? 'teacher' : 'room',
          });
        }
      });
    });

  return conflicts;
}

export function getAllScheduleSlots(db: SmartMizDatabase): ScheduleSlot[] {
  const slots: ScheduleSlot[] = [];
  db.groups.forEach((g) => {
    const teacher = db.teachers.find((t) => t.id === g.teacherId);
    const teacherName = teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : 'Biriktirilmagan';
    g.lessonDays.forEach((day) => {
      slots.push({
        id: \`\${g.id}_\${day}\`,
        groupId: g.id,
        groupName: g.name,
        course: g.course,
        teacherId: g.teacherId,
        teacherName,
        day,
        startTime: g.startTime,
        endTime: g.endTime,
        room: g.room || 'Asosiy xona',
        status: g.status,
      });
    });
  });
  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}
`;export{e as default};