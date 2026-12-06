var e=`import {
  ActivityLog,
  AttendanceRecord,
  AttendanceStatus,
  ExcuseReason,
  Group,
  GroupEnrollment,
  SmartMizDatabase,
  Student,
  Teacher,
  UserAccount,
} from '../types';
import { getOffsetDateISO, getTodayISO, getUzDayOfWeek, hashPasswordSync } from '../utils/formatters';

const DEMO_STUDENTS_BY_GROUP: Record<string, Array<{ firstName: string; lastName: string; phone: string; parentPhone: string }>> = {
  grp_frontend_beginner: [
    { firstName: 'Sardorbek', lastName: 'Abdullayev', phone: '+998 90 231 14 55', parentPhone: '+998 90 112 34 50' },
    { firstName: 'Madinaxon', lastName: 'Karimova', phone: '+998 91 654 22 18', parentPhone: '+998 91 340 11 09' },
    { firstName: 'Jasurbek', lastName: 'Toshmatov', phone: '+998 93 412 88 90', parentPhone: '+998 93 200 45 12' },
    { firstName: 'Zilola', lastName: 'Rahmonova', phone: '+998 94 551 09 32', parentPhone: '+998 94 118 76 44' },
    { firstName: 'Muhammadali', lastName: 'Ismoilov', phone: '+998 99 812 37 64', parentPhone: '+998 99 405 19 82' },
    { firstName: 'Shahnoza', lastName: 'Yuldasheva', phone: '+998 90 589 41 20', parentPhone: '+998 90 311 28 77' },
    { firstName: 'Diyorbek', lastName: 'Xolmatov', phone: '+998 91 204 75 11', parentPhone: '+998 91 774 30 05' },
    { firstName: 'Sevinch', lastName: 'Qodirova', phone: '+998 93 908 16 43', parentPhone: '+998 93 612 94 21' },
    { firstName: 'Behruzbek', lastName: 'Nurmatov', phone: '+998 95 147 62 38', parentPhone: '+998 95 218 04 99' },
    { firstName: 'Gulasal', lastName: 'Mirzayeva', phone: '+998 97 332 54 07', parentPhone: '+998 97 501 66 13' },
    { firstName: 'Azizbek', lastName: 'Sultonov', phone: '+998 90 742 19 85', parentPhone: '+998 90 882 41 03' },
    { firstName: 'Dilnoza', lastName: 'Ergasheva', phone: '+998 91 498 63 27', parentPhone: '+998 91 605 72 19' },
  ],
  grp_frontend_advanced: [
    { firstName: 'Shohruhbek', lastName: 'Alimov', phone: '+998 90 611 45 92', parentPhone: '+998 90 225 78 14' },
    { firstName: 'Mohinur', lastName: 'Sobirova', phone: '+998 91 783 20 61', parentPhone: '+998 91 412 59 33' },
    { firstName: 'Islombek', lastName: 'G‘aniyev', phone: '+998 93 524 81 09', parentPhone: '+998 93 119 47 80' },
    { firstName: 'Parizoda', lastName: 'Nazarova', phone: '+998 94 672 34 15', parentPhone: '+998 94 830 22 46' },
    { firstName: 'Umidjon', lastName: 'Olimov', phone: '+998 99 341 90 28', parentPhone: '+998 99 512 63 74' },
    { firstName: 'Kamola', lastName: 'Mamatqulova', phone: '+998 90 439 77 12', parentPhone: '+998 90 915 38 60' },
    { firstName: 'Boburbek', lastName: 'Turgunov', phone: '+998 91 856 13 49', parentPhone: '+998 91 304 82 55' },
    { firstName: 'Ruxshona', lastName: 'Axmedova', phone: '+998 93 740 52 86', parentPhone: '+998 93 488 19 20' },
    { firstName: 'Sanjarbek', lastName: 'Botirov', phone: '+998 95 602 28 73', parentPhone: '+998 95 771 40 16' },
    { firstName: 'Nargiza', lastName: 'Hamidova', phone: '+998 97 819 65 40', parentPhone: '+998 97 234 91 08' },
    { firstName: 'Otabek', lastName: 'Zokirov', phone: '+998 90 318 94 57', parentPhone: '+998 90 662 15 39' },
    { firstName: 'Malika', lastName: 'Shukurova', phone: '+998 91 925 36 04', parentPhone: '+998 91 540 77 28' },
  ],
  grp_js_foundation: [
    { firstName: 'Jahongir', lastName: 'Qo‘chqorov', phone: '+998 90 815 27 43', parentPhone: '+998 90 442 61 90' },
    { firstName: 'Mushtariy', lastName: 'Yusupova', phone: '+998 91 367 89 12', parentPhone: '+998 91 710 24 58' },
    { firstName: 'Farruxbek', lastName: 'Mamadaliyev', phone: '+998 93 649 10 75', parentPhone: '+998 93 805 33 41' },
    { firstName: 'Nigora', lastName: 'Komilova', phone: '+998 94 218 56 84', parentPhone: '+998 94 590 12 37' },
    { firstName: 'Ulug‘bek', lastName: 'Saidov', phone: '+998 99 704 42 19', parentPhone: '+998 99 183 95 62' },
    { firstName: 'Shirin', lastName: 'Tursunova', phone: '+998 90 953 18 66', parentPhone: '+998 90 278 44 01' },
    { firstName: 'Asadbek', lastName: 'Vohidov', phone: '+998 91 512 73 29', parentPhone: '+998 91 889 16 40' },
    { firstName: 'Laylo', lastName: 'Ibragimova', phone: '+998 93 391 64 58', parentPhone: '+998 93 620 71 93' },
    { firstName: 'Temurbek', lastName: 'Qobilov', phone: '+998 95 430 85 14', parentPhone: '+998 95 912 07 26' },
    { firstName: 'Nozima', lastName: 'Xasanova', phone: '+998 97 684 21 97', parentPhone: '+998 97 349 58 11' },
    { firstName: 'Humoyun', lastName: 'Baxtiyorov', phone: '+998 90 127 69 35', parentPhone: '+998 90 554 83 22' },
    { firstName: 'Charos', lastName: 'Fayzullayeva', phone: '+998 91 790 48 63', parentPhone: '+998 91 213 90 74' },
  ],
};

export function createSeedDatabase(): SmartMizDatabase {
  const today = getTodayISO();
  const createdAt = new Date().toISOString();

  const adminUser: UserAccount = {
    id: 'usr_admin_1',
    username: 'usmonaliyev',
    passwordHash: hashPasswordSync('javlonbek'),
    role: 'admin',
    fullName: 'Usmonaliyev (Administrator)',
    status: 'active',
    createdAt,
  };

  const teacherUser: UserAccount = {
    id: 'usr_teacher_1',
    username: 'ustoz',
    passwordHash: hashPasswordSync('smartmiz123'),
    role: 'teacher',
    fullName: 'Usmonaliyev Javlonbek',
    teacherId: 'tch_1',
    status: 'active',
    createdAt,
  };

  const demoTeacher: Teacher = {
    id: 'tch_1',
    userId: 'usr_teacher_1',
    firstName: 'Javlonbek',
    lastName: 'Usmonaliyev',
    username: 'ustoz',
    phone: '+998 90 345 12 88',
    specialization: 'Frontend & JavaScript',
    status: 'active',
    createdAt,
  };

  const groups: Group[] = [
    {
      id: 'grp_frontend_beginner',
      name: 'Frontend Beginner',
      teacherId: 'tch_1',
      course: 'HTML, CSS & Responsive Web',
      lessonDays: ['Dushanba', 'Chorshanba', 'Juma'],
      startTime: '09:00',
      endTime: '11:00',
      startDate: getOffsetDateISO(-45, today),
      room: '201-xona',
      description: 'Veb dasturlash asoslari, HTML5, CSS3, Flexbox, Grid va zamonaviy interfeys qurish.',
      status: 'active',
      createdAt,
    },
    {
      id: 'grp_frontend_advanced',
      name: 'Frontend Advanced',
      teacherId: 'tch_1',
      course: 'React.js & Frontend Architecture',
      lessonDays: ['Seshanba', 'Payshanba', 'Shanba'],
      startTime: '14:00',
      endTime: '16:00',
      startDate: getOffsetDateISO(-60, today),
      room: '204-xona',
      description: 'React hooks, state boshqaruvi, API integratsiyasi va real loyiha arxitekturasi.',
      status: 'active',
      createdAt,
    },
    {
      id: 'grp_js_foundation',
      name: 'JavaScript Foundation',
      teacherId: 'tch_1',
      course: 'JavaScript ES6+ & Algorithms',
      lessonDays: ['Dushanba', 'Chorshanba', 'Juma'],
      startTime: '16:30',
      endTime: '18:30',
      startDate: getOffsetDateISO(-30, today),
      room: '201-xona',
      description: 'JavaScript sintaksisi, DOM manipulyatsiyasi, asinxron dasturlash va mantiqiy masalalar.',
      status: 'active',
      createdAt,
    },
  ];

  const students: Student[] = [];
  const enrollments: GroupEnrollment[] = [];
  const attendance: AttendanceRecord[] = [];

  groups.forEach((group, gIdx) => {
    const list = DEMO_STUDENTS_BY_GROUP[group.id] || [];
    list.forEach((item, sIdx) => {
      const studentId = \`std_\${gIdx + 1}_\${sIdx + 1}\`;
      const regDate = getOffsetDateISO(-(30 - (sIdx % 12)), today);
      students.push({
        id: studentId,
        firstName: item.firstName,
        lastName: item.lastName,
        phone: item.phone,
        parentPhone: item.parentPhone,
        groupId: group.id,
        registrationDate: regDate,
        status: 'active',
        notes: sIdx === 0 ? 'Guruh sardori' : '',
        createdAt,
      });

      enrollments.push({
        id: \`enr_\${studentId}_\${group.id}\`,
        studentId,
        groupId: group.id,
        groupNameSnapshot: group.name,
        joinedAt: regDate,
        status: 'active',
      });
    });
  });

  // Seed realistic historical attendance for the past 14 days (strictly on lesson days, excluding today so teacher/admin can mark today fresh OR see realistic history)
  const excuses: ExcuseReason[] = ['Kasallik', 'Oilaviy sabab', 'Boshqa sabab'];

  for (let d = 14; d >= 1; d--) {
    const dateISO = getOffsetDateISO(-d, today);
    const uzDay = getUzDayOfWeek(dateISO);

    groups.forEach((group) => {
      if (!group.lessonDays.includes(uzDay)) return;
      const groupStudents = students.filter((s) => s.groupId === group.id);
      groupStudents.forEach((student, idx) => {
        // Deterministic realistic attendance pattern (high attendance ~86-90%, some students miss more)
        const seedVal = (d * 17 + idx * 13 + group.name.length) % 20;
        let status: AttendanceStatus = 'keldi';
        let excuseReason: ExcuseReason | undefined;

        // Make 2 students in Beginner/Foundation have occasional sababsiz absences for realistic alerts
        if (idx === 10 && seedVal % 3 === 0) {
          status = 'sababsiz';
        } else if (idx === 6 && seedVal % 4 === 0) {
          status = 'sababli';
          excuseReason = excuses[(d + idx) % excuses.length];
        } else if (seedVal === 0) {
          status = 'sababsiz';
        } else if (seedVal === 1) {
          status = 'sababli';
          excuseReason = excuses[(d + idx) % excuses.length];
        }

        attendance.push({
          id: \`att_\${group.id}_\${student.id}_\${dateISO}\`,
          studentId: student.id,
          studentNameSnapshot: \`\${student.lastName} \${student.firstName}\`,
          groupId: group.id,
          groupNameSnapshot: group.name,
          teacherId: group.teacherId,
          date: dateISO,
          status,
          excuseReason,
          markedByUserId: teacherUser.id,
          markedByName: teacherUser.fullName,
          updatedAt: \`\${dateISO}T11:15:00.000Z\`,
        });
      });
    });
  }

  const activityLogs: ActivityLog[] = [
    {
      id: 'log_init_1',
      actionType: 'teacher_created',
      userId: adminUser.id,
      userName: adminUser.fullName,
      userRole: 'admin',
      targetType: 'teacher',
      targetId: demoTeacher.id,
      targetName: \`\${demoTeacher.lastName} \${demoTeacher.firstName}\`,
      description: \`O'qituvchi hisobi yaratildi (login: \${demoTeacher.username})\`,
      timestamp: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: 'log_init_2',
      actionType: 'group_created',
      userId: adminUser.id,
      userName: adminUser.fullName,
      userRole: 'admin',
      targetType: 'group',
      targetId: 'grp_frontend_beginner',
      targetName: 'Frontend Beginner',
      description: \`Frontend Beginner guruhi yaratildi va Usmonaliyev Javlonbekka biriktirildi\`,
      timestamp: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'log_init_3',
      actionType: 'group_created',
      userId: adminUser.id,
      userName: adminUser.fullName,
      userRole: 'admin',
      targetType: 'group',
      targetId: 'grp_frontend_advanced',
      targetName: 'Frontend Advanced',
      description: \`Frontend Advanced guruhi yaratildi va Usmonaliyev Javlonbekka biriktirildi\`,
      timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
    {
      id: 'log_init_4',
      actionType: 'attendance_saved',
      userId: teacherUser.id,
      userName: teacherUser.fullName,
      userRole: 'teacher',
      targetType: 'attendance',
      targetId: 'grp_js_foundation',
      targetName: 'JavaScript Foundation',
      description: \`JavaScript Foundation guruhi uchun davomat saqlandi (12 nafar o'quvchi)\`,
      timestamp: new Date(Date.now() - 3600000 * 14).toISOString(),
    },
  ];

  return {
    version: 1,
    users: [adminUser, teacherUser],
    teachers: [demoTeacher],
    groups,
    students,
    enrollments,
    attendance,
    activityLogs,
    settings: {
      centerName: 'SmartMiz Education Center',
      city: "Farg'ona, O'zbekiston",
      address: "Farg'ona shahri, Al-Farg'oniy ko'chasi, 48-uy",
      phone: '+998 73 244 12 00',
      workingHours: '08:30 – 20:30 (Dushanba – Shanba)',
      academicTerm: "2026-yil Qishki semestr",
    },
  };
}
`;export{e as default};