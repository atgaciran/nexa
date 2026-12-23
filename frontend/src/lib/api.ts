import type {
  Applicant,
  ApplicantComment,
  Exam,
  ExamAssignment,
  ExamQuestion,
  ExamReview,
  EvaluationCriteria,
  EvaluationItem,
  Interview,
  InterviewRecording,
  OcrResult,
  User,
} from '@/types';

/**
 * Nexa HR REST API client (Next.js BFF proxy -> FastAPI + PostgreSQL).
 */

type FastApiValidationError = { loc?: Array<string | number>; msg?: string };
type ApiErrorBody = { detail?: string | FastApiValidationError[] };

export type ApplicantCvFilters = {
  location: string;
  skills: string;
  min_experience: string;
  education: string;
  cv_text: string;
};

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
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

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
type ApiExamQuestion = {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex?: number;
  points?: number;
  sortOrder?: number;
};
type ApiExam = Omit<Exam, 'createdAt' | 'questions' | 'description'> & {
  description?: string | null;
  createdAt?: string | null;
  questions?: ApiExamQuestion[];
};
type ApiOcrResult = {
  id: string;
  applicantId: string;
  rawText: string;
  parsedData: Record<string, unknown>;
  pageCount: number;
  modelVersion: string;
  processingTimeSec?: number | null;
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

export const toExamQuestion = (q: ApiExamQuestion): ExamQuestion => ({
  id: q.id,
  text: q.questionText,
  options: q.options ?? [],
  correctOptionIndex: q.correctOptionIndex ?? 0,
});

export const toExam = (exam: ApiExam): Exam => ({
  ...exam,
  description: exam.description ?? '',
  questions: exam.questions ? exam.questions.map(toExamQuestion) : undefined,
  createdAt: formatDateOnly(exam.createdAt),
});

export const toOcrResult = (item: ApiOcrResult): OcrResult => ({
  id: item.id,
  applicantId: item.applicantId,
  rawText: item.rawText,
  parsedData: item.parsedData ?? {},
  pageCount: item.pageCount,
  modelVersion: item.modelVersion,
  processingTimeSec: item.processingTimeSec ?? undefined,
  createdAt: formatDateOnly(item.createdAt),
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
  previewInvite: (token: string) =>
    request<{
      applicantId: string;
      applicantName: string;
      email: string;
      appliedPosition: string;
      kvkkApproved: boolean;
    }>(`/auth/invite?token=${encodeURIComponent(token)}`),
  acceptInvite: (token: string, password: string) =>
    request<{ accessToken: string; tokenType: string; user: ApiUser }>('/auth/invite/accept', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

  listUsers: () => request<ApiUser[]>('/users').then((users) => users.map(toUser)),
  updateUser: (id: string, data: Partial<User>) =>
    request<ApiUser>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }).then(toUser),
  deleteUser: (id: string) => request<void>(`/users/${id}`, { method: 'DELETE' }),

  listApplicants: () => request<ApiApplicant[]>('/applicants').then((items) => items.map(toApplicant)),
  getApplicant: (id: string, signal?: AbortSignal) =>
    request<ApiApplicant>(`/applicants/${id}`, { signal }).then(toApplicant),
  filterApplicantsByCv: (filters: ApplicantCvFilters, limit: number, offset: number, signal?: AbortSignal) => {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) params.set(key, value.trim());
    }
    return request<ApiApplicant[]>(`/applicants?${params}`, { signal })
      .then((items) => items.map(toApplicant));
  },
  createApplicant: (data: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) =>
    request<ApiApplicant>('/applicants', { method: 'POST', body: JSON.stringify(data) }).then(toApplicant),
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
  createApplicantInvite: (id: string) =>
    request<{
      inviteToken: string;
      invitePath: string;
      email: string;
      applicantName: string;
      expiresInDays: number;
      alreadyRegistered: boolean;
    }>(`/applicants/${id}/invite`, { method: 'POST' }),
  listApplicantComments: (applicantId: string) =>
    request<Array<Omit<ApplicantComment, 'createdAt'> & { createdAt?: string | null }>>(
      `/applicants/${applicantId}/comments`
    ).then((items) =>
      items.map((item) => ({
        ...item,
        createdAt: formatDateOnly(item.createdAt),
      }))
    ),
  addApplicantComment: (applicantId: string, comment: string) =>
    request<Omit<ApplicantComment, 'createdAt'> & { createdAt?: string | null }>(
      `/applicants/${applicantId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ comment }),
      }
    ).then((item) => ({
      ...item,
      createdAt: formatDateOnly(item.createdAt),
    })),

  listExams: () => request<ApiExam[]>('/exams').then((items) => items.map(toExam)),
  getExam: (id: string) => request<ApiExam>(`/exams/${id}`).then(toExam),
  listAssignments: () =>
    request<ApiExamAssignment[]>('/exams/assignments').then((items) => items.map(toAssignment)),
  getAssignmentReview: (assignmentId: string) =>
    request<ExamReview>(`/exams/assignments/${assignmentId}/review`),
  createExam: (data: Omit<Exam, 'id' | 'createdAt'>) =>
    request<ApiExam>('/exams', {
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
  reassignExam: (examId: string, applicantId: string) =>
    request<ApiExamAssignment>('/exams/reassign', {
      method: 'POST',
      body: JSON.stringify({ examId, applicantId }),
    }).then(toAssignment),
  getExamForSolving: (assignmentId: string) =>
    request<{
      assignmentId: string;
      startedAt?: string | null;
      remainingSeconds?: number | null;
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
    request<ApiEvaluation>('/evaluations', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(toEvaluation),

  listInterviews: () => request<ApiInterview[]>('/interviews').then((items) => items.map(toInterview)),
  createInterview: (data: Omit<Interview, 'id'>) =>
    request<ApiInterview>('/interviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }).then(toInterview),
  updateInterviewStatus: (id: string, status: Interview['status'], notes?: string) =>
    request<ApiInterview>(`/interviews/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
    }).then(toInterview),
  getInterviewToken: (interviewId: string) =>
    request<{
      token: string;
      serverUrl: string;
      roomName: string;
      participantName: string;
      isModerator: boolean;
    }>(`/interviews/${interviewId}/token`, { method: 'POST' }),
  listInterviewRecordings: (interviewId: string) =>
    request<
      Array<
        Omit<InterviewRecording, 'recordedById' | 'durationSeconds' | 'createdAt'> & {
          recordedById?: string | null;
          durationSeconds?: number | null;
          createdAt?: string | null;
        }
      >
    >(`/interviews/${interviewId}/recordings`).then((items) =>
      items.map((item) => ({
        ...item,
        recordedById: item.recordedById ?? undefined,
        durationSeconds: item.durationSeconds ?? undefined,
        createdAt: item.createdAt ? formatDateOnly(item.createdAt) : '',
      }))
    ),
  uploadInterviewRecording: (interviewId: string, blob: Blob, fileName: string, durationSeconds: number) => {
    const formData = new FormData();
    formData.append('file', blob, fileName);
    formData.append('duration_seconds', String(Math.max(0, Math.round(durationSeconds))));
    return request<
      Omit<InterviewRecording, 'recordedById' | 'durationSeconds' | 'createdAt'> & {
        recordedById?: string | null;
        durationSeconds?: number | null;
        createdAt?: string | null;
      }
    >(`/interviews/${interviewId}/recordings`, {
      method: 'POST',
      body: formData,
    }).then((item) => ({
      ...item,
      recordedById: item.recordedById ?? undefined,
      durationSeconds: item.durationSeconds ?? undefined,
      createdAt: item.createdAt ? formatDateOnly(item.createdAt) : '',
    }));
  },
  getInterviewRecordingFileUrl: (recordingId: string, download = false) =>
    `/api/v1/interviews/recordings/${recordingId}/file${download ? '?download=true' : ''}`,
  deleteInterviewRecording: (recordingId: string) =>
    request<void>(`/interviews/recordings/${recordingId}`, { method: 'DELETE' }),

  uploadApplicantCv: (applicantId: string, file: File, asyncOcr = true) => {
    const formData = new FormData();
    formData.append('file', file);
    const query = asyncOcr ? '?async_ocr=true' : '';
    return request<{
      applicantId: string;
      filePath: string;
      ocrResult?: ApiOcrResult | null;
      updatedApplicant: ApiApplicant;
    }>(`/ocr/upload-cv/${applicantId}${query}`, {
      method: 'POST',
      body: formData,
    }).then((res) => ({
      applicantId: res.applicantId,
      filePath: res.filePath,
      ocrResult: res.ocrResult ? toOcrResult(res.ocrResult) : undefined,
      updatedApplicant: res.updatedApplicant ? toApplicant(res.updatedApplicant) : undefined,
    }));
  },
  getApplicantOcrResult: (applicantId: string) =>
    request<ApiOcrResult>(`/ocr/results/${applicantId}`).then(toOcrResult),
  reanalyzeApplicantOcr: (applicantId: string) =>
    request<ApiOcrResult>(`/ocr/reanalyze/${applicantId}`, {
      method: 'POST',
    }).then(toOcrResult),
  downloadApplicantCv: async (applicantId: string, fallbackName = 'cv.pdf') => {
    const response = await fetch(`/api/v1/ocr/download-cv/${applicantId}`, {
      credentials: 'include',
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({} as ApiErrorBody));
      throw new Error(formatApiError(body, response.status));
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') || '';
    const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";\n]+)"?/i);
    const filename = match ? decodeURIComponent(match[1]) : fallbackName;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
