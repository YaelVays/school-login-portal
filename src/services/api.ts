import type { CourseDTO, CoursePModel, StudentDTO, StudentPModel, TeacherDTO, TeacherPModel } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5271';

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
  create: (data: CoursePModel) =>
    request<CourseDTO>('/api/Course', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: CoursePModel) =>
    request<CourseDTO>(`/api/Course/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) =>
    request<void>(`/api/Course/${id}`, { method: 'DELETE' }),
};
