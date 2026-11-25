import type {
  Applicant,
  Exam,
  ExamAssignment,
  EvaluationCriteria,
  Interview,
  Role,
  User,
} from '@/types';

/**
 * The UI remains usable with fixture data until the manual SQL layer is ready.
 * Set NEXT_PUBLIC_NEXA_API_MODE=remote after the database queries are installed.
 */
export const isRemoteApiEnabled = process.env.NEXT_PUBLIC_NEXA_API_MODE === 'remote';

type ApiErrorBody = { detail?: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`/api/v1${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({} as ApiErrorBody));
    throw new Error(body.detail || `API request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

type ApiUser = Omit<User, 'createdAt' | 'avatar'> & { createdAt?: string; avatarUrl?: string };
type ApiEvaluation = { id: string; criteriaTitle: string; score: number; maxScore: number; evaluatorName: string; evaluatorRole: 'ADMIN' | 'TEKNIK_SORUMLU'; comment?: string; createdAt?: string };
type ApiApplicant = Omit<Applicant, 'createdAt' | 'evaluations'> & { createdAt?: string; evaluations?: ApiEvaluation[] };
type ApiExam = Omit<Exam, 'createdAt' | 'questions'> & { createdAt?: string };

export const toUser = (user: ApiUser): User => ({ ...user, avatar: user.avatarUrl, createdAt: user.createdAt ?? '' });
export const toApplicant = (applicant: ApiApplicant): Applicant => ({
  ...applicant,
  createdAt: applicant.createdAt ?? '',
  evaluations: (applicant.evaluations ?? []).map(({ evaluatorName, createdAt, ...item }) => ({
    ...item,
    evaluatedBy: evaluatorName,
    comment: item.comment ?? '',
    createdAt: createdAt ?? '',
  })),
});
export const toExam = (exam: ApiExam): Exam => ({ ...exam, createdAt: exam.createdAt ?? '' });

export const api = {
  login: (email: string, password: string) => request<{ accessToken: string; tokenType: string; user: ApiUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => request<ApiUser>('/auth/me'),
  updateProfile: (data: Partial<User>) => request<ApiUser>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (currentPassword: string, newPassword: string) => request<void>('/auth/password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) }),

  listUsers: () => request<ApiUser[]>('/users').then(users => users.map(toUser)),
  updateUser: (id: string, data: Partial<User>) => request<ApiUser>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then(toUser),
  deleteUser: (id: string) => request<void>(`/users/${id}`, { method: 'DELETE' }),

  listApplicants: () => request<ApiApplicant[]>('/applicants').then(items => items.map(toApplicant)),
  createApplicant: (data: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) => request<ApiApplicant>('/applicants', { method: 'POST', body: JSON.stringify(data) }).then(toApplicant),
  updateApplicant: (id: string, data: Partial<Applicant>) => request<ApiApplicant>(`/applicants/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then(toApplicant),
  deleteApplicant: (id: string) => request<void>(`/applicants/${id}`, { method: 'DELETE' }),
  updateApplicantStatus: (id: string, status: Applicant['status']) => request<ApiApplicant>(`/applicants/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }).then(toApplicant),
  updateApplicantNotes: (id: string, preInterviewNotes: string) => request<ApiApplicant>(`/applicants/${id}/notes`, { method: 'PATCH', body: JSON.stringify({ preInterviewNotes }) }).then(toApplicant),
  approveKvkk: (id: string) => request<ApiApplicant>(`/applicants/${id}/kvkk`, { method: 'POST' }).then(toApplicant),

  listExams: () => request<ApiExam[]>('/exams').then(items => items.map(toExam)),
  listAssignments: () => request<ExamAssignment[]>('/exams/assignments'),
  createExam: (data: Omit<Exam, 'id' | 'createdAt'>) => request<ApiExam>('/exams', { method: 'POST', body: JSON.stringify({
    ...data,
    questions: data.questions?.map(({ text, ...question }) => ({ ...question, questionText: text })),
  }) }).then(toExam),
  updateExam: (id: string, data: Partial<Exam>) => request<ApiExam>(`/exams/${id}`, { method: 'PATCH', body: JSON.stringify({
    ...data,
    questions: data.questions?.map(({ text, ...question }) => ({ ...question, questionText: text })),
  }) }).then(toExam),
  deleteExam: (id: string) => request<void>(`/exams/${id}`, { method: 'DELETE' }),
  assignExam: (examId: string, applicantId: string) => request<ExamAssignment>('/exams/assign', { method: 'POST', body: JSON.stringify({ examId, applicantId }) }),
  unassignExam: (examId: string, applicantId: string) => request<void>(`/exams/${examId}/assignments/${applicantId}`, { method: 'DELETE' }),
  getExamForSolving: (assignmentId: string) => request<{ assignmentId: string; exam: ApiExam; questions: Array<{ id: string; questionText: string; options: string[]; points: number; sortOrder: number }> }>(`/my-exams/${assignmentId}/solve`),
  submitExam: (assignmentId: string, answers: Record<string, number>) => request<ExamAssignment>(`/my-exams/${assignmentId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),
  myStatus: () => request<ApiApplicant>('/my-status').then(toApplicant),
  myExams: () => request<ExamAssignment[]>('/my-exams'),
  myMeetings: () => request<Interview[]>('/my-meetings'),

  listCriteria: () => request<EvaluationCriteria[]>('/evaluations/criteria'),
  createCriteria: (data: Omit<EvaluationCriteria, 'id'>) => request<EvaluationCriteria>('/evaluations/criteria', { method: 'POST', body: JSON.stringify(data) }),
  updateCriteria: (id: string, data: Partial<EvaluationCriteria>) => request<EvaluationCriteria>(`/evaluations/criteria/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteCriteria: (id: string) => request<void>(`/evaluations/criteria/${id}`, { method: 'DELETE' }),
  createEvaluation: (data: { applicantId: string; criteriaTitle: string; score: number; maxScore: number; comment: string }) => request('/evaluations', { method: 'POST', body: JSON.stringify(data) }),

  listInterviews: () => request<Interview[]>('/interviews'),
  createInterview: (data: Omit<Interview, 'id'>) => request<Interview>('/interviews', { method: 'POST', body: JSON.stringify(data) }),
};
