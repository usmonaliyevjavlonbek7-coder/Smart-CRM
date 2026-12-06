var e=`import { User as FirebaseUser } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedDatabase } from '../data/seedData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  firebaseAuth,
  firestoreDb,
  handleFirestoreError,
} from '../lib/firebase';
import {
  ActivityActionType,
  ActivityLog,
  AttendanceRecord,
  AttendanceStatus,
  CenterSettings,
  ExcuseReason,
  Group,
  GroupEnrollment,
  Role,
  SmartMizDatabase,
  Student,
  Teacher,
} from '../types';
import { formatUzPhone, generateId, getTodayISO } from '../utils/formatters';

export interface ActingUserInfo {
  userId: string;
  fullName: string;
  role: Role;
  teacherId?: string;
}

function tsToISO(val: unknown, fallback?: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return fallback || new Date().toISOString();
}

function cleanEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

function buildLogPayload(params: {
  actionType: ActivityActionType;
  actingUser: ActingUserInfo;
  targetType: ActivityLog['targetType'];
  targetId: string;
  targetName: string;
  description: string;
}) {
  return {
    actionType: params.actionType,
    userId: params.actingUser.userId,
    userName: params.actingUser.fullName,
    userRole: params.actingUser.role,
    targetType: params.targetType,
    targetId: params.targetId.slice(0, 500) || 'system',
    targetName: params.targetName.slice(0, 300) || 'Tizim',
    description: params.description.slice(0, 500) || 'Amal bajarildi',
    createdAt: serverTimestamp(),
  };
}

async function commitBatchedOperations(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
  pathLabel: string
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(firestoreDb);
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    chunk.forEach((apply) => apply(batch));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pathLabel);
    }
  }
}

export async function ensureAdminRegistryDoc(
  uid: string,
  email: string,
  fullName: string
): Promise<void> {
  if (cleanEmail(email) !== BOOTSTRAPPED_ADMIN_EMAIL) return;
  const adminRef = doc(firestoreDb, 'admins', uid);
  try {
    const snap = await getDoc(adminRef);
    if (!snap.exists()) {
      await setDoc(adminRef, {
        email: cleanEmail(email),
        fullName: fullName || 'Usmonaliyev (Administrator)',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, \`admins/\${uid}\`);
  }
}

export async function seedFirestoreIfNeeded(
  adminUid: string,
  adminEmail: string,
  adminName: string
): Promise<void> {
  const settingsRef = doc(firestoreDb, 'settings', 'center');
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/center');
  }

  if (settingsSnap.exists()) return;

  await ensureAdminRegistryDoc(adminUid, adminEmail, adminName);

  const seed = createSeedDatabase();

  // 1. Settings
  try {
    await setDoc(settingsRef, {
      centerName: seed.settings.centerName,
      city: seed.settings.city,
      address: seed.settings.address,
      phone: seed.settings.phone,
      workingHours: seed.settings.workingHours,
      academicTerm: seed.settings.academicTerm,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'settings/center');
  }

  // 2. Teachers (must exist before groups)
  await commitBatchedOperations(
    seed.teachers.map((t) => (batch) => {
      batch.set(doc(firestoreDb, 'teachers', t.id), {
        firstName: t.firstName,
        lastName: t.lastName,
        username: t.username,
        phone: t.phone,
        specialization: t.specialization,
        status: t.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'teachers'
  );

  // 3. Groups (must exist before students, enrollments, attendance)
  await commitBatchedOperations(
    seed.groups.map((g) => (batch) => {
      batch.set(doc(firestoreDb, 'groups', g.id), {
        name: g.name,
        teacherId: g.teacherId,
        teacherEmail: '',
        teacherAuthUid: '',
        course: g.course,
        lessonDays: g.lessonDays,
        startTime: g.startTime,
        endTime: g.endTime,
        startDate: g.startDate,
        room: g.room || 'Asosiy xona',
        description: g.description || '',
        status: g.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'groups'
  );

  // 4. Students (must exist before enrollments)
  const groupTeacherMap = new Map(seed.groups.map((g) => [g.id, g.teacherId]));
  await commitBatchedOperations(
    seed.students.map((s) => (batch) => {
      batch.set(doc(firestoreDb, 'students', s.id), {
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        parentPhone: s.parentPhone || '',
        groupId: s.groupId,
        teacherId: groupTeacherMap.get(s.groupId) || '',
        teacherEmail: '',
        teacherAuthUid: '',
        registrationDate: s.registrationDate,
        status: s.status,
        notes: s.notes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'students'
  );

  // 5. Enrollments
  await commitBatchedOperations(
    seed.enrollments.map((e) => (batch) => {
      batch.set(doc(firestoreDb, 'enrollments', e.id), {
        studentId: e.studentId,
        groupId: e.groupId,
        groupNameSnapshot: e.groupNameSnapshot,
        teacherEmail: '',
        joinedAt: e.joinedAt,
        status: e.status,
        updatedAt: serverTimestamp(),
      });
    }),
    'enrollments'
  );

  // 6. Attendance (markedByUserId MUST equal request.auth.uid for rules)
  await commitBatchedOperations(
    seed.attendance.map((a) => (batch) => {
      const payload: Record<string, unknown> = {
        studentId: a.studentId,
        studentNameSnapshot: a.studentNameSnapshot,
        groupId: a.groupId,
        groupNameSnapshot: a.groupNameSnapshot,
        teacherId: a.teacherId,
        teacherEmail: '',
        teacherAuthUid: '',
        date: a.date,
        status: a.status,
        markedByUserId: adminUid,
        markedByName: a.markedByName,
        updatedAt: serverTimestamp(),
      };
      if (a.status === 'sababli' && a.excuseReason) {
        payload.excuseReason = a.excuseReason;
      }
      if (a.status === 'sababli' && a.customReason) {
        payload.customReason = a.customReason;
      }
      batch.set(doc(firestoreDb, 'attendance', a.id), payload);
    }),
    'attendance'
  );

  // 7. Activity Logs (userId MUST equal request.auth.uid)
  await commitBatchedOperations(
    seed.activityLogs.map((l) => (batch) => {
      batch.set(doc(firestoreDb, 'activityLogs', l.id), {
        actionType: l.actionType,
        userId: adminUid,
        userName: adminName,
        userRole: 'admin',
        targetType: l.targetType,
        targetId: l.targetId,
        targetName: l.targetName,
        description: l.description,
        createdAt: serverTimestamp(),
      });
    }),
    'activityLogs'
  );
}

export type GoogleRoleResolution =
  | {
      ok: true;
      role: 'admin';
      fullName: string;
      email: string;
      isBootstrappedAdmin: boolean;
    }
  | {
      ok: true;
      role: 'teacher';
      teacher: Teacher;
      email: string;
    }
  | {
      ok: false;
      error: string;
    };

export async function resolveGoogleUserRole(
  firebaseUser: FirebaseUser
): Promise<GoogleRoleResolution> {
  const email = cleanEmail(firebaseUser.email);
  if (!email || !firebaseUser.emailVerified) {
    return {
      ok: false,
      error: "Google hisobingizning elektron pochtasi tasdiqlanmagan.",
    };
  }

  if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
    const fullName = firebaseUser.displayName || 'Usmonaliyev (Administrator)';
    await seedFirestoreIfNeeded(firebaseUser.uid, email, fullName);
    return {
      ok: true,
      role: 'admin',
      fullName,
      email,
      isBootstrappedAdmin: true,
    };
  }

  // Secondary admin check
  try {
    const adminSnap = await getDoc(doc(firestoreDb, 'admins', firebaseUser.uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      return {
        ok: true,
        role: 'admin',
        fullName:
          (typeof data.fullName === 'string' && data.fullName) ||
          firebaseUser.displayName ||
          'Administrator',
        email,
        isBootstrappedAdmin: false,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, \`admins/\${firebaseUser.uid}\`);
  }

  // Teacher lookup by verified email (allowed by firestore.rules allow list)
  let teacherSnap;
  try {
    teacherSnap = await getDocs(
      query(collection(firestoreDb, 'teachers'), where('email', '==', email), limit(1))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'teachers');
  }

  if (teacherSnap.empty) {
    // Also try matching authUid in case admin updated teacher record earlier
    try {
      teacherSnap = await getDocs(
        query(collection(firestoreDb, 'teachers'), where('authUid', '==', firebaseUser.uid), limit(1))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'teachers');
    }
  }

  if (teacherSnap.empty) {
    return {
      ok: false,
      error: \`Ushbu Google hisobi (\${email}) tizimga biriktirilmagan. Administrator sizning Gmail manzilingizni o'qituvchi profiliga qo'shishi kerak.\`,
    };
  }

  const docSnap = teacherSnap.docs[0];
  const data = docSnap.data();
  if (data.status !== 'active') {
    return {
      ok: false,
      error: "O'qituvchi hisobingiz faolsizlantirilgan. Administrator bilan bog'laning.",
    };
  }

  if (data.authUid !== firebaseUser.uid) {
    try {
      await updateDoc(doc(firestoreDb, 'teachers', docSnap.id), {
        authUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, \`teachers/\${docSnap.id}\`);
    }
  }

  const teacher: Teacher = {
    id: docSnap.id,
    userId: firebaseUser.uid,
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    username: String(data.username || ''),
    email: typeof data.email === 'string' ? data.email : email,
    authUid: firebaseUser.uid,
    phone: String(data.phone || ''),
    specialization: String(data.specialization || ''),
    status: data.status === 'inactive' ? 'inactive' : 'active',
    createdAt: tsToISO(data.createdAt),
  };

  return {
    ok: true,
    role: 'teacher',
    teacher,
    email,
  };
}

function mapTeacherDoc(id: string, data: Record<string, unknown>): Teacher {
  return {
    id,
    userId: (typeof data.authUid === 'string' && data.authUid) || id,
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    username: String(data.username || ''),
    email: typeof data.email === 'string' && data.email ? data.email : undefined,
    authUid: typeof data.authUid === 'string' && data.authUid ? data.authUid : undefined,
    phone: String(data.phone || ''),
    specialization: String(data.specialization || ''),
    status: data.status === 'inactive' ? 'inactive' : 'active',
    createdAt: tsToISO(data.createdAt),
  };
}

function mapGroupDoc(id: string, data: Record<string, unknown>): Group {
  return {
    id,
    name: String(data.name || ''),
    teacherId: String(data.teacherId || ''),
    course: String(data.course || ''),
    lessonDays: Array.isArray(data.lessonDays) ? (data.lessonDays as Group['lessonDays']) : [],
    startTime: String(data.startTime || '09:00'),
    endTime: String(data.endTime || '11:00'),
    startDate: String(data.startDate || getTodayISO()),
    room: typeof data.room === 'string' ? data.room : undefined,
    description: typeof data.description === 'string' ? data.description : undefined,
    status: data.status === 'inactive' ? 'inactive' : 'active',
    createdAt: tsToISO(data.createdAt),
  };
}

function mapStudentDoc(id: string, data: Record<string, unknown>): Student {
  return {
    id,
    firstName: String(data.firstName || ''),
    lastName: String(data.lastName || ''),
    phone: String(data.phone || ''),
    parentPhone: typeof data.parentPhone === 'string' ? data.parentPhone : '',
    groupId: String(data.groupId || ''),
    registrationDate: String(data.registrationDate || getTodayISO()),
    status: (data.status as Student['status']) || 'active',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: tsToISO(data.createdAt),
  };
}

function mapEnrollmentDoc(id: string, data: Record<string, unknown>): GroupEnrollment {
  return {
    id,
    studentId: String(data.studentId || ''),
    groupId: String(data.groupId || ''),
    groupNameSnapshot: String(data.groupNameSnapshot || ''),
    joinedAt: String(data.joinedAt || getTodayISO()),
    leftAt: typeof data.leftAt === 'string' && data.leftAt ? data.leftAt : undefined,
    status: (data.status as GroupEnrollment['status']) || 'active',
  };
}

function mapAttendanceDoc(id: string, data: Record<string, unknown>): AttendanceRecord {
  return {
    id,
    studentId: String(data.studentId || ''),
    studentNameSnapshot: String(data.studentNameSnapshot || ''),
    groupId: String(data.groupId || ''),
    groupNameSnapshot: String(data.groupNameSnapshot || ''),
    teacherId: String(data.teacherId || ''),
    date: String(data.date || getTodayISO()),
    status: (data.status as AttendanceStatus) || 'keldi',
    excuseReason: data.excuseReason as ExcuseReason | undefined,
    customReason: typeof data.customReason === 'string' ? data.customReason : undefined,
    markedByUserId: String(data.markedByUserId || ''),
    markedByName: String(data.markedByName || ''),
    correctedByAdmin: typeof data.correctedByAdmin === 'boolean' ? data.correctedByAdmin : undefined,
    updatedAt: tsToISO(data.updatedAt),
  };
}

function mapActivityLogDoc(id: string, data: Record<string, unknown>): ActivityLog {
  return {
    id,
    actionType: (data.actionType as ActivityActionType) || 'settings_updated',
    userId: String(data.userId || ''),
    userName: String(data.userName || ''),
    userRole: data.userRole === 'teacher' ? 'teacher' : 'admin',
    targetType: (data.targetType as ActivityLog['targetType']) || 'settings',
    targetId: String(data.targetId || ''),
    targetName: String(data.targetName || ''),
    description: String(data.description || ''),
    timestamp: tsToISO(data.createdAt),
  };
}

function mapSettingsDoc(data: Record<string, unknown>): CenterSettings {
  return {
    centerName: String(data.centerName || 'SmartMiz Education Center'),
    city: String(data.city || "Farg'ona, O'zbekiston"),
    address: String(data.address || "Farg'ona shahri"),
    phone: String(data.phone || '+998 73 244 12 00'),
    workingHours: String(data.workingHours || '08:30 – 20:30'),
    academicTerm: String(data.academicTerm || "2026-yil"),
  };
}

export function subscribeFirestoreDatabase(params: {
  role: Role;
  userEmail: string;
  isBootstrappedAdmin: boolean;
  initialBase: SmartMizDatabase;
  onData: (nextDb: SmartMizDatabase) => void;
  onError: (err: Error) => void;
}): () => void {
  const state: SmartMizDatabase = {
    ...params.initialBase,
    users: [],
    teachers: [],
    groups: [],
    students: [],
    enrollments: [],
    attendance: [],
    activityLogs: [],
  };

  const emit = () => {
    params.onData({
      ...state,
      teachers: [...state.teachers],
      groups: [...state.groups],
      students: [...state.students],
      enrollments: [...state.enrollments],
      attendance: [...state.attendance],
      activityLogs: [...state.activityLogs],
    });
  };

  const reportError = (err: unknown, path: string) => {
    try {
      handleFirestoreError(err, OperationType.GET, path);
    } catch (wrapped) {
      params.onError(wrapped as Error);
    }
  };

  const unsubs: Array<() => void> = [];

  // Settings
  unsubs.push(
    onSnapshot(
      doc(firestoreDb, 'settings', 'center'),
      (snap) => {
        if (snap.exists()) {
          state.settings = mapSettingsDoc(snap.data() as Record<string, unknown>);
          emit();
        }
      },
      (err) => reportError(err, 'settings/center')
    )
  );

  if (params.role === 'admin') {
    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'teachers'),
        (snap) => {
          state.teachers = snap.docs.map((d) => mapTeacherDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'teachers')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'groups'),
        (snap) => {
          state.groups = snap.docs.map((d) => mapGroupDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'groups')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'students'),
        (snap) => {
          state.students = snap.docs.map((d) => mapStudentDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'students')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'enrollments'),
        (snap) => {
          state.enrollments = snap.docs.map((d) => mapEnrollmentDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'enrollments')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(firestoreDb, 'attendance'),
        (snap) => {
          state.attendance = snap.docs.map((d) => mapAttendanceDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'attendance')
      )
    );

    if (params.isBootstrappedAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(firestoreDb, 'activityLogs'), orderBy('createdAt', 'desc'), limit(200)),
          (snap) => {
            state.activityLogs = snap.docs.map((d) =>
              mapActivityLogDoc(d.id, d.data() as Record<string, unknown>)
            );
            emit();
          },
          (err) => reportError(err, 'activityLogs')
        )
      );
    }
  } else {
    const email = cleanEmail(params.userEmail);

    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'teachers'), where('email', '==', email)),
        (snap) => {
          state.teachers = snap.docs.map((d) => mapTeacherDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'teachers')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'groups'), where('teacherEmail', '==', email)),
        (snap) => {
          state.groups = snap.docs.map((d) => mapGroupDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'groups')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'students'), where('teacherEmail', '==', email)),
        (snap) => {
          state.students = snap.docs.map((d) => mapStudentDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'students')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'enrollments'), where('teacherEmail', '==', email)),
        (snap) => {
          state.enrollments = snap.docs.map((d) => mapEnrollmentDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'enrollments')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestoreDb, 'attendance'), where('teacherEmail', '==', email)),
        (snap) => {
          state.attendance = snap.docs.map((d) => mapAttendanceDoc(d.id, d.data() as Record<string, unknown>));
          emit();
        },
        (err) => reportError(err, 'attendance')
      )
    );
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

// --- Firestore Write Operations ---

export async function fsCreateTeacher(
  teacher: Teacher,
  actingUser: ActingUserInfo
): Promise<void> {
  const fullName = \`\${teacher.lastName} \${teacher.firstName}\`;
  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => {
      const data: Record<string, unknown> = {
        firstName: teacher.firstName,
        lastName: teacher.lastName,
        username: teacher.username,
        phone: teacher.phone,
        specialization: teacher.specialization,
        status: teacher.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (teacher.email) data.email = cleanEmail(teacher.email);
      batch.set(doc(firestoreDb, 'teachers', teacher.id), data);
    },
    (batch) => {
      batch.set(
        doc(firestoreDb, 'activityLogs', generateId('log')),
        buildLogPayload({
          actionType: 'teacher_created',
          actingUser,
          targetType: 'teacher',
          targetId: teacher.id,
          targetName: fullName,
          description: \`Yangi o'qituvchi qo'shildi: \${fullName} (@\${teacher.username}, \${teacher.specialization})\`,
        })
      );
    },
  ];
  await commitBatchedOperations(ops, \`teachers/\${teacher.id}\`);
}

export async function fsUpdateTeacher(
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
  previousTeacher: Teacher,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  const fullName = \`\${updates.lastName.trim()} \${updates.firstName.trim()}\`;
  const nextEmail = updates.email !== undefined ? cleanEmail(updates.email) : cleanEmail(previousTeacher.email);
  const emailChanged = nextEmail !== cleanEmail(previousTeacher.email);

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => {
      const payload: Record<string, unknown> = {
        firstName: updates.firstName.trim(),
        lastName: updates.lastName.trim(),
        username: updates.username.trim().toLowerCase(),
        phone: formatUzPhone(updates.phone),
        specialization: updates.specialization.trim(),
        status: updates.status,
        email: nextEmail,
        updatedAt: serverTimestamp(),
      };
      if (emailChanged) {
        payload.authUid = '';
      }
      batch.update(doc(firestoreDb, 'teachers', teacherId), payload);
    },
  ];

  if (emailChanged) {
    const teacherGroups = dbSnapshot.groups.filter((g) => g.teacherId === teacherId);
    const groupIds = new Set(teacherGroups.map((g) => g.id));

    teacherGroups.forEach((g) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'groups', g.id), {
          teacherEmail: nextEmail,
          teacherAuthUid: '',
          updatedAt: serverTimestamp(),
        })
      );
    });

    dbSnapshot.students
      .filter((s) => groupIds.has(s.groupId))
      .forEach((s) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'students', s.id), {
            teacherEmail: nextEmail,
            teacherAuthUid: '',
            updatedAt: serverTimestamp(),
          })
        );
      });

    dbSnapshot.enrollments
      .filter((e) => groupIds.has(e.groupId))
      .forEach((e) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'enrollments', e.id), {
            teacherEmail: nextEmail,
            updatedAt: serverTimestamp(),
          })
        );
      });

    dbSnapshot.attendance
      .filter((a) => groupIds.has(a.groupId))
      .forEach((a) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'attendance', a.id), {
            teacherEmail: nextEmail,
            teacherAuthUid: '',
            updatedAt: serverTimestamp(),
          })
        );
      });
  }

  ops.push((batch) => {
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'teacher_updated',
        actingUser,
        targetType: 'teacher',
        targetId: teacherId,
        targetName: fullName,
        description: \`O'qituvchi ma'lumotlari tahrirlandi (\${fullName})\`,
      })
    );
  });

  await commitBatchedOperations(ops, \`teachers/\${teacherId}\`);
}

export async function fsToggleTeacherStatus(
  teacher: Teacher,
  nextStatus: 'active' | 'inactive',
  actingUser: ActingUserInfo
): Promise<void> {
  const fullName = \`\${teacher.lastName} \${teacher.firstName}\`;
  await commitBatchedOperations(
    [
      (batch) => {
        batch.update(doc(firestoreDb, 'teachers', teacher.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      },
      (batch) => {
        batch.set(
          doc(firestoreDb, 'activityLogs', generateId('log')),
          buildLogPayload({
            actionType: 'teacher_status_changed',
            actingUser,
            targetType: 'teacher',
            targetId: teacher.id,
            targetName: fullName,
            description: \`O'qituvchi holati o'zgartirildi: \${nextStatus === 'active' ? 'Faol' : 'Faol emas'}\`,
          })
        );
      },
    ],
    \`teachers/\${teacher.id}\`
  );
}

export async function fsDeleteTeacherWithReassignment(
  teacher: Teacher,
  reassignTeacher: Teacher | null,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  const newTeacherId = reassignTeacher?.id || '';
  const newTeacherEmail = cleanEmail(reassignTeacher?.email);
  const newTeacherAuthUid = reassignTeacher?.authUid || '';

  const assignedGroups = dbSnapshot.groups.filter((g) => g.teacherId === teacher.id);
  const assignedGroupIds = new Set(assignedGroups.map((g) => g.id));
  const fullName = \`\${teacher.lastName} \${teacher.firstName}\`;

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];

  assignedGroups.forEach((g) => {
    ops.push((batch) =>
      batch.update(doc(firestoreDb, 'groups', g.id), {
        teacherId: newTeacherId,
        teacherEmail: newTeacherEmail,
        teacherAuthUid: newTeacherAuthUid,
        updatedAt: serverTimestamp(),
      })
    );
  });

  dbSnapshot.students
    .filter((s) => assignedGroupIds.has(s.groupId))
    .forEach((s) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'students', s.id), {
          teacherId: newTeacherId,
          teacherEmail: newTeacherEmail,
          teacherAuthUid: newTeacherAuthUid,
          updatedAt: serverTimestamp(),
        })
      );
    });

  dbSnapshot.enrollments
    .filter((e) => assignedGroupIds.has(e.groupId))
    .forEach((e) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'enrollments', e.id), {
          teacherEmail: newTeacherEmail,
          updatedAt: serverTimestamp(),
        })
      );
    });

  dbSnapshot.attendance
    .filter((a) => assignedGroupIds.has(a.groupId))
    .forEach((a) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'attendance', a.id), {
          teacherId: newTeacherId,
          teacherEmail: newTeacherEmail,
          teacherAuthUid: newTeacherAuthUid,
          updatedAt: serverTimestamp(),
        })
      );
    });

  ops.push((batch) => batch.delete(doc(firestoreDb, 'teachers', teacher.id)));

  if (assignedGroups.length > 0) {
    const desc = reassignTeacher
      ? \`\${assignedGroups.length} ta guruh \${reassignTeacher.lastName} \${reassignTeacher.firstName}ga qayta biriktirildi\`
      : \`\${assignedGroups.length} ta guruh o'qituvchisiz (biriktirilmagan) holatga o'tkazildi\`;
    ops.push((batch) =>
      batch.set(
        doc(firestoreDb, 'activityLogs', generateId('log')),
        buildLogPayload({
          actionType: 'group_teacher_reassigned',
          actingUser,
          targetType: 'group',
          targetId: assignedGroups.map((g) => g.id).join(','),
          targetName: assignedGroups.map((g) => g.name).join(', '),
          description: desc,
        })
      )
    );
  }

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'teacher_deleted',
        actingUser,
        targetType: 'teacher',
        targetId: teacher.id,
        targetName: fullName,
        description: \`O'qituvchi o'chirildi: \${fullName}. Guruhlar va tarixiy davomat ma'lumotlari saqlab qolindi.\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`teachers/\${teacher.id}\`);
}

export async function fsCreateGroup(
  group: Group,
  teacher: Teacher | undefined,
  actingUser: ActingUserInfo
): Promise<void> {
  const teacherName = teacher ? \`\${teacher.lastName} \${teacher.firstName}\` : "Noma'lum";
  await commitBatchedOperations(
    [
      (batch) => {
        batch.set(doc(firestoreDb, 'groups', group.id), {
          name: group.name,
          teacherId: group.teacherId,
          teacherEmail: cleanEmail(teacher?.email),
          teacherAuthUid: teacher?.authUid || '',
          course: group.course,
          lessonDays: group.lessonDays,
          startTime: group.startTime,
          endTime: group.endTime,
          startDate: group.startDate,
          room: group.room || 'Asosiy xona',
          description: group.description || '',
          status: group.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      },
      (batch) => {
        batch.set(
          doc(firestoreDb, 'activityLogs', generateId('log')),
          buildLogPayload({
            actionType: 'group_created',
            actingUser,
            targetType: 'group',
            targetId: group.id,
            targetName: group.name,
            description: \`Yangi guruh yaratildi: \${group.name} (\${group.course}) — O'qituvchi: \${teacherName}\`,
          })
        );
      },
    ],
    \`groups/\${group.id}\`
  );
}

export async function fsUpdateGroup(
  groupId: string,
  previousGroup: Group,
  updates: {
    name: string;
    teacherId: string;
    course: string;
    lessonDays: Group['lessonDays'];
    startTime: string;
    endTime: string;
    startDate: string;
    room?: string;
    description?: string;
    status: 'active' | 'inactive';
  },
  newTeacher: Teacher | undefined,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  const teacherChanged = previousGroup.teacherId !== updates.teacherId;
  const teacherEmail = cleanEmail(newTeacher?.email);
  const teacherAuthUid = newTeacher?.authUid || '';
  const newTeacherName = newTeacher ? \`\${newTeacher.lastName} \${newTeacher.firstName}\` : 'Biriktirilmagan';

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => {
      batch.update(doc(firestoreDb, 'groups', groupId), {
        name: updates.name.trim(),
        teacherId: updates.teacherId,
        teacherEmail,
        teacherAuthUid,
        course: updates.course.trim(),
        lessonDays: updates.lessonDays,
        startTime: updates.startTime,
        endTime: updates.endTime,
        startDate: updates.startDate,
        room: updates.room?.trim() || 'Asosiy xona',
        description: updates.description?.trim() || '',
        status: updates.status,
        updatedAt: serverTimestamp(),
      });
    },
  ];

  if (teacherChanged) {
    dbSnapshot.students
      .filter((s) => s.groupId === groupId)
      .forEach((s) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'students', s.id), {
            teacherId: updates.teacherId,
            teacherEmail,
            teacherAuthUid,
            updatedAt: serverTimestamp(),
          })
        );
      });

    dbSnapshot.enrollments
      .filter((e) => e.groupId === groupId)
      .forEach((e) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'enrollments', e.id), {
            teacherEmail,
            updatedAt: serverTimestamp(),
          })
        );
      });

    dbSnapshot.attendance
      .filter((a) => a.groupId === groupId)
      .forEach((a) => {
        ops.push((batch) =>
          batch.update(doc(firestoreDb, 'attendance', a.id), {
            teacherId: updates.teacherId,
            teacherEmail,
            teacherAuthUid,
            updatedAt: serverTimestamp(),
          })
        );
      });

    ops.push((batch) =>
      batch.set(
        doc(firestoreDb, 'activityLogs', generateId('log')),
        buildLogPayload({
          actionType: 'group_teacher_reassigned',
          actingUser,
          targetType: 'group',
          targetId: groupId,
          targetName: updates.name.trim(),
          description: \`\${updates.name.trim()} guruhi o'qituvchisi o'zgartirildi → \${newTeacherName}\`,
        })
      )
    );
  }

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'group_updated',
        actingUser,
        targetType: 'group',
        targetId: groupId,
        targetName: updates.name.trim(),
        description: \`Guruh ma'lumotlari yangilandi: \${updates.name.trim()}\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`groups/\${groupId}\`);
}

export async function fsDeleteGroup(
  group: Group,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  const today = getTodayISO();
  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => batch.delete(doc(firestoreDb, 'groups', group.id)),
  ];

  dbSnapshot.students
    .filter((s) => s.groupId === group.id)
    .forEach((s) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'students', s.id), {
          groupId: '',
          teacherId: '',
          teacherEmail: '',
          teacherAuthUid: '',
          status: 'inactive',
          updatedAt: serverTimestamp(),
        })
      );
    });

  dbSnapshot.enrollments
    .filter((e) => e.groupId === group.id && e.status === 'active')
    .forEach((e) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'enrollments', e.id), {
          status: 'removed',
          leftAt: today,
          updatedAt: serverTimestamp(),
        })
      );
    });

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'group_deleted',
        actingUser,
        targetType: 'group',
        targetId: group.id,
        targetName: group.name,
        description: \`Guruh o'chirildi: \${group.name}. Tarixiy davomat yozuvlari arxivda saqlab qolindi.\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`groups/\${group.id}\`);
}

export async function fsCreateStudent(
  student: Student,
  enrollment: GroupEnrollment | null,
  group: Group | undefined,
  teacher: Teacher | undefined,
  actingUser: ActingUserInfo
): Promise<void> {
  const teacherEmail = cleanEmail(teacher?.email);
  const teacherAuthUid = teacher?.authUid || '';
  const fullName = \`\${student.lastName} \${student.firstName}\`;

  try {
    await setDoc(doc(firestoreDb, 'students', student.id), {
      firstName: student.firstName,
      lastName: student.lastName,
      phone: student.phone,
      parentPhone: student.parentPhone || '',
      groupId: student.groupId,
      teacherId: group?.teacherId || '',
      teacherEmail,
      teacherAuthUid,
      registrationDate: student.registrationDate,
      status: student.status,
      notes: student.notes || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, \`students/\${student.id}\`);
  }

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];
  if (enrollment) {
    ops.push((batch) =>
      batch.set(doc(firestoreDb, 'enrollments', enrollment.id), {
        studentId: enrollment.studentId,
        groupId: enrollment.groupId,
        groupNameSnapshot: enrollment.groupNameSnapshot,
        teacherEmail,
        joinedAt: enrollment.joinedAt,
        status: enrollment.status,
        updatedAt: serverTimestamp(),
      })
    );
  }

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'student_created',
        actingUser,
        targetType: 'student',
        targetId: student.id,
        targetName: fullName,
        description: \`Yangi o'quvchi qo'shildi: \${fullName}\${group ? \` (\${group.name} guruhiga)\` : ''}\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`students/\${student.id}\`);
}

export async function fsUpdateStudent(
  studentId: string,
  previousStudent: Student,
  updates: {
    firstName: string;
    lastName: string;
    phone: string;
    parentPhone?: string;
    groupId: string;
    registrationDate: string;
    status: Student['status'];
    notes?: string;
  },
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  if (updates.groupId !== previousStudent.groupId) {
    await fsTransferStudent(previousStudent, updates.groupId, dbSnapshot, actingUser);
  }

  const fullName = \`\${updates.lastName.trim()} \${updates.firstName.trim()}\`;
  const group = dbSnapshot.groups.find((g) => g.id === updates.groupId);
  const teacher = group ? dbSnapshot.teachers.find((t) => t.id === group.teacherId) : undefined;

  await commitBatchedOperations(
    [
      (batch) => {
        batch.update(doc(firestoreDb, 'students', studentId), {
          firstName: updates.firstName.trim(),
          lastName: updates.lastName.trim(),
          phone: formatUzPhone(updates.phone),
          parentPhone: updates.parentPhone?.trim() ? formatUzPhone(updates.parentPhone) : '',
          groupId: updates.groupId,
          teacherId: group?.teacherId || '',
          teacherEmail: cleanEmail(teacher?.email),
          teacherAuthUid: teacher?.authUid || '',
          registrationDate: updates.registrationDate,
          status: updates.status,
          notes: updates.notes?.trim() || '',
          updatedAt: serverTimestamp(),
        });
      },
      (batch) => {
        batch.set(
          doc(firestoreDb, 'activityLogs', generateId('log')),
          buildLogPayload({
            actionType: 'student_updated',
            actingUser,
            targetType: 'student',
            targetId: studentId,
            targetName: fullName,
            description: \`O'quvchi ma'lumotlari tahrirlandi: \${fullName}\`,
          })
        );
      },
    ],
    \`students/\${studentId}\`
  );
}

export async function fsTransferStudent(
  student: Student,
  targetGroupId: string,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo,
  newEnrollmentId?: string
): Promise<void> {
  if (student.groupId === targetGroupId) return;

  const fromGroup = dbSnapshot.groups.find((g) => g.id === student.groupId);
  const toGroup = dbSnapshot.groups.find((g) => g.id === targetGroupId);
  const toTeacher = toGroup ? dbSnapshot.teachers.find((t) => t.id === toGroup.teacherId) : undefined;
  const toEmail = cleanEmail(toTeacher?.email);
  const toAuthUid = toTeacher?.authUid || '';
  const today = getTodayISO();
  const fullName = \`\${student.lastName} \${student.firstName}\`;

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => {
      batch.update(doc(firestoreDb, 'students', student.id), {
        groupId: targetGroupId,
        teacherId: toGroup?.teacherId || '',
        teacherEmail: toEmail,
        teacherAuthUid: toAuthUid,
        status: targetGroupId ? 'active' : student.status,
        updatedAt: serverTimestamp(),
      });
    },
  ];

  dbSnapshot.enrollments
    .filter((e) => e.studentId === student.id && e.status === 'active')
    .forEach((e) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'enrollments', e.id), {
          status: 'transferred',
          leftAt: today,
          updatedAt: serverTimestamp(),
        })
      );
    });

  if (targetGroupId && toGroup) {
    const enrId = newEnrollmentId || generateId('enr');
    ops.push((batch) =>
      batch.set(doc(firestoreDb, 'enrollments', enrId), {
        studentId: student.id,
        groupId: targetGroupId,
        groupNameSnapshot: toGroup.name,
        teacherEmail: toEmail,
        joinedAt: today,
        status: 'active',
        updatedAt: serverTimestamp(),
      })
    );
  }

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'student_transferred',
        actingUser,
        targetType: 'student',
        targetId: student.id,
        targetName: fullName,
        description: \`\${fullName} "\${fromGroup?.name || 'Guruhsiz'}" guruhidan "\${toGroup?.name || 'Guruhsiz'}" guruhiga o'tkazildi\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`students/\${student.id}\`);
}

export async function fsDeleteStudent(
  student: Student,
  dbSnapshot: SmartMizDatabase,
  actingUser: ActingUserInfo
): Promise<void> {
  const fullName = \`\${student.lastName} \${student.firstName}\`;
  const today = getTodayISO();

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [
    (batch) => batch.delete(doc(firestoreDb, 'students', student.id)),
  ];

  dbSnapshot.enrollments
    .filter((e) => e.studentId === student.id && e.status === 'active')
    .forEach((e) => {
      ops.push((batch) =>
        batch.update(doc(firestoreDb, 'enrollments', e.id), {
          status: 'removed',
          leftAt: today,
          updatedAt: serverTimestamp(),
        })
      );
    });

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: 'student_deleted',
        actingUser,
        targetType: 'student',
        targetId: student.id,
        targetName: fullName,
        description: \`O'quvchi o'chirildi: \${fullName}\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`students/\${student.id}\`);
}

export async function fsSaveGroupAttendance(
  group: Group,
  date: string,
  upsertedRecords: AttendanceRecord[],
  existingForDateIds: Set<string>,
  teacher: Teacher | undefined,
  actingUser: ActingUserInfo
): Promise<void> {
  const teacherEmail = cleanEmail(teacher?.email) || cleanEmail(firebaseAuth.currentUser?.email);
  const teacherAuthUid = teacher?.authUid || '';
  const isAdminEdit = actingUser.role === 'admin';
  const hadExisting = existingForDateIds.size > 0;

  const ops: Array<(b: ReturnType<typeof writeBatch>) => void> = [];

  upsertedRecords.forEach((rec) => {
    const docRef = doc(firestoreDb, 'attendance', rec.id);
    const isUpdate = existingForDateIds.has(rec.id);

    if (isUpdate) {
      const updatePayload: Record<string, unknown> = {
        status: rec.status,
        markedByUserId: actingUser.userId,
        markedByName: actingUser.fullName,
        updatedAt: serverTimestamp(),
      };
      if (rec.status === 'sababli') {
        updatePayload.excuseReason = rec.excuseReason || 'Boshqa sabab';
        updatePayload.customReason = rec.customReason?.trim()
          ? rec.customReason.trim()
          : deleteField();
      } else {
        updatePayload.excuseReason = deleteField();
        updatePayload.customReason = deleteField();
      }
      if (isAdminEdit) {
        updatePayload.correctedByAdmin = true;
      }
      ops.push((batch) => batch.update(docRef, updatePayload));
    } else {
      const createPayload: Record<string, unknown> = {
        studentId: rec.studentId,
        studentNameSnapshot: rec.studentNameSnapshot,
        groupId: rec.groupId,
        groupNameSnapshot: rec.groupNameSnapshot,
        teacherId: rec.teacherId,
        teacherEmail,
        teacherAuthUid,
        date: rec.date,
        status: rec.status,
        markedByUserId: actingUser.userId,
        markedByName: actingUser.fullName,
        updatedAt: serverTimestamp(),
      };
      if (rec.status === 'sababli') {
        createPayload.excuseReason = rec.excuseReason || 'Boshqa sabab';
        if (rec.customReason?.trim()) {
          createPayload.customReason = rec.customReason.trim();
        }
      }
      if (rec.correctedByAdmin !== undefined) {
        createPayload.correctedByAdmin = rec.correctedByAdmin;
      }
      ops.push((batch) => batch.set(docRef, createPayload));
    }
  });

  const keldiCount = upsertedRecords.filter((r) => r.status === 'keldi').length;
  const sababliCount = upsertedRecords.filter((r) => r.status === 'sababli').length;
  const sababsizCount = upsertedRecords.filter((r) => r.status === 'sababsiz').length;

  ops.push((batch) =>
    batch.set(
      doc(firestoreDb, 'activityLogs', generateId('log')),
      buildLogPayload({
        actionType: isAdminEdit && hadExisting ? 'attendance_corrected' : 'attendance_saved',
        actingUser,
        targetType: 'attendance',
        targetId: group.id,
        targetName: group.name,
        description:
          isAdminEdit && hadExisting
            ? \`Administrator tomonidan \${group.name} (\${date}) davomati tuzatildi: \${keldiCount} keldi, \${sababliCount} sababli, \${sababsizCount} sababsiz\`
            : \`\${group.name} (\${date}) davomati saqlandi: \${keldiCount} keldi, \${sababliCount} sababli, \${sababsizCount} sababsiz\`,
      })
    )
  );

  await commitBatchedOperations(ops, \`attendance\`);
}

export async function fsUpdateSingleAttendance(
  existing: AttendanceRecord,
  updates: {
    status: AttendanceStatus;
    excuseReason?: ExcuseReason;
    customReason?: string;
  },
  actingUser: ActingUserInfo
): Promise<void> {
  const payload: Record<string, unknown> = {
    status: updates.status,
    markedByUserId: actingUser.userId,
    markedByName: actingUser.fullName,
    updatedAt: serverTimestamp(),
  };

  if (updates.status === 'sababli') {
    payload.excuseReason = updates.excuseReason || 'Boshqa sabab';
    payload.customReason = updates.customReason?.trim()
      ? updates.customReason.trim()
      : deleteField();
  } else {
    payload.excuseReason = deleteField();
    payload.customReason = deleteField();
  }

  if (actingUser.role === 'admin') {
    payload.correctedByAdmin = true;
  }

  await commitBatchedOperations(
    [
      (batch) => batch.update(doc(firestoreDb, 'attendance', existing.id), payload),
      (batch) =>
        batch.set(
          doc(firestoreDb, 'activityLogs', generateId('log')),
          buildLogPayload({
            actionType: actingUser.role === 'admin' ? 'attendance_corrected' : 'attendance_saved',
            actingUser,
            targetType: 'attendance',
            targetId: existing.groupId,
            targetName: existing.studentNameSnapshot,
            description: \`\${existing.studentNameSnapshot} (\${existing.groupNameSnapshot}, \${existing.date}) davomati "\${existing.status}" dan "\${updates.status}" ga o'zgartirildi\`,
          })
        ),
    ],
    \`attendance/\${existing.id}\`
  );
}

export async function fsUpdateCenterSettings(
  settings: CenterSettings,
  actingUser: ActingUserInfo
): Promise<void> {
  await commitBatchedOperations(
    [
      (batch) => {
        batch.set(doc(firestoreDb, 'settings', 'center'), {
          centerName: settings.centerName,
          city: settings.city,
          address: settings.address,
          phone: settings.phone,
          workingHours: settings.workingHours,
          academicTerm: settings.academicTerm,
          updatedAt: serverTimestamp(),
        });
      },
      (batch) => {
        batch.set(
          doc(firestoreDb, 'activityLogs', generateId('log')),
          buildLogPayload({
            actionType: 'settings_updated',
            actingUser,
            targetType: 'settings',
            targetId: 'center_settings',
            targetName: settings.centerName,
            description: \`Markaz sozlamalari yangilandi (\${settings.centerName})\`,
          })
        );
      },
    ],
    'settings/center'
  );
}

export async function fsResetFirestoreDemoData(
  adminUid: string,
  adminEmail: string,
  adminName: string
): Promise<void> {
  // Delete existing docs across mutable collections
  const collectionsToClear = ['attendance', 'enrollments', 'students', 'groups', 'teachers'];
  for (const colName of collectionsToClear) {
    let snap;
    try {
      snap = await getDocs(collection(firestoreDb, colName));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
    if (!snap.empty) {
      await commitBatchedOperations(
        snap.docs.map((d) => (batch) => batch.delete(d.ref)),
        colName
      );
    }
  }

  // Re-create seed sequentially by clearing settings/center marker via overwrite after seeding
  const seed = createSeedDatabase();
  await ensureAdminRegistryDoc(adminUid, adminEmail, adminName);

  try {
    await setDoc(doc(firestoreDb, 'settings', 'center'), {
      centerName: seed.settings.centerName,
      city: seed.settings.city,
      address: seed.settings.address,
      phone: seed.settings.phone,
      workingHours: seed.settings.workingHours,
      academicTerm: seed.settings.academicTerm,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/center');
  }

  await commitBatchedOperations(
    seed.teachers.map((t) => (batch) => {
      batch.set(doc(firestoreDb, 'teachers', t.id), {
        firstName: t.firstName,
        lastName: t.lastName,
        username: t.username,
        phone: t.phone,
        specialization: t.specialization,
        status: t.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'teachers'
  );

  await commitBatchedOperations(
    seed.groups.map((g) => (batch) => {
      batch.set(doc(firestoreDb, 'groups', g.id), {
        name: g.name,
        teacherId: g.teacherId,
        teacherEmail: '',
        teacherAuthUid: '',
        course: g.course,
        lessonDays: g.lessonDays,
        startTime: g.startTime,
        endTime: g.endTime,
        startDate: g.startDate,
        room: g.room || 'Asosiy xona',
        description: g.description || '',
        status: g.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'groups'
  );

  const groupTeacherMap = new Map(seed.groups.map((g) => [g.id, g.teacherId]));
  await commitBatchedOperations(
    seed.students.map((s) => (batch) => {
      batch.set(doc(firestoreDb, 'students', s.id), {
        firstName: s.firstName,
        lastName: s.lastName,
        phone: s.phone,
        parentPhone: s.parentPhone || '',
        groupId: s.groupId,
        teacherId: groupTeacherMap.get(s.groupId) || '',
        teacherEmail: '',
        teacherAuthUid: '',
        registrationDate: s.registrationDate,
        status: s.status,
        notes: s.notes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }),
    'students'
  );

  await commitBatchedOperations(
    seed.enrollments.map((e) => (batch) => {
      batch.set(doc(firestoreDb, 'enrollments', e.id), {
        studentId: e.studentId,
        groupId: e.groupId,
        groupNameSnapshot: e.groupNameSnapshot,
        teacherEmail: '',
        joinedAt: e.joinedAt,
        status: e.status,
        updatedAt: serverTimestamp(),
      });
    }),
    'enrollments'
  );

  await commitBatchedOperations(
    seed.attendance.map((a) => (batch) => {
      const payload: Record<string, unknown> = {
        studentId: a.studentId,
        studentNameSnapshot: a.studentNameSnapshot,
        groupId: a.groupId,
        groupNameSnapshot: a.groupNameSnapshot,
        teacherId: a.teacherId,
        teacherEmail: '',
        teacherAuthUid: '',
        date: a.date,
        status: a.status,
        markedByUserId: adminUid,
        markedByName: a.markedByName,
        updatedAt: serverTimestamp(),
      };
      if (a.status === 'sababli' && a.excuseReason) {
        payload.excuseReason = a.excuseReason;
      }
      batch.set(doc(firestoreDb, 'attendance', a.id), payload);
    }),
    'attendance'
  );
}
`;export{e as default};