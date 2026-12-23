import type { CourseDTO, CoursePModel, StudentDTO, StudentPModel, TeacherDTO, TeacherPModel } from '@/types';

// בפיתוח הבקשות עוברות דרך ה-proxy של Vite (vite.config.ts) לשרת המקומי, ולכן הכתובת ריקה.
// בפריסה אפשר להגדיר VITE_API_URL לכתובת השרת.
const API_BASE = import.meta.env.VITE_API_URL ?? '';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });

  // טוקן שפג תוקפו או לא תקין: מתנתקים וחוזרים למסך הכניסה
  if (res.status === 401 && token) {
    localStorage.removeItem('token');
    window.location.assign('/login');
    throw new Error('ההתחברות פגה, יש להיכנס מחדש');
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }

  if (res.status === 204) return null as T;
  return res.json();
}

// Auth
export const authApi = {
  login: (userName: string, password: string) =>
    request<{ token: string }>('/api/Auth/login', {
      method: 'POST',
      body: JSON.stringify({ userName, password }),
    }),
};

// Students
export const studentsApi = {
  getAll: () => request<StudentDTO[]>('/api/Students'),
  getById: (id: string) => request<StudentDTO>(`/api/Students/${id}`),
  create: (data: StudentPModel) =>
    request<StudentDTO>('/api/Students', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: StudentPModel) =>
    request<StudentDTO>(`/api/Students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/api/Students/${id}`, { method: 'DELETE' }),
};

// Teachers
export const teachersApi = {
  getAll: () => request<TeacherDTO[]>('/api/Teachers'),
  getById: (id: string) => request<TeacherDTO>(`/api/Teachers/${id}`),
  create: (data: TeacherPModel) =>
    request<TeacherDTO>('/api/Teachers', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: TeacherPModel) =>
    request<TeacherDTO>(`/api/Teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/api/Teachers/${id}`, { method: 'DELETE' }),
};

// Courses
export const coursesApi = {
  getAll: () => request<CourseDTO[]>('/api/Course'),
  
  getById: (id: number) => request<CourseDTO>(`/api/Course/${id}`),

  // מנהל: כל קורס. מורה: רק קורס שהוא מלמד
  getStudents: (id: number) => request<StudentDTO[]>(`/api/Course/${id}/students`),
  
  create: (data: CoursePModel) => {
    // הכנת הנתונים עם שעה מתוקנת
    const fixedData = {
      ...data,
      time: prepareTimeForServer(data.time)
    };
    return request<CourseDTO>('/api/Course', { 
      method: 'POST', 
      body: JSON.stringify(fixedData) 
    });
  },
  
  update: (id: number, data: CoursePModel) => {
    // הכנת הנתונים עם שעה מתוקנת
    const fixedData = {
      ...data,
      time: prepareTimeForServer(data.time)
    };
    return request<CourseDTO>(`/api/Course/${id}`, { 
      method: 'PUT', 
      body: JSON.stringify(fixedData) 
    });
  },
  
  delete: (id: number) =>
    request<void>(`/api/Course/${id}`, { method: 'DELETE' }),
};

export function prepareTimeForServer(time: string): string {
  if (!time) return "00:00:00";
  
  // אם המשתמש הזין רק "10:30", נהפוך ל-"10:30:00"
  if (time.length === 5) {
    return `${time}:00`;
  }
  
  // אם הזמן כולל יותר מדי חלקים (כמו שראינו בשגיאה הראשונה), נחתוך אותו
  const parts = time.split(':');
  if (parts.length >= 3) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}:${parts[2].substring(0, 2).padStart(2, '0')}`;
  }

  return time;
}
