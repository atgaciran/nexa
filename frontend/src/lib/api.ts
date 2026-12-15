import type {
  Applicant,
  Exam,
  ExamAssignment,
  EvaluationCriteria,
  EvaluationItem,
  Interview,
  User,
} from '@/types';

/**
 * The UI remains usable with fixture data when NEXT_PUBLIC_NEXA_API_MODE=mock.
 * Set NEXT_PUBLIC_NEXA_API_MODE=remote to connect to the live FastAPI + PostgreSQL backend.
 */
export const isRemoteApiEnabled = process.env.NEXT_PUBLIC_NEXA_API_MODE === 'remote';

type FastApiValidationError = { loc?: Array<string | number>; msg?: string };
type ApiErrorBody = { detail?: string | FastApiValidationError[] };

function formatApiError(body: ApiErrorBody, status: number): string {
  if (typeof body.detail === 'string' && body.detail.trim()) {
    return body.detail;
  }
  if (Array.isArray(body.detail) && body.detail.length > 0) {
    return body.detail
      .map((item) => {
        const field = item.loc ? item.loc[item.loc.length - 1] : '';
        return field ? `${field}: ${item.msg ?? 'Geçersiz değer'}` : item.msg ?? 'Geçersiz değer';
      })
      .join(', ');
  }
  return `API isteği başarısız oldu (${status})`;
}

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
    throw new Error(formatApiError(body, response.status));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

type ApiUser = Omit<User, 'createdAt' | 'avatar'> & { createdAt?: string; avatarUrl?: string | null };
type ApiEvaluation = {
  id: string;
  criteriaTitle: string;
  score: number;
  maxScore: number;
  evaluatorName: string;
  evaluatorRole: 'ADMIN' | 'TEKNIK_SORUMLU';
  comment?: string | null;
  createdAt?: string | null;
};
type ApiApplicant = Omit<Applicant, 'createdAt' | 'evaluations' | 'address' | 'preInterviewNotes' | 'kvkkApprovedAt'> & {
  address?: string | null;
  preInterviewNotes?: string | null;
  kvkkApprovedAt?: string | null;
  createdAt?: string | null;
  evaluations?: ApiEvaluation[];
};
type ApiExam = Omit<Exam, 'createdAt' | 'questions' | 'description'> & {
  description?: string | null;
  createdAt?: string | null;
};
type ApiExamAssignment = Omit<ExamAssignment, 'assignedAt' | 'completedAt' | 'score'> & {
  score?: number | null;
  assignedAt?: string | null;
  completedAt?: string | null;
};
type ApiCriteria = Omit<EvaluationCriteria, 'description'> & {
  description?: string | null;
};
type ApiInterview = Omit<Interview, 'applicantEmail' | 'notes'> & {
  applicantEmail?: string | null;
  notes?: string | null;
};

const formatDateOnly = (value?: string | null): string => {
  if (!value) return '';
  return value.includes('T') ? value.split('T')[0] : value;
};

export const toUser = (user: ApiUser): User => ({
  ...user,
  avatar: user.avatarUrl ?? undefined,
  createdAt: formatDateOnly(user.createdAt),
});

export const toEvaluation = (item: ApiEvaluation): EvaluationItem => ({
  id: item.id,
  criteriaTitle: item.criteriaTitle,
  score: item.score,
  maxScore: item.maxScore,
  evaluatedBy: item.evaluatorName,
  evaluatorRole: item.evaluatorRole,
  comment: item.comment ?? '',
  createdAt: formatDateOnly(item.createdAt),
});

export const toApplicant = (applicant: ApiApplicant): Applicant => ({
  ...applicant,
  address: applicant.address ?? '',
  preInterviewNotes: applicant.preInterviewNotes ?? undefined,
  kvkkApprovedAt: applicant.kvkkApprovedAt
    ? applicant.kvkkApprovedAt.replace('T', ' ').slice(0, 16)
    : undefined,
  createdAt: formatDateOnly(applicant.createdAt),
  evaluations: (applicant.evaluations ?? []).map(toEvaluation),
});

export const toExam = (exam: ApiExam): Exam => ({
  ...exam,
  description: exam.description ?? '',
  createdAt: formatDateOnly(exam.createdAt),
});

export const toAssignment = (item: ApiExamAssignment): ExamAssignment => ({
  ...item,
  score: item.score ?? undefined,
  assignedAt: formatDateOnly(item.assignedAt),
  completedAt: item.completedAt ? formatDateOnly(item.completedAt) : undefined,
});

export const toCriteria = (item: ApiCriteria): EvaluationCriteria => ({
  ...item,
  description: item.description ?? '',
});

export const toInterview = (item: ApiInterview): Interview => ({
  ...item,
  applicantEmail: item.applicantEmail ?? '',
  scheduledTime: item.scheduledTime.slice(0, 5),
  notes: item.notes ?? undefined,
});

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; tokenType: string; user: ApiUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<ApiUser>('/auth/me').then(toUser),
  updateProfile: (data: Partial<User>) =>
    request<ApiUser>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }).then(toUser),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  listUsers: () => request<ApiUser[]>('/users/').then((users) => users.map(toUser)),
  updateUser: (id: string, data: Partial<User>) =>
    request<ApiUser>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then(toUser),
  deleteUser: (id: string) => request<void>(`/users/${id}`, { method: 'DELETE' }),

  listApplicants: () => request<ApiApplicant[]>('/applicants/').then((items) => items.map(toApplicant)),
  createApplicant: (data: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) =>
    request<ApiApplicant>('/applicants/', { method: 'POST', body: JSON.stringify(data) }).then(toApplicant),
  updateApplicant: (id: string, data: Partial<Applicant>) =>
    request<ApiApplicant>(`/applicants/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then(toApplicant),
  deleteApplicant: (id: string) => request<void>(`/applicants/${id}`, { method: 'DELETE' }),
  updateApplicantStatus: (id: string, status: Applicant['status']) =>
    request<ApiApplicant>(`/applicants/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }).then(toApplicant),
  updateApplicantNotes: (id: string, preInterviewNotes: string) =>
    request<ApiApplicant>(`/applicants/${id}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ preInterviewNotes }),
    }).then(toApplicant),
  approveKvkk: (id: string) =>
    request<ApiApplicant>(`/applicants/${id}/kvkk`, { method: 'POST' }).then(toApplicant),

  listExams: () => request<ApiExam[]>('/exams/').then((items) => items.map(toExam)),
  listAssignments: () =>
    request<ApiExamAssignment[]>('/exams/assignments').then((items) => items.map(toAssignment)),
  createExam: (data: Omit<Exam, 'id' | 'createdAt'>) =>
    request<ApiExam>('/exams/', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        questions: data.questions?.map(({ text, ...question }, index) => ({
          ...question,
          questionText: text,
          sortOrder: index,
        })),
      }),
    }).then(toExam),
  updateExam: (id: string, data: Partial<Exam>) =>
    request<ApiExam>(`/exams/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...data,
        questions: data.questions?.map(({ text, ...question }, index) => ({
          ...question,
          questionText: text,
          sortOrder: index,
        })),
      }),
    }).then(toExam),
  deleteExam: (id: string) => request<void>(`/exams/${id}`, { method: 'DELETE' }),
  assignExam: (examId: string, applicantId: string) =>
    request<ApiExamAssignment>('/exams/assign', {
      method: 'POST',
      body: JSON.stringify({ examId, applicantId }),
    }).then(toAssignment),
  unassignExam: (examId: string, applicantId: string) =>
    request<void>(`/exams/${examId}/assignments/${applicantId}`, { method: 'DELETE' }),
  getExamForSolving: (assignmentId: string) =>
    request<{
      assignmentId: string;
      exam: ApiExam;
      questions: Array<{ id: string; questionText: string; options: string[]; points: number; sortOrder: number }>;
    }>(`/my-exams/${assignmentId}/solve`),
  submitExam: (assignmentId: string, answers: Record<string, number>) =>
    request<ApiExamAssignment>(`/my-exams/${assignmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }).then(toAssignment),
  myStatus: () => request<ApiApplicant>('/my-status').then(toApplicant),
  myExams: () => request<ApiExamAssignment[]>('/my-exams').then((items) => items.map(toAssignment)),
  myMeetings: () => request<ApiInterview[]>('/my-meetings').then((items) => items.map(toInterview)),

  listCriteria: () => request<ApiCriteria[]>('/evaluations/criteria').then((items) => items.map(toCriteria)),
  createCriteria: (data: Omit<EvaluationCriteria, 'id'>) =>
    request<ApiCriteria>('/evaluations/criteria', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(toCriteria),
  updateCriteria: (id: string, data: Partial<EvaluationCriteria>) =>
    request<ApiCriteria>(`/evaluations/criteria/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }).then(toCriteria),
  deleteCriteria: (id: string) => request<void>(`/evaluations/criteria/${id}`, { method: 'DELETE' }),
  createEvaluation: (data: {
    applicantId: string;
    criteriaTitle: string;
    score: number;
    maxScore: number;
    comment: string;
  }) =>
    request<ApiEvaluation>('/evaluations/', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(toEvaluation),

  listInterviews: () => request<ApiInterview[]>('/interviews/').then((items) => items.map(toInterview)),
  createInterview: (data: Omit<Interview, 'id'>) =>
    request<ApiInterview>('/interviews/', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(toInterview),
};
