var e=`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Global Safety Net (Default Deny)
    match /{document=**} {
      allow read, write: if false;
    }

    // --- Primitive Helpers ---
    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isVerifiedUser() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$');
    }

    function isBootstrappedAdmin() {
      return isVerifiedUser() && request.auth.token.email == 'usmonaliyevjavlonbek7@gmail.com';
    }

    function isAdmin() {
      return isBootstrappedAdmin() || (
        isVerifiedUser() && exists(/databases/$(database)/documents/admins/$(request.auth.uid))
      );
    }

    function isValidDateStr(d) {
      return d is string && d.size() == 10 && d.matches('^\\\\d{4}-\\\\d{2}-\\\\d{2}$');
    }

    function isValidTimeStr(t) {
      return t is string && t.size() == 5 && t.matches('^[0-2][0-9]:[0-5][0-9]$');
    }

    // --- Validation Blueprints ---
    function isValidAdminUser(data) {
      return data.keys().hasAll(['email', 'fullName', 'createdAt'])
        && data.keys().hasOnly(['email', 'fullName', 'createdAt'])
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 150
        && data.fullName is string && data.fullName.size() >= 1 && data.fullName.size() <= 120
        && data.createdAt is timestamp;
    }

    function isValidCenterSettings(data) {
      return data.keys().hasAll(['centerName', 'city', 'address', 'phone', 'workingHours', 'academicTerm', 'updatedAt'])
        && data.keys().hasOnly(['centerName', 'city', 'address', 'phone', 'workingHours', 'academicTerm', 'updatedAt'])
        && data.centerName is string && data.centerName.size() >= 1 && data.centerName.size() <= 120
        && data.city is string && data.city.size() >= 1 && data.city.size() <= 100
        && data.address is string && data.address.size() >= 1 && data.address.size() <= 200
        && data.phone is string && data.phone.size() >= 5 && data.phone.size() <= 30
        && data.workingHours is string && data.workingHours.size() >= 1 && data.workingHours.size() <= 120
        && data.academicTerm is string && data.academicTerm.size() >= 1 && data.academicTerm.size() <= 100
        && data.updatedAt is timestamp && data.updatedAt == request.time;
    }

    function isValidTeacher(data) {
      return data.keys().hasAll(['firstName', 'lastName', 'username', 'phone', 'specialization', 'status', 'createdAt'])
        && data.keys().hasOnly(['firstName', 'lastName', 'username', 'email', 'authUid', 'phone', 'specialization', 'status', 'createdAt', 'updatedAt'])
        && data.firstName is string && data.firstName.size() >= 1 && data.firstName.size() <= 80
        && data.lastName is string && data.lastName.size() >= 1 && data.lastName.size() <= 80
        && data.username is string && data.username.size() >= 2 && data.username.size() <= 60 && data.username.matches('^[a-zA-Z0-9_.-]+$')
        && (!('email' in data) || (data.email is string && data.email.size() <= 150))
        && (!('authUid' in data) || (data.authUid is string && data.authUid.size() <= 128))
        && data.phone is string && data.phone.size() >= 5 && data.phone.size() <= 30
        && data.specialization is string && data.specialization.size() >= 1 && data.specialization.size() <= 120
        && data.status in ['active', 'inactive']
        && data.createdAt is timestamp
        && (!('updatedAt' in data) || data.updatedAt is timestamp);
    }

    function isValidGroup(data) {
      return data.keys().hasAll(['name', 'teacherId', 'course', 'lessonDays', 'startTime', 'endTime', 'startDate', 'status', 'createdAt'])
        && data.keys().hasOnly(['name', 'teacherId', 'teacherEmail', 'teacherAuthUid', 'course', 'lessonDays', 'startTime', 'endTime', 'startDate', 'room', 'description', 'status', 'createdAt', 'updatedAt'])
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 120
        && data.teacherId is string && data.teacherId.size() <= 128
        && (!('teacherEmail' in data) || (data.teacherEmail is string && data.teacherEmail.size() <= 150))
        && (!('teacherAuthUid' in data) || (data.teacherAuthUid is string && data.teacherAuthUid.size() <= 128))
        && data.course is string && data.course.size() >= 1 && data.course.size() <= 120
        && data.lessonDays is list && data.lessonDays.size() >= 1 && data.lessonDays.size() <= 7
        && data.lessonDays.hasOnly(['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'])
        && isValidTimeStr(data.startTime)
        && isValidTimeStr(data.endTime)
        && isValidDateStr(data.startDate)
        && (!('room' in data) || (data.room is string && data.room.size() <= 80))
        && (!('description' in data) || (data.description is string && data.description.size() <= 500))
        && data.status in ['active', 'inactive']
        && data.createdAt is timestamp
        && (!('updatedAt' in data) || data.updatedAt is timestamp);
    }

    function isValidStudent(data) {
      return data.keys().hasAll(['firstName', 'lastName', 'phone', 'groupId', 'registrationDate', 'status', 'createdAt'])
        && data.keys().hasOnly(['firstName', 'lastName', 'phone', 'parentPhone', 'groupId', 'teacherId', 'teacherEmail', 'teacherAuthUid', 'registrationDate', 'status', 'notes', 'createdAt', 'updatedAt'])
        && data.firstName is string && data.firstName.size() >= 1 && data.firstName.size() <= 80
        && data.lastName is string && data.lastName.size() >= 1 && data.lastName.size() <= 80
        && data.phone is string && data.phone.size() >= 5 && data.phone.size() <= 30
        && (!('parentPhone' in data) || (data.parentPhone is string && data.parentPhone.size() <= 30))
        && data.groupId is string && data.groupId.size() <= 128
        && (!('teacherId' in data) || (data.teacherId is string && data.teacherId.size() <= 128))
        && (!('teacherEmail' in data) || (data.teacherEmail is string && data.teacherEmail.size() <= 150))
        && (!('teacherAuthUid' in data) || (data.teacherAuthUid is string && data.teacherAuthUid.size() <= 128))
        && isValidDateStr(data.registrationDate)
        && data.status in ['active', 'inactive', 'paused', 'graduated']
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 500))
        && data.createdAt is timestamp
        && (!('updatedAt' in data) || data.updatedAt is timestamp);
    }

    function isValidEnrollment(data) {
      return data.keys().hasAll(['studentId', 'groupId', 'groupNameSnapshot', 'joinedAt', 'status'])
        && data.keys().hasOnly(['studentId', 'groupId', 'groupNameSnapshot', 'teacherEmail', 'joinedAt', 'leftAt', 'status', 'updatedAt'])
        && isValidId(data.studentId)
        && isValidId(data.groupId)
        && data.groupNameSnapshot is string && data.groupNameSnapshot.size() >= 1 && data.groupNameSnapshot.size() <= 120
        && (!('teacherEmail' in data) || (data.teacherEmail is string && data.teacherEmail.size() <= 150))
        && isValidDateStr(data.joinedAt)
        && (!('leftAt' in data) || (data.leftAt is string && data.leftAt.size() <= 10))
        && data.status in ['active', 'transferred', 'removed']
        && (!('updatedAt' in data) || data.updatedAt is timestamp);
    }

    function isValidAttendance(data) {
      return data.keys().hasAll(['studentId', 'studentNameSnapshot', 'groupId', 'groupNameSnapshot', 'teacherId', 'date', 'status', 'markedByUserId', 'markedByName', 'updatedAt'])
        && data.keys().hasOnly(['studentId', 'studentNameSnapshot', 'groupId', 'groupNameSnapshot', 'teacherId', 'teacherEmail', 'teacherAuthUid', 'date', 'status', 'excuseReason', 'customReason', 'markedByUserId', 'markedByName', 'correctedByAdmin', 'updatedAt'])
        && isValidId(data.studentId)
        && data.studentNameSnapshot is string && data.studentNameSnapshot.size() >= 1 && data.studentNameSnapshot.size() <= 160
        && isValidId(data.groupId)
        && data.groupNameSnapshot is string && data.groupNameSnapshot.size() >= 1 && data.groupNameSnapshot.size() <= 120
        && data.teacherId is string && data.teacherId.size() <= 128
        && (!('teacherEmail' in data) || (data.teacherEmail is string && data.teacherEmail.size() <= 150))
        && (!('teacherAuthUid' in data) || (data.teacherAuthUid is string && data.teacherAuthUid.size() <= 128))
        && isValidDateStr(data.date)
        && data.status in ['keldi', 'sababli', 'sababsiz']
        && (!('excuseReason' in data) || data.excuseReason in ['Kasallik', 'Oilaviy sabab', 'Boshqa sabab'])
        && (!('customReason' in data) || (data.customReason is string && data.customReason.size() <= 200))
        && isValidId(data.markedByUserId)
        && data.markedByName is string && data.markedByName.size() >= 1 && data.markedByName.size() <= 160
        && (!('correctedByAdmin' in data) || data.correctedByAdmin is bool)
        && data.updatedAt is timestamp && data.updatedAt == request.time;
    }

    function isValidActivityLog(data) {
      return data.keys().hasAll(['actionType', 'userId', 'userName', 'userRole', 'targetType', 'targetId', 'targetName', 'description', 'createdAt'])
        && data.keys().hasOnly(['actionType', 'userId', 'userName', 'userRole', 'targetType', 'targetId', 'targetName', 'description', 'createdAt'])
        && data.actionType is string && data.actionType.size() >= 1 && data.actionType.size() <= 60
        && isValidId(data.userId)
        && data.userName is string && data.userName.size() >= 1 && data.userName.size() <= 160
        && data.userRole in ['admin', 'teacher']
        && data.targetType in ['teacher', 'group', 'student', 'attendance', 'schedule', 'settings']
        && data.targetId is string && data.targetId.size() >= 1 && data.targetId.size() <= 500
        && data.targetName is string && data.targetName.size() >= 1 && data.targetName.size() <= 300
        && data.description is string && data.description.size() >= 1 && data.description.size() <= 500
        && data.createdAt is timestamp && data.createdAt == request.time;
    }

    // --- Collection Rules ---

    // Connection probe document
    match /test/{docId} {
      allow get: if docId == 'connection' && isSignedIn();
    }

    // Explicit Admin registry
    match /admins/{uid} {
      allow get: if isVerifiedUser() && (isBootstrappedAdmin() || request.auth.uid == uid);
      allow list: if isBootstrappedAdmin();
      allow create: if isBootstrappedAdmin() && isValidId(uid) && isValidAdminUser(incoming()) && incoming().createdAt == request.time;
      allow update: if isBootstrappedAdmin() && isValidId(uid) && isValidAdminUser(incoming()) && incoming().createdAt == existing().createdAt;
      allow delete: if isBootstrappedAdmin() && isValidId(uid);
    }

    // Center Settings
    match /settings/{settingId} {
      allow get: if isVerifiedUser() && isValidId(settingId);
      allow list: if isBootstrappedAdmin();
      allow create, update: if isAdmin() && isValidId(settingId) && isValidCenterSettings(incoming());
      allow delete: if false;
    }

    // Teachers (PII isolated to Admin or matching teacher)
    match /teachers/{teacherId} {
      allow get: if isVerifiedUser() && isValidId(teacherId) && (
        isAdmin() ||
        existing().authUid == request.auth.uid ||
        existing().email == request.auth.token.email
      );
      allow list: if isVerifiedUser() && (
        isBootstrappedAdmin() ||
        resource.data.authUid == request.auth.uid ||
        resource.data.email == request.auth.token.email
      );
      allow create: if isAdmin() && isValidId(teacherId) && isValidTeacher(incoming()) && incoming().createdAt == request.time;
      allow update: if isVerifiedUser() && isValidId(teacherId) && isValidTeacher(incoming())
        && incoming().createdAt == existing().createdAt
        && (!('updatedAt' in incoming()) || incoming().updatedAt == request.time)
        && (
          isAdmin() ||
          (
            existing().email == request.auth.token.email
            && existing().status == 'active'
            && incoming().diff(existing()).affectedKeys().hasOnly(['authUid', 'updatedAt'])
            && incoming().authUid == request.auth.uid
          )
        );
      allow delete: if isAdmin() && isValidId(teacherId);
    }

    // Groups
    match /groups/{groupId} {
      allow get: if isVerifiedUser() && isValidId(groupId) && (
        isAdmin() ||
        existing().teacherAuthUid == request.auth.uid ||
        existing().teacherEmail == request.auth.token.email
      );
      allow list: if isVerifiedUser() && (
        isBootstrappedAdmin() ||
        resource.data.teacherAuthUid == request.auth.uid ||
        resource.data.teacherEmail == request.auth.token.email
      );
      allow create: if isAdmin() && isValidId(groupId) && isValidGroup(incoming()) && incoming().createdAt == request.time
        && (incoming().teacherId == '' || exists(/databases/$(database)/documents/teachers/$(incoming().teacherId)));
      allow update: if isAdmin() && isValidId(groupId) && isValidGroup(incoming())
        && incoming().createdAt == existing().createdAt
        && (!('updatedAt' in incoming()) || incoming().updatedAt == request.time);
      allow delete: if isAdmin() && isValidId(groupId);
    }

    // Students (PII isolated to Admin or assigned teacher)
    match /students/{studentId} {
      allow get: if isVerifiedUser() && isValidId(studentId) && (
        isAdmin() ||
        existing().teacherAuthUid == request.auth.uid ||
        existing().teacherEmail == request.auth.token.email
      );
      allow list: if isVerifiedUser() && (
        isBootstrappedAdmin() ||
        resource.data.teacherAuthUid == request.auth.uid ||
        resource.data.teacherEmail == request.auth.token.email
      );
      allow create: if isAdmin() && isValidId(studentId) && isValidStudent(incoming()) && incoming().createdAt == request.time
        && (incoming().groupId == '' || exists(/databases/$(database)/documents/groups/$(incoming().groupId)));
      allow update: if isAdmin() && isValidId(studentId) && isValidStudent(incoming())
        && incoming().createdAt == existing().createdAt
        && (!('updatedAt' in incoming()) || incoming().updatedAt == request.time);
      allow delete: if isAdmin() && isValidId(studentId);
    }

    // Group Enrollments
    match /enrollments/{enrollmentId} {
      allow get: if isVerifiedUser() && isValidId(enrollmentId) && (
        isAdmin() || existing().teacherEmail == request.auth.token.email
      );
      allow list: if isVerifiedUser() && (
        isBootstrappedAdmin() || resource.data.teacherEmail == request.auth.token.email
      );
      allow create: if isAdmin() && isValidId(enrollmentId) && isValidEnrollment(incoming())
        && exists(/databases/$(database)/documents/students/$(incoming().studentId))
        && exists(/databases/$(database)/documents/groups/$(incoming().groupId));
      allow update: if isAdmin() && isValidId(enrollmentId) && isValidEnrollment(incoming())
        && incoming().studentId == existing().studentId
        && incoming().groupId == existing().groupId;
      allow delete: if isAdmin() && isValidId(enrollmentId);
    }

    // Attendance Records
    match /attendance/{recordId} {
      allow get: if isVerifiedUser() && isValidId(recordId) && (
        isAdmin() ||
        existing().teacherAuthUid == request.auth.uid ||
        existing().teacherEmail == request.auth.token.email
      );
      allow list: if isVerifiedUser() && (
        isBootstrappedAdmin() ||
        resource.data.teacherAuthUid == request.auth.uid ||
        resource.data.teacherEmail == request.auth.token.email
      );
      allow create: if isVerifiedUser() && isValidId(recordId) && isValidAttendance(incoming())
        && incoming().markedByUserId == request.auth.uid
        && exists(/databases/$(database)/documents/groups/$(incoming().groupId))
        && (
          isAdmin() ||
          (
            get(/databases/$(database)/documents/groups/$(incoming().groupId)).data.teacherEmail == request.auth.token.email ||
            get(/databases/$(database)/documents/groups/$(incoming().groupId)).data.teacherAuthUid == request.auth.uid
          )
        );
      allow update: if isVerifiedUser() && isValidId(recordId) && isValidAttendance(incoming())
        && incoming().studentId == existing().studentId
        && incoming().groupId == existing().groupId
        && incoming().date == existing().date
        && (
          isAdmin() ||
          (
            (existing().teacherEmail == request.auth.token.email || existing().teacherAuthUid == request.auth.uid)
            && incoming().markedByUserId == request.auth.uid
            && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'excuseReason', 'customReason', 'markedByUserId', 'markedByName', 'updatedAt'])
          )
        );
      allow delete: if isAdmin() && isValidId(recordId);
    }

    // Activity Logs (append-only)
    match /activityLogs/{logId} {
      allow get: if isAdmin() && isValidId(logId);
      allow list: if isBootstrappedAdmin();
      allow create: if isVerifiedUser() && isValidId(logId) && isValidActivityLog(incoming())
        && incoming().userId == request.auth.uid
        && (isAdmin() || incoming().userRole == 'teacher');
      allow update, delete: if false;
    }
  }
}
`;export{e as default};