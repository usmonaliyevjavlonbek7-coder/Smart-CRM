var e=`import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { useToast } from './ToastContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, firebaseAuth, googleProvider } from '../lib/firebase';
import {
  ActingUserInfo,
  fsCreateGroup,
  fsCreateStudent,
  fsCreateTeacher,
  fsDeleteGroup,
  fsDeleteStudent,
  fsDeleteTeacherWithReassignment,
  fsResetFirestoreDemoData,
  fsSaveGroupAttendance,
  fsToggleTeacherStatus,
  fsTransferStudent,
  fsUpdateCenterSettings,
  fsUpdateGroup,
  fsUpdateSingleAttendance,
  fsUpdateStudent,
  fsUpdateTeacher,
  resolveGoogleUserRole,
  subscribeFirestoreDatabase,
} from '../services/firestoreService';
import {
  AttendanceEntryInput,
  CreateGroupInput,
  CreateStudentInput,
  CreateTeacherInput,
  authenticateUser,
  changeTeacherPasswordRecord,
  createGroupRecord,
  createStudentRecord,
  createTeacherRecord,
  deleteGroupRecord,
  deleteStudentRecord,
  deleteTeacherWithReassignmentRecord,
  loadDatabase,
  loadStoredSession,
  persistSession,
  resetDatabaseToDemo,
  saveGroupAttendanceRecords,
  toggleTeacherStatusRecord,
  transferStudentRecord,
  updateAdminPasswordRecord,
  updateCenterSettingsRecord,
  updateGroupRecord,
  updateSingleAttendanceRecord,
  updateStudentRecord,
  updateTeacherRecord,
} from '../services/storageService';
import {
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  CenterSettings,
  ExcuseReason,
  Group,
  GroupEnrollment,
  SmartMizDatabase,
  Student,
  Teacher,
} from '../types';
import { formatUzPhone, generateId, getTodayISO } from '../utils/formatters';

interface DataContextValue {
  db: SmartMizDatabase;
  session: AuthSession | null;
  authLoading: boolean;
  isFirebaseMode: boolean;
  login: (
    username: string,
    password: string,
    rememberMe: boolean
  ) => { ok: true; session: AuthSession } | { ok: false; error: string };
  loginWithGoogle: () => Promise<
    { ok: true; session: AuthSession } | { ok: false; error: string }
  >;
  logout: () => void;
  // Teacher actions
  createTeacher: (input: CreateTeacherInput) => Teacher;
  updateTeacher: (
    teacherId: string,
    updates: {
      firstName: string;
      lastName: string;
      username: string;
      email?: string;
      phone: string;
      specialization: string;
      status: 'active' | 'inactive';
    }
  ) => void;
  toggleTeacherStatus: (teacherId: string) => void;
  changeTeacherPassword: (teacherId: string, newPassword: string) => void;
  deleteTeacherWithReassignment: (teacherId: string, reassignToTeacherId: string | null) => void;
  // Group actions
  createGroup: (input: CreateGroupInput) => Group;
  updateGroup: (groupId: string, updates: CreateGroupInput) => void;
  deleteGroup: (groupId: string) => void;
  // Student actions
  createStudent: (input: CreateStudentInput) => Student;
  updateStudent: (studentId: string, updates: CreateStudentInput) => void;
  transferStudent: (studentId: string, targetGroupId: string) => void;
  deleteStudent: (studentId: string) => void;
  // Attendance actions
  saveGroupAttendance: (groupId: string, date: string, entries: AttendanceEntryInput[]) => void;
  updateSingleAttendance: (
    recordId: string,
    updates: { status: AttendanceStatus; excuseReason?: ExcuseReason; customReason?: string }
  ) => void;
  // Settings & System
  updateCenterSettings: (settings: CenterSettings) => void;
  updateAdminPassword: (newPassword: string) => void;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

function validateLocalStoredSession(): AuthSession | null {
  const stored = loadStoredSession();
  if (!stored || stored.authMode === 'firebase') return null;
  const currentDb = loadDatabase();
  const user = currentDb.users.find((u) => u.id === stored.userId);
  if (!user || user.status !== 'active') {
    persistSession(null);
    return null;
  }
  if (user.role === 'teacher' && user.teacherId) {
    const teacher = currentDb.teachers.find((t) => t.id === user.teacherId);
    if (!teacher || teacher.status !== 'active') {
      persistSession(null);
      return null;
    }
  }
  return { ...stored, authMode: 'local' };
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [db, setDb] = useState<SmartMizDatabase>(() => loadDatabase());
  const [session, setSession] = useState<AuthSession | null>(() => validateLocalStoredSession());
  const [authLoading, setAuthLoading] = useState<boolean>(() => !validateLocalStoredSession());
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);

  const firestoreUnsubRef = useRef<(() => void) | null>(null);
  const manualLoginHandlingRef = useRef<string | null>(null);
  const sessionRef = useRef<AuthSession | null>(session);
  sessionRef.current = session;

  const stopFirestoreSync = useCallback(() => {
    if (firestoreUnsubRef.current) {
      firestoreUnsubRef.current();
      firestoreUnsubRef.current = null;
    }
  }, []);

  const handleAsyncFirestoreError = useCallback(
    (err: unknown) => {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      console.error('Firebase operatsiya xatoligi:', errorObj);
      if (errorObj.message.includes('"operationType"')) {
        setFatalFirestoreError(errorObj);
      } else {
        showToast('error', 'Bulut bazasi xatoligi', errorObj.message);
      }
    },
    [showToast]
  );

  const startFirestoreSync = useCallback(
    (nextSession: AuthSession, isBootstrappedAdmin: boolean) => {
      stopFirestoreSync();
      const unsub = subscribeFirestoreDatabase({
        role: nextSession.role,
        userEmail: nextSession.email || '',
        isBootstrappedAdmin,
        initialBase: loadDatabase(),
        onData: (nextDb) => setDb(nextDb),
        onError: (err) => setFatalFirestoreError(err),
      });
      firestoreUnsubRef.current = unsub;
    },
    [stopFirestoreSync]
  );

  // Listen to Firebase Auth state changes for persistent Google sessions
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (fbUser) {
        if (manualLoginHandlingRef.current === fbUser.uid) {
          manualLoginHandlingRef.current = null;
          setAuthLoading(false);
          return;
        }
        // Skip if already synced for this exact uid
        if (
          sessionRef.current?.authMode === 'firebase' &&
          sessionRef.current.userId === fbUser.uid &&
          firestoreUnsubRef.current
        ) {
          setAuthLoading(false);
          return;
        }

        try {
          const resolved = await resolveGoogleUserRole(fbUser);
          if (!resolved.ok) {
            await signOut(firebaseAuth);
            if (sessionRef.current?.authMode === 'firebase') {
              setSession(null);
            }
            setAuthLoading(false);
            return;
          }

          const newSession: AuthSession =
            resolved.role === 'admin'
              ? {
                  userId: fbUser.uid,
                  username: resolved.email,
                  email: resolved.email,
                  role: 'admin',
                  fullName: resolved.fullName,
                  authMode: 'firebase',
                  rememberMe: true,
                  loggedInAt: new Date().toISOString(),
                }
              : {
                  userId: fbUser.uid,
                  username: resolved.teacher.username,
                  email: resolved.email,
                  role: 'teacher',
                  fullName: \`\${resolved.teacher.lastName} \${resolved.teacher.firstName}\`,
                  teacherId: resolved.teacher.id,
                  authMode: 'firebase',
                  rememberMe: true,
                  loggedInAt: new Date().toISOString(),
                };

          setSession(newSession);
          startFirestoreSync(
            newSession,
            resolved.role === 'admin' && resolved.isBootstrappedAdmin
          );
        } catch (err) {
          handleAsyncFirestoreError(err);
        } finally {
          setAuthLoading(false);
        }
      } else {
        stopFirestoreSync();
        if (sessionRef.current?.authMode === 'firebase') {
          setSession(null);
          setDb(loadDatabase());
        }
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      stopFirestoreSync();
    };
  }, [handleAsyncFirestoreError, startFirestoreSync, stopFirestoreSync]);

  // Keep LocalStorage session fullName/username synced if admin updates teacher details
  useEffect(() => {
    if (!session || session.authMode === 'firebase') return;
    const user = db.users.find((u) => u.id === session.userId);
    if (!user || user.status !== 'active') {
      persistSession(null);
      setSession(null);
      return;
    }
    if (user.fullName !== session.fullName || user.username !== session.username) {
      const updated: AuthSession = {
        ...session,
        fullName: user.fullName,
        username: user.username,
      };
      persistSession(updated);
      setSession(updated);
    }
  }, [db.users, session]);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  const getActingUser = useCallback((): ActingUserInfo => {
    if (!session) {
      throw new Error('Foydalanuvchi tizimga kirmagan.');
    }
    return {
      userId: session.userId,
      fullName: session.fullName,
      role: session.role,
      teacherId: session.teacherId,
    };
  }, [session]);

  const login = useCallback(
    (username: string, password: string, rememberMe: boolean) => {
      stopFirestoreSync();
      const localDb = session?.authMode === 'firebase' ? loadDatabase() : db;
      const res = authenticateUser(localDb, username, password);
      if (!res.ok) return res;
      if (firebaseAuth.currentUser) {
        void signOut(firebaseAuth);
      }
      const newSession: AuthSession = {
        userId: res.user.id,
        username: res.user.username,
        role: res.user.role,
        fullName: res.user.fullName,
        teacherId: res.user.teacherId,
        authMode: 'local',
        rememberMe,
        loggedInAt: new Date().toISOString(),
      };
      persistSession(newSession);
      setDb(localDb);
      setSession(newSession);
      return { ok: true as const, session: newSession };
    },
    [db, session?.authMode, stopFirestoreSync]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(firebaseAuth, googleProvider);
      manualLoginHandlingRef.current = cred.user.uid;
      const resolved = await resolveGoogleUserRole(cred.user);

      if (!resolved.ok) {
        manualLoginHandlingRef.current = null;
        await signOut(firebaseAuth);
        return { ok: false as const, error: resolved.error };
      }

      persistSession(null);
      const newSession: AuthSession =
        resolved.role === 'admin'
          ? {
              userId: cred.user.uid,
              username: resolved.email,
              email: resolved.email,
              role: 'admin',
              fullName: resolved.fullName,
              authMode: 'firebase',
              rememberMe: true,
              loggedInAt: new Date().toISOString(),
            }
          : {
              userId: cred.user.uid,
              username: resolved.teacher.username,
              email: resolved.email,
              role: 'teacher',
              fullName: \`\${resolved.teacher.lastName} \${resolved.teacher.firstName}\`,
              teacherId: resolved.teacher.id,
              authMode: 'firebase',
              rememberMe: true,
              loggedInAt: new Date().toISOString(),
            };

      setSession(newSession);
      startFirestoreSync(
        newSession,
        resolved.role === 'admin' && resolved.isBootstrappedAdmin
      );
      return { ok: true as const, session: newSession };
    } catch (err) {
      manualLoginHandlingRef.current = null;
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false as const, error: 'Google orqali kirish oynasi yopildi.' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false as const,
          error: "Brauzer qalqib chiquvchi oynani blokladi. Iltimos, ruxsat bering.",
        };
      }
      if (code === 'auth/unauthorized-domain') {
        return {
          ok: false as const,
          error: "Ushbu domen Firebase Authentication sozlamalarida ruxsat etilmagan.",
        };
      }
      const message = err instanceof Error ? err.message : 'Google bilan kirishda xatolik yuz berdi.';
      return { ok: false as const, error: message };
    }
  }, [startFirestoreSync]);

  const logout = useCallback(() => {
    stopFirestoreSync();
    persistSession(null);
    if (firebaseAuth.currentUser) {
      void signOut(firebaseAuth);
    }
    setSession(null);
    setDb(loadDatabase());
  }, [stopFirestoreSync]);

  const isFirebaseMode = session?.authMode === 'firebase';

  const createTeacher = useCallback(
    (input: CreateTeacherInput) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const res = createTeacherRecord(db, input, actingUser);
        setDb(res.db);
        return res.teacher;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator o'qituvchi qo'sha oladi.");
      }
      const cleanUsername = input.username.trim().toLowerCase();
      if (!cleanUsername) throw new Error('Login kiritilishi shart.');
      if (db.teachers.some((t) => t.username.toLowerCase() === cleanUsername)) {
        throw new Error(\`"\${cleanUsername}" logini allaqachon band. Boshqa login tanlang.\`);
      }
      const cleanGmail = input.email?.trim().toLowerCase() || '';
      if (cleanGmail && db.teachers.some((t) => (t.email || '').toLowerCase() === cleanGmail)) {
        throw new Error(\`"\${cleanGmail}" elektron pochtasi boshqa o'qituvchiga biriktirilgan.\`);
      }

      const teacherId = generateId('tch');
      const newTeacher: Teacher = {
        id: teacherId,
        userId: teacherId,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        username: cleanUsername,
        email: cleanGmail || undefined,
        phone: formatUzPhone(input.phone),
        specialization: input.specialization.trim(),
        status: input.status,
        createdAt: new Date().toISOString(),
      };

      setDb((prev) => ({ ...prev, teachers: [...prev.teachers, newTeacher] }));
      void fsCreateTeacher(newTeacher, actingUser).catch(handleAsyncFirestoreError);
      return newTeacher;
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateTeacher = useCallback(
    (
      teacherId: string,
      updates: {
        firstName: string;
        lastName: string;
        username: string;
        email?: string;
        phone: string;
        specialization: string;
        status: 'active' | 'inactive';
      }
    ) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = updateTeacherRecord(db, teacherId, updates, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
      const existing = db.teachers.find((t) => t.id === teacherId);
      if (!existing) throw new Error("O'qituvchi topilmadi.");
      const cleanUsername = updates.username.trim().toLowerCase();
      if (db.teachers.some((t) => t.username.toLowerCase() === cleanUsername && t.id !== teacherId)) {
        throw new Error(\`"\${cleanUsername}" logini boshqa foydalanuvchiga tegishli.\`);
      }

      const nextEmail =
        updates.email !== undefined ? updates.email.trim().toLowerCase() || undefined : existing.email;

      setDb((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) =>
          t.id === teacherId
            ? {
                ...t,
                firstName: updates.firstName.trim(),
                lastName: updates.lastName.trim(),
                username: cleanUsername,
                email: nextEmail,
                phone: formatUzPhone(updates.phone),
                specialization: updates.specialization.trim(),
                status: updates.status,
              }
            : t
        ),
      }));
      void fsUpdateTeacher(teacherId, updates, existing, db, actingUser).catch(
        handleAsyncFirestoreError
      );
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const toggleTeacherStatus = useCallback(
    (teacherId: string) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = toggleTeacherStatusRecord(db, teacherId, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
      const existing = db.teachers.find((t) => t.id === teacherId);
      if (!existing) throw new Error("O'qituvchi topilmadi.");
      const nextStatus: 'active' | 'inactive' =
        existing.status === 'active' ? 'inactive' : 'active';

      setDb((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) =>
          t.id === teacherId ? { ...t, status: nextStatus } : t
        ),
      }));
      void fsToggleTeacherStatus(existing, nextStatus, actingUser).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const changeTeacherPassword = useCallback(
    (teacherId: string, newPassword: string) => {
      const actingUser = getActingUser();
      if (isFirebaseMode) {
        throw new Error(
          "Firebase bulut rejimida o'qituvchilar Google hisobi orqali kiradi — parol Google hisobidan boshqariladi."
        );
      }
      const next = changeTeacherPasswordRecord(db, teacherId, newPassword, actingUser);
      setDb(next);
    },
    [db, getActingUser, isFirebaseMode]
  );

  const deleteTeacherWithReassignment = useCallback(
    (teacherId: string, reassignToTeacherId: string | null) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = deleteTeacherWithReassignmentRecord(
          db,
          teacherId,
          reassignToTeacherId,
          actingUser
        );
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
      const existing = db.teachers.find((t) => t.id === teacherId);
      if (!existing) throw new Error("O'qituvchi topilmadi.");
      const assignedGroups = db.groups.filter((g) => g.teacherId === teacherId);
      if (assignedGroups.length > 0 && reassignToTeacherId === teacherId) {
        throw new Error("Guruhlarni o'chirilayotgan o'qituvchining o'ziga biriktirib bo'lmaydi.");
      }
      const reassignTeacher = reassignToTeacherId
        ? db.teachers.find((t) => t.id === reassignToTeacherId) || null
        : null;

      setDb((prev) => ({
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== teacherId),
        groups: prev.groups.map((g) =>
          g.teacherId === teacherId ? { ...g, teacherId: reassignToTeacherId || '' } : g
        ),
      }));
      void fsDeleteTeacherWithReassignment(existing, reassignTeacher, db, actingUser).catch(
        handleAsyncFirestoreError
      );
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const createGroup = useCallback(
    (input: CreateGroupInput) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const res = createGroupRecord(db, input, actingUser);
        setDb(res.db);
        return res.group;
      }

      if (actingUser.role !== 'admin') throw new Error('Faqat administrator guruh yarata oladi.');
      if (!input.name.trim()) throw new Error('Guruh nomi kiritilishi shart.');
      if (!input.teacherId) throw new Error("O'qituvchi tanlanishi shart.");
      if (input.lessonDays.length === 0) throw new Error('Kamida bitta dars kuni tanlang.');

      const teacher = db.teachers.find((t) => t.id === input.teacherId);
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

      setDb((prev) => ({ ...prev, groups: [...prev.groups, newGroup] }));
      void fsCreateGroup(newGroup, teacher, actingUser).catch(handleAsyncFirestoreError);
      return newGroup;
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateGroup = useCallback(
    (groupId: string, updates: CreateGroupInput) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = updateGroupRecord(db, groupId, updates, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') {
        throw new Error('Faqat administrator guruhni tahrirlay oladi.');
      }
      const existing = db.groups.find((g) => g.id === groupId);
      if (!existing) throw new Error('Guruh topilmadi.');
      const newTeacher = db.teachers.find((t) => t.id === updates.teacherId);

      setDb((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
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
      }));
      void fsUpdateGroup(groupId, existing, updates, newTeacher, db, actingUser).catch(
        handleAsyncFirestoreError
      );
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const deleteGroup = useCallback(
    (groupId: string) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = deleteGroupRecord(db, groupId, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator guruhni o'chira oladi.");
      }
      const existing = db.groups.find((g) => g.id === groupId);
      if (!existing) throw new Error('Guruh topilmadi.');
      const today = getTodayISO();

      setDb((prev) => ({
        ...prev,
        groups: prev.groups.filter((g) => g.id !== groupId),
        students: prev.students.map((s) =>
          s.groupId === groupId ? { ...s, groupId: '', status: 'inactive' } : s
        ),
        enrollments: prev.enrollments.map((e) =>
          e.groupId === groupId && e.status === 'active'
            ? { ...e, status: 'removed', leftAt: today }
            : e
        ),
      }));
      void fsDeleteGroup(existing, db, actingUser).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const createStudent = useCallback(
    (input: CreateStudentInput) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const res = createStudentRecord(db, input, actingUser);
        setDb(res.db);
        return res.student;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator o'quvchi qo'sha oladi.");
      }
      const firstName = input.firstName.trim();
      const lastName = input.lastName.trim();
      if (!firstName || !lastName) throw new Error('Ism va familiya kiritilishi shart.');

      const formattedPhone = formatUzPhone(input.phone);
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
      const teacher = group ? db.teachers.find((t) => t.id === group.teacherId) : undefined;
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

      const enrollment: GroupEnrollment | null = input.groupId
        ? {
            id: generateId('enr'),
            studentId,
            groupId: input.groupId,
            groupNameSnapshot: group?.name || 'Guruh',
            joinedAt: regDate,
            status: 'active',
          }
        : null;

      setDb((prev) => ({
        ...prev,
        students: [...prev.students, newStudent],
        enrollments: enrollment ? [...prev.enrollments, enrollment] : prev.enrollments,
      }));
      void fsCreateStudent(newStudent, enrollment, group, teacher, actingUser).catch(
        handleAsyncFirestoreError
      );
      return newStudent;
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateStudent = useCallback(
    (studentId: string, updates: CreateStudentInput) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = updateStudentRecord(db, studentId, updates, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator o'quvchini tahrirlay oladi.");
      }
      const existing = db.students.find((s) => s.id === studentId);
      if (!existing) throw new Error("O'quvchi topilmadi.");

      setDb((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                firstName: updates.firstName.trim(),
                lastName: updates.lastName.trim(),
                phone: formatUzPhone(updates.phone),
                parentPhone: updates.parentPhone?.trim()
                  ? formatUzPhone(updates.parentPhone)
                  : '',
                groupId: updates.groupId,
                registrationDate: updates.registrationDate,
                status: updates.status,
                notes: updates.notes?.trim() || '',
              }
            : s
        ),
      }));
      void fsUpdateStudent(studentId, existing, updates, db, actingUser).catch(
        handleAsyncFirestoreError
      );
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const transferStudent = useCallback(
    (studentId: string, targetGroupId: string) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = transferStudentRecord(db, studentId, targetGroupId, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator o'quvchini ko'chira oladi.");
      }
      const student = db.students.find((s) => s.id === studentId);
      if (!student) throw new Error("O'quvchi topilmadi.");
      if (student.groupId === targetGroupId) return;

      const toGroup = db.groups.find((g) => g.id === targetGroupId);
      const today = getTodayISO();
      const newEnrollmentId = generateId('enr');

      setDb((prev) => {
        const updatedEnrollments = prev.enrollments.map((e) =>
          e.studentId === studentId && e.status === 'active'
            ? { ...e, status: 'transferred' as const, leftAt: today }
            : e
        );
        if (targetGroupId && toGroup) {
          updatedEnrollments.push({
            id: newEnrollmentId,
            studentId,
            groupId: targetGroupId,
            groupNameSnapshot: toGroup.name,
            joinedAt: today,
            status: 'active',
          });
        }
        return {
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId
              ? { ...s, groupId: targetGroupId, status: targetGroupId ? 'active' : s.status }
              : s
          ),
          enrollments: updatedEnrollments,
        };
      });
      void fsTransferStudent(student, targetGroupId, db, actingUser, newEnrollmentId).catch(
        handleAsyncFirestoreError
      );
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const deleteStudent = useCallback(
    (studentId: string) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = deleteStudentRecord(db, studentId, actingUser);
        setDb(next);
        return;
      }

      if (actingUser.role !== 'admin') {
        throw new Error("Faqat administrator o'quvchini o'chira oladi.");
      }
      const existing = db.students.find((s) => s.id === studentId);
      if (!existing) throw new Error("O'quvchi topilmadi.");
      const today = getTodayISO();

      setDb((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        enrollments: prev.enrollments.map((e) =>
          e.studentId === studentId && e.status === 'active'
            ? { ...e, status: 'removed', leftAt: today }
            : e
        ),
      }));
      void fsDeleteStudent(existing, db, actingUser).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const saveGroupAttendance = useCallback(
    (groupId: string, date: string, entries: AttendanceEntryInput[]) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = saveGroupAttendanceRecords(db, groupId, date, entries, actingUser);
        setDb(next);
        return;
      }

      const group = db.groups.find((g) => g.id === groupId);
      if (!group) throw new Error('Guruh topilmadi.');
      if (actingUser.role === 'teacher' && group.teacherId !== actingUser.teacherId) {
        throw new Error("Siz faqat o'zingizga biriktirilgan guruhlar davomatini belgilashingiz mumkin.");
      }

      const teacher = db.teachers.find((t) => t.id === group.teacherId);
      const now = new Date().toISOString();
      const isAdminEdit = actingUser.role === 'admin';
      const existingForDate = db.attendance.filter(
        (a) => a.groupId === groupId && a.date === date
      );
      const existingForDateIds = new Set(existingForDate.map((a) => a.id));
      const hadExisting = existingForDate.length > 0;

      const entryMap = new Map<string, AttendanceEntryInput>();
      entries.forEach((e) => entryMap.set(e.studentId, e));

      const upserted: AttendanceRecord[] = Array.from(entryMap.values()).map((entry) => {
        const student = db.students.find((s) => s.id === entry.studentId);
        const prev = existingForDate.find((a) => a.studentId === entry.studentId);
        return {
          id: prev?.id || generateId('att'),
          studentId: entry.studentId,
          studentNameSnapshot: student
            ? \`\${student.lastName} \${student.firstName}\`
            : prev?.studentNameSnapshot || "O'quvchi",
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

      setDb((prev) => {
        const remaining = prev.attendance.filter(
          (a) => !(a.groupId === groupId && a.date === date && entryMap.has(a.studentId))
        );
        return { ...prev, attendance: [...remaining, ...upserted] };
      });
      void fsSaveGroupAttendance(
        group,
        date,
        upserted,
        existingForDateIds,
        teacher,
        actingUser
      ).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateSingleAttendance = useCallback(
    (
      recordId: string,
      updates: { status: AttendanceStatus; excuseReason?: ExcuseReason; customReason?: string }
    ) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = updateSingleAttendanceRecord(db, recordId, updates, actingUser);
        setDb(next);
        return;
      }

      const existing = db.attendance.find((a) => a.id === recordId);
      if (!existing) throw new Error('Davomat yozuvi topilmadi.');
      const group = db.groups.find((g) => g.id === existing.groupId);
      if (actingUser.role === 'teacher' && group?.teacherId !== actingUser.teacherId) {
        throw new Error("Siz faqat o'z guruhingiz davomatini tahrirlay olasiz.");
      }

      setDb((prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) =>
          a.id === recordId
            ? {
                ...a,
                status: updates.status,
                excuseReason:
                  updates.status === 'sababli'
                    ? updates.excuseReason || 'Boshqa sabab'
                    : undefined,
                customReason:
                  updates.status === 'sababli' ? updates.customReason?.trim() : undefined,
                markedByUserId: actingUser.userId,
                markedByName: actingUser.fullName,
                correctedByAdmin: actingUser.role === 'admin' ? true : a.correctedByAdmin,
                updatedAt: new Date().toISOString(),
              }
            : a
        ),
      }));
      void fsUpdateSingleAttendance(existing, updates, actingUser).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateCenterSettings = useCallback(
    (settings: CenterSettings) => {
      const actingUser = getActingUser();
      if (!isFirebaseMode) {
        const next = updateCenterSettingsRecord(db, settings, actingUser);
        setDb(next);
        return;
      }
      if (actingUser.role !== 'admin') throw new Error('Ruxsat berilmagan.');
      setDb((prev) => ({ ...prev, settings }));
      void fsUpdateCenterSettings(settings, actingUser).catch(handleAsyncFirestoreError);
    },
    [db, getActingUser, handleAsyncFirestoreError, isFirebaseMode]
  );

  const updateAdminPassword = useCallback(
    (newPassword: string) => {
      if (!session) throw new Error('Sessiya topilmadi.');
      if (isFirebaseMode) {
        throw new Error(
          "Firebase Google hisobi paroli Google Security sozlamalari orqali o'zgartiriladi."
        );
      }
      const next = updateAdminPasswordRecord(db, session.userId, newPassword);
      setDb(next);
    },
    [db, isFirebaseMode, session]
  );

  const resetDemoData = useCallback(() => {
    if (!isFirebaseMode) {
      const next = resetDatabaseToDemo();
      setDb(next);
      return;
    }
    if (!session || session.role !== 'admin') {
      throw new Error("Faqat administrator ma'lumotlarni tiklay oladi.");
    }
    void fsResetFirestoreDemoData(
      session.userId,
      session.email || BOOTSTRAPPED_ADMIN_EMAIL,
      session.fullName
    ).catch(handleAsyncFirestoreError);
  }, [handleAsyncFirestoreError, isFirebaseMode, session]);

  const value: DataContextValue = {
    db,
    session,
    authLoading,
    isFirebaseMode,
    login,
    loginWithGoogle,
    logout,
    createTeacher,
    updateTeacher,
    toggleTeacherStatus,
    changeTeacherPassword,
    deleteTeacherWithReassignment,
    createGroup,
    updateGroup,
    deleteGroup,
    createStudent,
    updateStudent,
    transferStudent,
    deleteStudent,
    saveGroupAttendance,
    updateSingleAttendance,
    updateCenterSettings,
    updateAdminPassword,
    resetDemoData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
`;export{e as default};