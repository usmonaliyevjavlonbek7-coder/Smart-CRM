var e=`{
  "entities": {
    "AdminUser": {
      "title": "AdminUser",
      "description": "Explicitly authorized administrator record keyed by Firebase Auth UID.",
      "type": "object",
      "properties": {
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 150,
          "description": "Verified administrator email."
        },
        "fullName": {
          "type": "string",
          "minLength": 1,
          "maxLength": 120,
          "description": "Display name of the administrator."
        },
        "createdAt": {
          "type": "string",
          "format": "date-time",
          "description": "Server creation timestamp."
        }
      },
      "required": ["email", "fullName", "createdAt"]
    },
    "CenterSettings": {
      "title": "CenterSettings",
      "description": "Education center configuration and metadata.",
      "type": "object",
      "properties": {
        "centerName": { "type": "string", "minLength": 1, "maxLength": 120 },
        "city": { "type": "string", "minLength": 1, "maxLength": 100 },
        "address": { "type": "string", "minLength": 1, "maxLength": 200 },
        "phone": { "type": "string", "minLength": 5, "maxLength": 30 },
        "workingHours": { "type": "string", "minLength": 1, "maxLength": 120 },
        "academicTerm": { "type": "string", "minLength": 1, "maxLength": 100 },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["centerName", "city", "address", "phone", "workingHours", "academicTerm", "updatedAt"]
    },
    "Teacher": {
      "title": "Teacher",
      "description": "Teacher profile and credentials metadata.",
      "type": "object",
      "properties": {
        "firstName": { "type": "string", "minLength": 1, "maxLength": 80 },
        "lastName": { "type": "string", "minLength": 1, "maxLength": 80 },
        "username": { "type": "string", "minLength": 2, "maxLength": 60, "pattern": "^[a-zA-Z0-9_.-]+$" },
        "email": { "type": "string", "maxLength": 150 },
        "authUid": { "type": "string", "maxLength": 128 },
        "phone": { "type": "string", "minLength": 5, "maxLength": 30 },
        "specialization": { "type": "string", "minLength": 1, "maxLength": 120 },
        "status": { "type": "string", "enum": ["active", "inactive"] },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["firstName", "lastName", "username", "phone", "specialization", "status", "createdAt"]
    },
    "Group": {
      "title": "Group",
      "description": "Academic class group assigned to a teacher.",
      "type": "object",
      "properties": {
        "name": { "type": "string", "minLength": 1, "maxLength": 120 },
        "teacherId": { "type": "string", "maxLength": 128 },
        "teacherEmail": { "type": "string", "maxLength": 150 },
        "teacherAuthUid": { "type": "string", "maxLength": 128 },
        "course": { "type": "string", "minLength": 1, "maxLength": 120 },
        "lessonDays": { "type": "array", "description": "Up to 7 Uzbek weekday names." },
        "startTime": { "type": "string", "pattern": "^[0-2][0-9]:[0-5][0-9]$", "maxLength": 5 },
        "endTime": { "type": "string", "pattern": "^[0-2][0-9]:[0-5][0-9]$", "maxLength": 5 },
        "startDate": { "type": "string", "pattern": "^\\\\d{4}-\\\\d{2}-\\\\d{2}$", "maxLength": 10 },
        "room": { "type": "string", "maxLength": 80 },
        "description": { "type": "string", "maxLength": 500 },
        "status": { "type": "string", "enum": ["active", "inactive"] },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["name", "teacherId", "course", "lessonDays", "startTime", "endTime", "startDate", "status", "createdAt"]
    },
    "Student": {
      "title": "Student",
      "description": "Student enrolled in an education center group.",
      "type": "object",
      "properties": {
        "firstName": { "type": "string", "minLength": 1, "maxLength": 80 },
        "lastName": { "type": "string", "minLength": 1, "maxLength": 80 },
        "phone": { "type": "string", "minLength": 5, "maxLength": 30 },
        "parentPhone": { "type": "string", "maxLength": 30 },
        "groupId": { "type": "string", "maxLength": 128 },
        "teacherId": { "type": "string", "maxLength": 128 },
        "teacherEmail": { "type": "string", "maxLength": 150 },
        "teacherAuthUid": { "type": "string", "maxLength": 128 },
        "registrationDate": { "type": "string", "pattern": "^\\\\d{4}-\\\\d{2}-\\\\d{2}$", "maxLength": 10 },
        "status": { "type": "string", "enum": ["active", "inactive", "paused", "graduated"] },
        "notes": { "type": "string", "maxLength": 500 },
        "createdAt": { "type": "string", "format": "date-time" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["firstName", "lastName", "phone", "groupId", "registrationDate", "status", "createdAt"]
    },
    "GroupEnrollment": {
      "title": "GroupEnrollment",
      "description": "Historical and active group enrollment record for a student.",
      "type": "object",
      "properties": {
        "studentId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "groupId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "groupNameSnapshot": { "type": "string", "minLength": 1, "maxLength": 120 },
        "teacherEmail": { "type": "string", "maxLength": 150 },
        "joinedAt": { "type": "string", "pattern": "^\\\\d{4}-\\\\d{2}-\\\\d{2}$", "maxLength": 10 },
        "leftAt": { "type": "string", "maxLength": 10 },
        "status": { "type": "string", "enum": ["active", "transferred", "removed"] },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": ["studentId", "groupId", "groupNameSnapshot", "joinedAt", "status"]
    },
    "AttendanceRecord": {
      "title": "AttendanceRecord",
      "description": "Single student attendance entry for a group and date.",
      "type": "object",
      "properties": {
        "studentId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "studentNameSnapshot": { "type": "string", "minLength": 1, "maxLength": 160 },
        "groupId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "groupNameSnapshot": { "type": "string", "minLength": 1, "maxLength": 120 },
        "teacherId": { "type": "string", "maxLength": 128 },
        "teacherEmail": { "type": "string", "maxLength": 150 },
        "teacherAuthUid": { "type": "string", "maxLength": 128 },
        "date": { "type": "string", "pattern": "^\\\\d{4}-\\\\d{2}-\\\\d{2}$", "maxLength": 10 },
        "status": { "type": "string", "enum": ["keldi", "sababli", "sababsiz"] },
        "excuseReason": { "type": "string", "enum": ["Kasallik", "Oilaviy sabab", "Boshqa sabab"] },
        "customReason": { "type": "string", "maxLength": 200 },
        "markedByUserId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "markedByName": { "type": "string", "minLength": 1, "maxLength": 160 },
        "correctedByAdmin": { "type": "boolean" },
        "updatedAt": { "type": "string", "format": "date-time" }
      },
      "required": [
        "studentId",
        "studentNameSnapshot",
        "groupId",
        "groupNameSnapshot",
        "teacherId",
        "date",
        "status",
        "markedByUserId",
        "markedByName",
        "updatedAt"
      ]
    },
    "ActivityLog": {
      "title": "ActivityLog",
      "description": "Immutable administrative and attendance audit log entry.",
      "type": "object",
      "properties": {
        "actionType": { "type": "string", "minLength": 1, "maxLength": 60 },
        "userId": { "type": "string", "minLength": 1, "maxLength": 128 },
        "userName": { "type": "string", "minLength": 1, "maxLength": 160 },
        "userRole": { "type": "string", "enum": ["admin", "teacher"] },
        "targetType": { "type": "string", "enum": ["teacher", "group", "student", "attendance", "schedule", "settings"] },
        "targetId": { "type": "string", "minLength": 1, "maxLength": 500 },
        "targetName": { "type": "string", "minLength": 1, "maxLength": 300 },
        "description": { "type": "string", "minLength": 1, "maxLength": 500 },
        "createdAt": { "type": "string", "format": "date-time" }
      },
      "required": ["actionType", "userId", "userName", "userRole", "targetType", "targetId", "targetName", "description", "createdAt"]
    }
  },
  "firestore": {
    "/admins/{uid}": {
      "schema": { "$ref": "#/entities/AdminUser" },
      "description": "Explicitly authorized administrators."
    },
    "/settings/{settingId}": {
      "schema": { "$ref": "#/entities/CenterSettings" },
      "description": "Center-wide settings document."
    },
    "/teachers/{teacherId}": {
      "schema": { "$ref": "#/entities/Teacher" },
      "description": "Registered teacher profiles."
    },
    "/groups/{groupId}": {
      "schema": { "$ref": "#/entities/Group" },
      "description": "Education center groups."
    },
    "/students/{studentId}": {
      "schema": { "$ref": "#/entities/Student" },
      "description": "Enrolled students with contact PII."
    },
    "/enrollments/{enrollmentId}": {
      "schema": { "$ref": "#/entities/GroupEnrollment" },
      "description": "Student group enrollment history."
    },
    "/attendance/{recordId}": {
      "schema": { "$ref": "#/entities/AttendanceRecord" },
      "description": "Student attendance records."
    },
    "/activityLogs/{logId}": {
      "schema": { "$ref": "#/entities/ActivityLog" },
      "description": "Audit log entries."
    }
  }
}
`;export{e as default};