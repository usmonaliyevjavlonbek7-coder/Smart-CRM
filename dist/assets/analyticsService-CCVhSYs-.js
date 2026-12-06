var e=`import { AttendanceRecord, Group, SmartMizDatabase, Student, Teacher } from '../types';
import { formatUzShortDate, getOffsetDateISO, getTodayISO, getUzDayOfWeek } from '../utils/formatters';

export interface AttendanceSummary {
  total: number;
  keldi: number;
  sababli: number;
  sababsiz: number;
  percentage: number;
}

export function calculateAttendanceSummary(records: AttendanceRecord[]): AttendanceSummary {
  const total = records.length;
  const keldi = records.filter((r) => r.status === 'keldi').length;
  const sababli = records.filter((r) => r.status === 'sababli').length;
  const sababsiz = records.filter((r) => r.status === 'sababsiz').length;
  const percentage = total > 0 ? Math.round((keldi / total) * 100) : 0;
  return { total, keldi, sababli, sababsiz, percentage };
}

export function getGroupAttendanceStats(db: SmartMizDatabase, groupId: string): AttendanceSummary {
  const records = db.attendance.filter((a) => a.groupId === groupId);
  return calculateAttendanceSummary(records);
}

export function getStudentAttendanceStats(db: SmartMizDatabase, studentId: string): AttendanceSummary {
  const records = db.attendance.filter((a) => a.studentId === studentId);
  return calculateAttendanceSummary(records);
}

export function getTeacherAttendanceStats(db: SmartMizDatabase, teacherId: string): AttendanceSummary {
  const teacherGroupIds = new Set(db.groups.filter((g) => g.teacherId === teacherId).map((g) => g.id));
  const records = db.attendance.filter((a) => teacherGroupIds.has(a.groupId) || a.teacherId === teacherId);
  return calculateAttendanceSummary(records);
}

export function getAdminDashboardStats(db: SmartMizDatabase) {
  const today = getTodayISO();
  const todayDay = getUzDayOfWeek(today);

  const totalTeachers = db.teachers.length;
  const activeTeachers = db.teachers.filter((t) => t.status === 'active').length;
  const totalGroups = db.groups.length;
  const activeGroups = db.groups.filter((g) => g.status === 'active').length;
  const totalStudents = db.students.length;
  const activeStudents = db.students.filter((s) => s.status === 'active').length;

  const todayRecords = db.attendance.filter((a) => a.date === today);
  const todayPresent = todayRecords.filter((a) => a.status === 'keldi').length;
  const todayExcused = todayRecords.filter((a) => a.status === 'sababli').length;
  const todayUnexcused = todayRecords.filter((a) => a.status === 'sababsiz').length;

  const overall = calculateAttendanceSummary(db.attendance);

  const todaysGroups = db.groups
    .filter((g) => g.status === 'active' && g.lessonDays.includes(todayDay))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Attendance by group
  const groupPerformance = db.groups.map((group) => {
    const stats = getGroupAttendanceStats(db, group.id);
    const teacher = db.teachers.find((t) => t.id === group.teacherId);
    const studentCount = db.students.filter((s) => s.groupId === group.id).length;
    return {
      id: group.id,
      name: group.name,
      course: group.course,
      teacherName: teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : 'Biriktirilmagan',
      studentCount,
      ...stats,
    };
  });

  // Attendance by teacher
  const teacherPerformance = db.teachers.map((teacher) => {
    const stats = getTeacherAttendanceStats(db, teacher.id);
    const groups = db.groups.filter((g) => g.teacherId === teacher.id);
    const groupIds = new Set(groups.map((g) => g.id));
    const studentCount = db.students.filter((s) => groupIds.has(s.groupId)).length;
    return {
      id: teacher.id,
      name: \`\${teacher.lastName} \${teacher.firstName}\`,
      specialization: teacher.specialization,
      groupCount: groups.length,
      studentCount,
      ...stats,
    };
  });

  // Low attendance groups (< 80% and has records)
  const lowAttendanceGroups = groupPerformance
    .filter((g) => g.total > 0 && g.percentage < 80)
    .sort((a, b) => a.percentage - b.percentage);

  // Frequent absences (2+ sababsiz)
  const frequentAbsences = db.students
    .map((student) => {
      const stats = getStudentAttendanceStats(db, student.id);
      const group = db.groups.find((g) => g.id === student.groupId);
      return {
        student,
        groupName: group?.name || 'Guruhsiz',
        ...stats,
      };
    })
    .filter((item) => item.sababsiz >= 2)
    .sort((a, b) => b.sababsiz - a.sababsiz)
    .slice(0, 8);

  return {
    totalTeachers,
    activeTeachers,
    totalGroups,
    activeGroups,
    totalStudents,
    activeStudents,
    todayPresent,
    todayExcused,
    todayUnexcused,
    todayTotalMarked: todayRecords.length,
    overallPercentage: overall.percentage,
    overallSummary: overall,
    todaysGroups,
    groupPerformance,
    teacherPerformance,
    lowAttendanceGroups,
    frequentAbsences,
  };
}

export function getAttendanceTrendData(
  db: SmartMizDatabase,
  daysCount = 14,
  filter?: { teacherId?: string; groupId?: string }
) {
  const today = getTodayISO();
  const points: Array<{
    date: string;
    label: string;
    keldi: number;
    sababli: number;
    sababsiz: number;
    foiz: number;
  }> = [];

  let allowedGroupIds: Set<string> | null = null;
  if (filter?.teacherId) {
    allowedGroupIds = new Set(
      db.groups.filter((g) => g.teacherId === filter.teacherId).map((g) => g.id)
    );
  }

  for (let i = daysCount - 1; i >= 0; i--) {
    const dateISO = getOffsetDateISO(-i, today);
    const dayRecords = db.attendance.filter((a) => {
      if (a.date !== dateISO) return false;
      if (filter?.groupId && a.groupId !== filter.groupId) return false;
      if (allowedGroupIds && !allowedGroupIds.has(a.groupId)) return false;
      return true;
    });

    if (dayRecords.length === 0) continue;

    const summary = calculateAttendanceSummary(dayRecords);
    points.push({
      date: dateISO,
      label: formatUzShortDate(dateISO),
      keldi: summary.keldi,
      sababli: summary.sababli,
      sababsiz: summary.sababsiz,
      foiz: summary.percentage,
    });
  }

  return points;
}

export function getTeacherDashboardStats(db: SmartMizDatabase, teacherId: string) {
  const today = getTodayISO();
  const todayDay = getUzDayOfWeek(today);

  const myGroups = db.groups.filter((g) => g.teacherId === teacherId);
  const myGroupIds = new Set(myGroups.map((g) => g.id));
  const myStudents = db.students.filter((s) => myGroupIds.has(s.groupId));
  const myAttendance = db.attendance.filter((a) => myGroupIds.has(a.groupId));

  const todayLessons = myGroups
    .filter((g) => g.status === 'active' && g.lessonDays.includes(todayDay))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayRecords = myAttendance.filter((a) => a.date === today);
  const todayPresent = todayRecords.filter((a) => a.status === 'keldi').length;
  const todayAbsent = todayRecords.filter((a) => a.status === 'sababli' || a.status === 'sababsiz').length;
  const overall = calculateAttendanceSummary(myAttendance);

  return {
    myGroups,
    myStudents,
    todayLessons,
    todayRecords,
    todayPresent,
    todayAbsent,
    overallPercentage: overall.percentage,
    overallSummary: overall,
  };
}

export interface GlobalSearchResults {
  teachers: Teacher[];
  groups: Group[];
  students: Student[];
}

export function searchGlobalEntities(
  db: SmartMizDatabase,
  query: string,
  role: 'admin' | 'teacher',
  teacherId?: string
): GlobalSearchResults {
  const q = query.trim().toLowerCase();
  if (!q) return { teachers: [], groups: [], students: [] };

  const visibleGroups =
    role === 'admin' ? db.groups : db.groups.filter((g) => g.teacherId === teacherId);
  const visibleGroupIds = new Set(visibleGroups.map((g) => g.id));

  const teachers =
    role === 'admin'
      ? db.teachers.filter(
          (t) =>
            \`\${t.firstName} \${t.lastName}\`.toLowerCase().includes(q) ||
            t.username.toLowerCase().includes(q) ||
            t.specialization.toLowerCase().includes(q) ||
            t.phone.toLowerCase().includes(q)
        )
      : [];

  const groups = visibleGroups.filter(
    (g) => g.name.toLowerCase().includes(q) || g.course.toLowerCase().includes(q)
  );

  const students = db.students.filter((s) => {
    if (role === 'teacher' && !visibleGroupIds.has(s.groupId)) return false;
    return (
      \`\${s.firstName} \${s.lastName}\`.toLowerCase().includes(q) ||
      \`\${s.lastName} \${s.firstName}\`.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q)
    );
  });

  return {
    teachers: teachers.slice(0, 6),
    groups: groups.slice(0, 6),
    students: students.slice(0, 8),
  };
}
`;export{e as default};