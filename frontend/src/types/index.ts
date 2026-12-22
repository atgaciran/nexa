export type Role = 'ADMIN' | 'TEKNIK_SORUMLU' | 'ADAY';

export type ApplicantStatus = 
  | 'YENI_BASVURU' 
  | 'ON_GORUSME' 
  | 'SINAV_ASAMASINDA' 
  | 'MULAKAT_ASAMASINDA' 
  | 'KABUL_EDILDI' 
  | 'REDDEDILDI';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  title?: string;
  phone?: string;
  avatar?: string;
  address?: string;
  department?: string;
  bio?: string;
  createdAt: string;
}

export interface EvaluationItem {
  id: string;
  criteriaTitle: string;
  score: number;
  maxScore: number;
  evaluatedBy: string;
  evaluatorRole: 'ADMIN' | 'TEKNIK_SORUMLU';
  comment: string;
  createdAt: string;
}

export interface ApplicantComment {
  id: string;
  applicantId: string;
  authorId?: string;
  authorName: string;
  authorRole: 'ADMIN' | 'TEKNIK_SORUMLU';
  comment: string;
  createdAt: string;
}

export interface Applicant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  status: ApplicantStatus;
  appliedPosition: string;
  preInterviewNotes?: string;
  evaluations: EvaluationItem[];
  overallScore?: number;
  kvkkApproved: boolean;
  kvkkApprovedAt?: string;
  assignedExamsCount?: number;
  completedExamsCount?: number;
  cvFilePath?: string;
  ocrRawText?: string;
  createdAt: string;
}

export interface OcrParsedData {
  skills?: string[];
  experienceYears?: number | null;
  experience_years?: number | null;
  experience_months?: number | null;
  education?: string[];
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  [key: string]: unknown;
}

export interface OcrResult {
  id: string;
  applicantId: string;
  rawText: string;
  parsedData: OcrParsedData;
  pageCount: number;
  modelVersion: string;
  processingTimeSec?: number;
  createdAt: string;
}

export type ExamType = 'KARAKTER' | 'TEKNIK' | 'INGILIZCE';

export interface ExamQuestion {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
}

export interface Exam {
  id: string;
  title: string;
  type: ExamType;
  description: string;
  durationMinutes: number;
  questionCount: number;
  passingScore: number;
  questions?: ExamQuestion[];
  createdAt: string;
}

export interface ExamAssignment {
  id: string;
  examId: string;
  examTitle: string;
  examType: ExamType;
  questionCount?: number;
  applicantId: string;
  applicantName: string;
  status: 'BEKLIYOR' | 'DEVAM_EDIYOR' | 'TAMAMLANDI';
  score?: number;
  assignedAt: string;
  completedAt?: string;
}

export interface ExamReviewQuestion {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  selectedOptionIndex: number | null;
  isCorrect: boolean;
  points: number;
  sortOrder: number;
}

export interface ExamReview {
  assignmentId: string;
  examId: string;
  examTitle: string;
  examType: ExamType;
  applicantId: string;
  applicantName: string;
  status: 'BEKLIYOR' | 'DEVAM_EDIYOR' | 'TAMAMLANDI';
  score?: number;
  completedAt?: string;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  questions: ExamReviewQuestion[];
}

export interface EvaluationCriteria {
  id: string;
  title: string;
  category: 'TEKNIK' | 'GENEL' | 'ILETISIM';
  maxScore: number;
  description: string;
}

export interface Interview {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  interviewerName: string;
  interviewerRole: 'ADMIN' | 'TEKNIK_SORUMLU';
  scheduledDate: string;
  scheduledTime: string;
  meetingLink: string;
  status: 'PLANLANDI' | 'TAMAMLANDI' | 'IPTAL';
  notes?: string;
}

export interface InterviewRecording {
  id: string;
  interviewId: string;
  recordedById?: string;
  recordedByName: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  durationSeconds?: number;
  createdAt: string;
}

