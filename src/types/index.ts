// ===== Enums =====
export const GradeLabels: Record<number, string> = {
  1: 'א', 2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה', 6: 'ו', 7: 'ז', 8: 'ח',
};

export const DayLabels: Record<number, string> = {
  1: 'ראשון', 2: 'שני', 3: 'שלישי', 4: 'רביעי', 5: 'חמישי',
};

export const GradeOptions = Object.entries(GradeLabels).map(([value, label]) => ({
  value: Number(value),
  label,
}));

export const DayOptions = Object.entries(DayLabels).map(([value, label]) => ({
  value: Number(value),
  label,
}));

// ===== DTOs (match server responses) =====
export interface CourseDTO {
  id: number;
  nameCourse: string;
  teacher: TeacherDTO | null;
  gradeStart: number;
  gradeEnd: number;
  days: number;
  time: string; // TimeOnly serialized as "HH:mm:ss"
}

export interface StudentDTO {
  id: string;
  name: string;
  grade: number;
  phone: string;
  courses: CourseDTO[];
}

export interface TeacherDTO {
  id: string;
  name: string;
  phone: string;
  courses: CourseDTO[];
}

// ===== Post/Put Models =====
export interface CoursePModel {
  id?: number;
  nameCourse: string;
  teacherId: string;
  gradeStart: number;
  gradeEnd: number;
  days: number;
  time: string;
}

export interface StudentPModel {
  id: string;
  name: string;
  grade: number;
  phone: string;
  password?: string; // חובה בהוספה (8 תווים לפחות). בעדכון: ריק = לא משתנה
}

export interface TeacherPModel {
  id: string;
  name: string;
  phone: string;
  password?: string; // חובה בהוספה (8 תווים לפחות). בעדכון: ריק = לא משתנה
}

// ===== Auth =====
export type UserRole = 'student' | 'teacher' | 'admin';

export interface AuthUser {
  id: string; // ת.ז. של המשתמש מתוך הטוקן ("0" למנהל)
  name: string;
  role: UserRole;
  token: string;
}

// ===== Helpers =====
export function formatTime(time: string): string {
  // "10:00:00" -> "10:00"
  if (!time) return '';
  const parts = time.split(':');
  return `${parts[0]}:${parts[1]}`;
}

export function getHourFromTime(time: string): number {
  if (!time) return 0;
  return parseInt(time.split(':')[0], 10);
}
