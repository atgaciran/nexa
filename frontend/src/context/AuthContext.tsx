"use client";

import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { Role, User, Applicant, Exam, ExamAssignment, EvaluationCriteria, Interview } from '@/types';
import { api, toUser } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

interface LoginResult {
  success: boolean;
  error?: string;
  role?: Role;
  targetPath?: string;
}

interface AuthContextType {
  currentUser: User;
  currentRole: Role;
  setCurrentRole: (role: Role) => void;
  users: User[];
  applicants: Applicant[];
  loadApplicant: (id: string, signal: AbortSignal) => Promise<void>;
  currentApplicant?: Applicant;
  exams: Exam[];
  examAssignments: ExamAssignment[];
  criteria: EvaluationCriteria[];
  interviews: Interview[];
  isHydrating: boolean;

  // Actions
  login: (identifier: string, password?: string) => Promise<LoginResult>;
  acceptInviteSession: (token: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;
  addApplicant: (applicant: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) => void;
  updateApplicant: (id: string, updates: Partial<Applicant>) => void;
  deleteApplicant: (id: string) => void;
  updateApplicantStatus: (id: string, status: Applicant['status']) => void;
  addPreInterviewNotes: (id: string, notes: string) => void;
  addEvaluation: (applicantId: string, evaluation: { criteriaTitle: string; score: number; maxScore: number; comment: string }) => void;
  addExam: (exam: Omit<Exam, 'id' | 'createdAt'>) => void;
  updateExam: (examId: string, updates: Partial<Exam>) => void;
  deleteExam: (examId: string) => void;
  assignExamToApplicant: (examId: string, applicantId: string, options?: { silent?: boolean }) => Promise<boolean>;
  reassignExamToApplicant: (examId: string, applicantId: string) => Promise<void>;
  unassignExamFromApplicant: (examId: string, applicantId: string, options?: { silent?: boolean }) => Promise<boolean>;
  completeExam: (assignmentId: string, score: number) => void;
  addCriteria: (crit: Omit<EvaluationCriteria, 'id'>) => void;
  updateCriteria: (id: string, updates: Partial<EvaluationCriteria>) => void;
  deleteCriteria: (id: string) => void;
  scheduleInterview: (interview: Omit<Interview, 'id'>) => void;
  updateInterviewStatus: (id: string, status: Interview['status'], notes?: string) => void;
  approveKVKK: (applicantId: string) => void;
}

const GUEST_USER: User = {
  id: '',
  name: '',
  email: '',
  role: 'ADMIN',
  createdAt: '',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toast = useToast();
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [currentRole, setCurrentRoleState] = useState<Role>('ADMIN');
  const [sessionVersion, setSessionVersion] = useState<number>(0);
  const [isHydrating, setIsHydrating] = useState<boolean>(false);
  const [users, setUsers] = useState<User[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const loadApplicant = useCallback(async (id: string, signal: AbortSignal) => {
    const applicant = await api.getApplicant(id, signal);
    if (!signal.aborted) {
      setApplicants(previous => previous.some(item => item.id === id) ? previous : [...previous, applicant]);
    }
  }, []);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examAssignments, setExamAssignments] = useState<ExamAssignment[]>([]);
  const [criteria, setCriteria] = useState<EvaluationCriteria[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);

  const reportApiError = (error: unknown, fallback: string) => {
    const message = error instanceof Error ? error.message : fallback;
    console.error(fallback, error);
    toast.error(message);
  };

  const setAuthCookies = (role: Role, token: string) => {
    if (typeof document !== 'undefined') {
      document.cookie = `user_role=${role}; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `token=${token}; path=/; max-age=86400; SameSite=Lax`;
    }
  };

  const clearAuthCookies = () => {
    if (typeof document !== 'undefined') {
      document.cookie = 'user_role=; path=/; max-age=0';
      document.cookie = 'token=; path=/; max-age=0';
    }
  };

  // İlk yüklemede geçerli JWT çerezi varsa aktif kullanıcı oturumunu geri yükle
  useEffect(() => {
    if (typeof document === 'undefined' || !document.cookie.includes('token=')) return;
    let cancelled = false;
    void api.me()
      .then((me) => {
        if (cancelled) return;
        setUsers((previous) => [me, ...previous.filter((item) => item.id !== me.id)]);
        setCurrentUserId(me.id);
        setCurrentRoleState(me.role);
        document.cookie = `user_role=${me.role}; path=/; max-age=86400; SameSite=Lax`;
        setSessionVersion((v) => v + 1);
      })
      .catch(() => {
        if (cancelled) return;
        clearAuthCookies();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentUser: User =
    users.find(u => u.id === currentUserId) ||
    users.find(u => u.role === currentRole) ||
    users[0] ||
    { ...GUEST_USER, role: currentRole };

  const currentApplicant: Applicant | undefined =
    applicants.find(a => a.email === currentUser.email) || (currentRole === 'ADAY' ? applicants[0] : undefined);

  // Aktif oturum verilerini PostgreSQL + FastAPI backend'den yükle + canlı senkronizasyon (SSE + Focus + Polling)
  useEffect(() => {
    if (sessionVersion === 0 || typeof document === 'undefined' || !document.cookie.includes('token=')) {
      return;
    }

    let cancelled = false;
    let inFlight = false;
    let pendingSilentRefresh = false;
    let debounceTimer: number | null = null;

    const hydrate = async (silent = false) => {
      if (inFlight) {
        if (silent) pendingSilentRefresh = true;
        return;
      }
      inFlight = true;
      if (!silent) setIsHydrating(true);
      try {
        if (currentRole === 'ADAY') {
          const [applicant, assignments, meetings] = await Promise.all([
            api.myStatus(),
            api.myExams(),
            api.myMeetings(),
          ]);
          if (cancelled) return;
          setApplicants([applicant]);
          setExamAssignments(assignments);
          setInterviews(meetings);
          return;
        }
        const [applicantData, examData, assignmentData, criteriaData, interviewData] = await Promise.all([
          api.listApplicants(),
          api.listExams(),
          api.listAssignments(),
          api.listCriteria(),
          api.listInterviews(),
        ]);
        if (cancelled) return;
        setApplicants(applicantData);
        setExams(examData);
        setExamAssignments(assignmentData);
        setCriteria(criteriaData);
        setInterviews(interviewData);
        if (currentRole === 'ADMIN') {
          const userData = await api.listUsers();
          if (!cancelled) setUsers(userData);
        }
      } catch (error) {
        if (!cancelled && !silent) reportApiError(error, 'Sunucu verileri yüklenemedi.');
      } finally {
        inFlight = false;
        if (!cancelled && !silent) setIsHydrating(false);
        if (!cancelled && pendingSilentRefresh) {
          pendingSilentRefresh = false;
          void hydrate(true);
        }
      }
    };

    const scheduleSilentRefresh = () => {
      if (cancelled) return;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        if (!cancelled && document.cookie.includes('token=')) {
          void hydrate(true);
        }
      }, 300);
    };

    void hydrate(false);

    // 1. Gerçek zamanlı SSE bağlantısı (anlık güncelleme)
    let eventSource: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        eventSource = new EventSource('/api/v1/events/stream', { withCredentials: true });
        eventSource.addEventListener('refresh', scheduleSilentRefresh);
      } catch {
        // SSE desteklenmiyorsa polling + focus yedek olarak çalışır
      }
    }

    // 2. Sekmeye geri dönünce anında sessiz yenileme
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        scheduleSilentRefresh();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    // 3. Yedek periyodik arka plan yenileme (12 sn)
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void hydrate(true);
      }
    }, 12_000);

    return () => {
      cancelled = true;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      eventSource?.close();
    };
  }, [currentRole, sessionVersion]);

  const setCurrentRole = (role: Role) => {
    setCurrentRoleState(role);
    const target = users.find(u => u.role === role);
    if (target) setCurrentUserId(target.id);
  };

  // Gerçek JWT Login
  const login = async (identifier: string, password?: string): Promise<LoginResult> => {
    const cleanId = identifier.trim().toLowerCase();
    try {
      const session = await api.login(cleanId, password || '');
      const user = toUser(session.user);
      setUsers((previous) => [user, ...previous.filter((item) => item.id !== user.id)]);
      setCurrentUserId(user.id);
      setCurrentRoleState(user.role);
      setAuthCookies(user.role, session.accessToken);
      setSessionVersion((v) => v + 1);
      const targetPath =
        user.role === 'ADMIN'
          ? '/admin-dashboard'
          : user.role === 'TEKNIK_SORUMLU'
          ? '/supervisor-dashboard'
          : '/my-status';
      return { success: true, role: user.role, targetPath };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Giriş yapılamadı.' };
    }
  };

  // Davet Linki ile Aday Hesabı Oluşturma ve Otomatik Giriş
  const acceptInviteSession = async (token: string, password: string): Promise<LoginResult> => {
    try {
      const session = await api.acceptInvite(token, password);
      const user = toUser(session.user);
      setUsers((previous) => [user, ...previous.filter((item) => item.id !== user.id)]);
      setCurrentUserId(user.id);
      setCurrentRoleState(user.role);
      setAuthCookies(user.role, session.accessToken);
      setSessionVersion((v) => v + 1);
      return { success: true, role: user.role, targetPath: '/my-status' };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Hesap oluşturulamadı.' };
    }
  };

  // Çıkış yapma
  const logout = () => {
    clearAuthCookies();
    setCurrentUserId('');
    setSessionVersion(0);
    setUsers([]);
    setApplicants([]);
    setExams([]);
    setExamAssignments([]);
    setCriteria([]);
    setInterviews([]);
  };

  // Mevcut kullanıcının profil bilgilerini güncelleme
  const updateCurrentUser = (updates: Partial<User>) => {
    void api.updateProfile(updates)
      .then((updated) => {
        setUsers(prev => prev.map(u => (u.id === updated.id ? updated : u)));
        toast.success('Profil bilgileriniz güncellendi.');
      })
      .catch((error) => reportApiError(error, 'Profil güncellenemedi.'));
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await api.changePassword(currentPassword, newPassword);
  };

  // Herhangi bir kullanıcının bilgilerini güncelleme (Admin)
  const updateUser = (id: string, updates: Partial<User>) => {
    void api.updateUser(id, updates)
      .then((updated) => {
        setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
        toast.success('Kullanıcı bilgileri güncellendi.');
      })
      .catch((error) => reportApiError(error, 'Kullanıcı güncellenemedi.'));
  };

  // Kullanıcı silme (Admin)
  const deleteUser = (id: string) => {
    if (id === currentUser.id) return;
    void api.deleteUser(id)
      .then(() => {
        setUsers(prev => prev.filter(u => u.id !== id));
        toast.success('Kullanıcı silindi.');
      })
      .catch((error) => reportApiError(error, 'Kullanıcı silinemedi.'));
  };

  // Yeni Aday Ekleme (Admin)
  const addApplicant = (newApp: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) => {
    void api.createApplicant(newApp)
      .then((created) => {
        setApplicants(prev => [created, ...prev]);
        toast.success(`${created.firstName} ${created.lastName} aday havuzuna eklendi.`);
      })
      .catch((error) => reportApiError(error, 'Aday eklenemedi.'));
  };

  // Aday Bilgilerini Güncelleme
  const updateApplicant = (id: string, updates: Partial<Applicant>) => {
    void api.updateApplicant(id, updates)
      .then((updated) => {
        setApplicants(prev => prev.map(app => (app.id === id ? updated : app)));
        toast.success('Aday bilgileri güncellendi.');
      })
      .catch((error) => reportApiError(error, 'Aday bilgileri güncellenemedi.'));
  };

  // Aday Silme
  const deleteApplicant = (id: string) => {
    void api.deleteApplicant(id)
      .then(() => {
        setApplicants(prev => prev.filter(app => app.id !== id));
        setExamAssignments(prev => prev.filter(ea => ea.applicantId !== id));
        toast.success('Aday kaydı silindi.');
      })
      .catch((error) => reportApiError(error, 'Aday silinemedi.'));
  };

  // Aday Kabul Edildi / Reddedildi Durumunu Güncelleme
  const updateApplicantStatus = (id: string, status: Applicant['status']) => {
    void api.updateApplicantStatus(id, status)
      .then(async (updated) => {
        setApplicants(prev => prev.map(app => (app.id === id ? updated : app)));
        if (status === 'KABUL_EDILDI' && currentRole === 'ADMIN') {
          const freshUsers = await api.listUsers();
          setUsers(freshUsers);
          toast.success('Aday kabul edildi ve kullanıcılar listesine eklendi.');
        } else {
          toast.success(`Aday durumu "${status}" olarak güncellendi.`);
        }
      })
      .catch((error) => reportApiError(error, 'Aday durumu güncellenemedi.'));
  };

  // Ön Görüşme Notları Ekleme (Admin)
  const addPreInterviewNotes = (id: string, notes: string) => {
    void api.updateApplicantNotes(id, notes)
      .then((updated) => {
        setApplicants(prev => prev.map(app => (app.id === id ? updated : app)));
        toast.success('Ön görüşme notları kaydedildi.');
      })
      .catch((error) => reportApiError(error, 'Ön görüşme notları kaydedilemedi.'));
  };

  // Değerlendirme & Yorum Ekleme (Admin ve Teknik Sorumlu)
  const addEvaluation = (applicantId: string, evaluation: { criteriaTitle: string; score: number; maxScore: number; comment: string }) => {
    void api.createEvaluation({ applicantId, ...evaluation })
      .then((createdEval) => {
        setApplicants(prev => prev.map(app => {
          if (app.id !== applicantId) return app;
          const updatedEvals = [createdEval, ...app.evaluations];
          const totalScore = updatedEvals.reduce((acc, curr) => acc + curr.score, 0);
          const avgScore = Math.round(totalScore / updatedEvals.length);
          return { ...app, evaluations: updatedEvals, overallScore: avgScore };
        }));
        toast.success('Değerlendirme ve puan kaydedildi.');
      })
      .catch((error) => reportApiError(error, 'Değerlendirme kaydedilemedi.'));
  };

  // Yeni Sınav Ekleme (Admin)
  const addExam = (exam: Omit<Exam, 'id' | 'createdAt'>) => {
    void api.createExam(exam)
      .then((created) => {
        setExams(prev => [{ ...created, questions: created.questions ?? exam.questions }, ...prev]);
        toast.success(`"${created.title}" sınavı oluşturuldu.`);
      })
      .catch((error) => reportApiError(error, 'Sınav oluşturulamadı.'));
  };

  // Sınav Güncelleme (Admin)
  const updateExam = (examId: string, updates: Partial<Exam>) => {
    void api.updateExam(examId, updates)
      .then((updated) => {
        setExams(prev => prev.map(e => (e.id === examId ? { ...updated, questions: updated.questions ?? updates.questions ?? e.questions } : e)));
        if (updates.title || updates.type) {
          setExamAssignments(prev => prev.map(ea =>
            ea.examId === examId
              ? { ...ea, examTitle: updated.title, examType: updated.type }
              : ea
          ));
        }
        toast.success('Sınav ve soruları güncellendi.');
      })
      .catch((error) => reportApiError(error, 'Sınav güncellenemedi.'));
  };

  // Sınav Silme (Admin)
  const deleteExam = (examId: string) => {
    void api.deleteExam(examId)
      .then(() => {
        setExams(prev => prev.filter(e => e.id !== examId));
        setExamAssignments(prev => prev.filter(ea => ea.examId !== examId));
        toast.success('Sınav silindi.');
      })
      .catch((error) => reportApiError(error, 'Sınav silinemedi.'));
  };

  // Sınav - Aday Atama (Admin)
  const assignExamToApplicant = async (examId: string, applicantId: string, options?: { silent?: boolean }) => {
    if (examAssignments.some(ea => ea.examId === examId && ea.applicantId === applicantId)) return false;
    return api.assignExam(examId, applicantId)
      .then((created) => {
        setExamAssignments(prev => [created, ...prev]);
        setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, assignedExamsCount: (a.assignedExamsCount || 0) + 1 } : a));
        if (!options?.silent) toast.success('Sınav adaya atandı.');
        return true;
      })
      .catch((error) => {
        reportApiError(error, 'Sınav ataması yapılamadı.');
        return false;
      });
  };

  // Sınav Atamasını Kaldırma (Admin)
  const reassignExamToApplicant = async (examId: string, applicantId: string) => {
    const created = await api.reassignExam(examId, applicantId);
    setExamAssignments(prev => [created, ...prev]);
    setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, assignedExamsCount: (a.assignedExamsCount || 0) + 1 } : a));
  };

  const unassignExamFromApplicant = async (examId: string, applicantId: string, options?: { silent?: boolean }) => {
    return api.unassignExam(examId, applicantId)
      .then(() => {
        setExamAssignments(prev => prev.filter(ea =>
          ea.examId !== examId || ea.applicantId !== applicantId || ea.status === 'TAMAMLANDI'
        ));
        setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, assignedExamsCount: Math.max(0, (a.assignedExamsCount || 1) - 1) } : a));
        if (!options?.silent) toast.info('Sınav ataması kaldırıldı.');
        return true;
      })
      .catch((error) => {
        reportApiError(error, 'Sınav ataması kaldırılamadı.');
        return false;
      });
  };

  // Adayın Sınavı Tamamlaması (submitExam sonrası yerel state güncellemesi)
  const completeExam = (assignmentId: string, score: number) => {
    setExamAssignments(prev => prev.map(asg => {
      if (asg.id === assignmentId) {
        return { ...asg, status: 'TAMAMLANDI', score, completedAt: new Date().toISOString().split('T')[0] };
      }
      return asg;
    }));
  };

  // Değerlendirme Başlığı & Puanı Ekleme (Admin ve Teknik Sorumlu)
  const addCriteria = (crit: Omit<EvaluationCriteria, 'id'>) => {
    void api.createCriteria(crit)
      .then((created) => {
        setCriteria(prev => [...prev, created]);
        toast.success('Değerlendirme kriteri eklendi.');
      })
      .catch((error) => reportApiError(error, 'Kriter eklenemedi.'));
  };

  // Değerlendirme Kriteri Güncelleme
  const updateCriteria = (id: string, updates: Partial<EvaluationCriteria>) => {
    void api.updateCriteria(id, updates)
      .then((updated) => {
        setCriteria(prev => prev.map(c => (c.id === id ? updated : c)));
        toast.success('Değerlendirme kriteri güncellendi.');
      })
      .catch((error) => reportApiError(error, 'Kriter güncellenemedi.'));
  };

  // Değerlendirme Kriteri Silme
  const deleteCriteria = (id: string) => {
    void api.deleteCriteria(id)
      .then(() => {
        setCriteria(prev => prev.filter(c => c.id !== id));
        toast.success('Değerlendirme kriteri silindi.');
      })
      .catch((error) => reportApiError(error, 'Kriter silinemedi.'));
  };

  // Online Görüşme / Mülakat Planlama
  const scheduleInterview = (interview: Omit<Interview, 'id'>) => {
    void api.createInterview(interview)
      .then((created) => {
        setInterviews(prev => [created, ...prev]);
        toast.success('Online görüşme başarıyla planlandı.');
      })
      .catch((error) => reportApiError(error, 'Görüşme planlanamadı.'));
  };

  // Mülakat Durumu Güncelleme (PLANLANDI -> TAMAMLANDI / IPTAL)
  const updateInterviewStatus = (id: string, status: Interview['status'], notes?: string) => {
    void api.updateInterviewStatus(id, status, notes)
      .then((updated) => {
        setInterviews(prev => prev.map(i => (i.id === id ? updated : i)));
        toast.success(`Görüşme durumu "${status}" olarak güncellendi.`);
      })
      .catch((error) => reportApiError(error, 'Görüşme durumu güncellenemedi.'));
  };

  // Aday KVKK Onayı
  const approveKVKK = (applicantId: string) => {
    void api.approveKvkk(applicantId)
      .then((updated) => {
        setApplicants(prev => prev.map(a => (a.id === applicantId ? updated : a)));
        toast.success('KVKK aydınlatma metni onayınız kaydedildi.');
      })
      .catch((error) => reportApiError(error, 'KVKK onayı kaydedilemedi.'));
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        setCurrentRole,
        users,
        applicants,
        loadApplicant,
        currentApplicant,
        exams,
        examAssignments,
        criteria,
        interviews,
        isHydrating,
        login,
        acceptInviteSession,
        logout,
        updateCurrentUser,
        changePassword,
        updateUser,
        deleteUser,
        addApplicant,
        updateApplicant,
        deleteApplicant,
        updateApplicantStatus,
        addPreInterviewNotes,
        addEvaluation,
        addExam,
        updateExam,
        deleteExam,
        assignExamToApplicant,
        reassignExamToApplicant,
        unassignExamFromApplicant,
        completeExam,
        addCriteria,
        updateCriteria,
        deleteCriteria,
        scheduleInterview,
        updateInterviewStatus,
        approveKVKK,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
