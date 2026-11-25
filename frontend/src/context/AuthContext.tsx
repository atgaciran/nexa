"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Role, User, Applicant, Exam, ExamAssignment, EvaluationCriteria, Interview, MockAccount } from '@/types';
import { initialUsers, initialApplicants, initialExams, initialExamAssignments, initialCriteria, initialInterviews } from '@/data/mockData';
import { api, isRemoteApiEnabled, toUser } from '@/lib/api';

export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    id: 'u-1',
    name: 'Tolga Seymen',
    email: 'tolga@nexa.com',
    role: 'ADMIN',
    title: 'Sistem Yöneticisi / İK Direktörü',
    icon: '👑',
    badge: 'Admin',
    dashboardUrl: '/admin-dashboard',
  },
  {
    id: 'u-2',
    name: 'Yakup Karataş',
    email: 'yakup@nexa.com',
    role: 'TEKNIK_SORUMLU',
    title: 'Kıdemli Yazılım & AI Mimarı',
    icon: '💻',
    badge: 'Teknik Sorumlu',
    dashboardUrl: '/supervisor-dashboard',
  },
  {
    id: 'u-4',
    name: 'Zeynep Kaya',
    email: 'zeynep.kaya@example.com',
    role: 'ADAY',
    title: 'Kabul Edilen Aday (Frontend Geliştirici)',
    icon: '👤',
    badge: 'Aday',
    dashboardUrl: '/my-status',
  },
];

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
  currentApplicant?: Applicant;
  exams: Exam[];
  examAssignments: ExamAssignment[];
  criteria: EvaluationCriteria[];
  interviews: Interview[];
  mockAccounts: MockAccount[];
  
  // Actions
  login: (identifier: string, password?: string) => Promise<LoginResult>;
  logout: () => void;
  switchAccount: (userIdOrRole: string) => void;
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
  assignExamToApplicant: (examId: string, applicantId: string) => void;
  unassignExamFromApplicant: (examId: string, applicantId: string) => void;
  completeExam: (assignmentId: string, score: number) => void;
  addCriteria: (crit: Omit<EvaluationCriteria, 'id'>) => void;
  updateCriteria: (id: string, updates: Partial<EvaluationCriteria>) => void;
  deleteCriteria: (id: string) => void;
  scheduleInterview: (interview: Omit<Interview, 'id'>) => void;
  approveKVKK: (applicantId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUserId, setCurrentUserId] = useState<string>('u-1');
  const [currentRole, setCurrentRoleState] = useState<Role>('ADMIN');
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [applicants, setApplicants] = useState<Applicant[]>(initialApplicants);
  const [exams, setExams] = useState<Exam[]>(initialExams);
  const [examAssignments, setExamAssignments] = useState<ExamAssignment[]>(initialExamAssignments);
  const [criteria, setCriteria] = useState<EvaluationCriteria[]>(initialCriteria);
  const [interviews, setInterviews] = useState<Interview[]>(initialInterviews);

  const setAuthCookies = (role: Role, token?: string) => {
    if (typeof document !== 'undefined') {
      document.cookie = `user_role=${role}; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `token=${token || `mock-token-${role.toLowerCase()}`}; path=/; max-age=86400; SameSite=Lax`;
    }
  };

  // İlk yüklemede çerezleri ve rolü senkronize et
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const cookies = document.cookie;
      const roleMatch = cookies.match(/user_role=([^;]+)/);
      if (roleMatch && (roleMatch[1] === 'ADMIN' || roleMatch[1] === 'TEKNIK_SORUMLU' || roleMatch[1] === 'ADAY')) {
        const matchedRole = roleMatch[1] as Role;
        setCurrentRoleState(matchedRole);
        const found = users.find(u => u.role === matchedRole);
        if (found) setCurrentUserId(found.id);
      } else if (!isRemoteApiEnabled) {
        setAuthCookies(currentRole);
      }
    }
  }, []);

  // Aktif kullanıcıyı ID veya Role göre hesapla
  const currentUser: User =
    users.find(u => u.id === currentUserId) ||
    users.find(u => u.role === currentRole) ||
    users[0];

  const currentApplicant: Applicant | undefined =
    applicants.find(a => a.email === currentUser.email) || applicants[0];

  // Once SQL-backed endpoints are enabled, replace fixture collections with API data.
  useEffect(() => {
    if (!isRemoteApiEnabled || typeof document === 'undefined' || !document.cookie.includes('token=')) return;

    const hydrate = async () => {
      try {
        if (currentRole === 'ADAY') {
          const [applicant, assignments, meetings] = await Promise.all([api.myStatus(), api.myExams(), api.myMeetings()]);
          setApplicants([applicant]);
          setExamAssignments(assignments);
          setInterviews(meetings);
          return;
        }
        const [applicantData, examData, assignmentData, criteriaData, interviewData] = await Promise.all([
          api.listApplicants(), api.listExams(), api.listAssignments(), api.listCriteria(), api.listInterviews(),
        ]);
        setApplicants(applicantData);
        setExams(examData);
        setExamAssignments(assignmentData);
        setCriteria(criteriaData);
        setInterviews(interviewData);
        if (currentRole === 'ADMIN') setUsers(await api.listUsers());
      } catch (error) {
        console.error('Nexa API data could not be loaded; retaining development fixtures.', error);
      }
    };
    void hydrate();
  }, [currentRole]);

  // Rolü doğrudan değiştir
  const setCurrentRole = (role: Role) => {
    setCurrentRoleState(role);
    const target = users.find(u => u.role === role);
    if (target) {
      setCurrentUserId(target.id);
    }
    setAuthCookies(role);
  };

  // Login Formdan Rol Bazlı Giriş Yapma
  const login = async (identifier: string, password?: string): Promise<LoginResult> => {
    const cleanId = identifier.trim().toLowerCase();

    if (isRemoteApiEnabled) {
      try {
        const session = await api.login(cleanId, password || '');
        const user = toUser(session.user);
        setUsers((previous) => [user, ...previous.filter((item) => item.id !== user.id)]);
        setCurrentUserId(user.id);
        setCurrentRoleState(user.role);
        setAuthCookies(user.role, session.accessToken);
        const targetPath = user.role === 'ADMIN' ? '/admin-dashboard' : user.role === 'TEKNIK_SORUMLU' ? '/supervisor-dashboard' : '/my-status';
        return { success: true, role: user.role, targetPath };
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Giriş yapılamadı.' };
      }
    }

    // 1. E-posta ile tam eşleşme
    let found = users.find(u => u.email.toLowerCase() === cleanId);

    // 2. İsim ile eşleşme
    if (!found) {
      found = users.find(u => u.name.toLowerCase().includes(cleanId));
    }

    // 3. Rol anahtar kelimeleriyle akıllı eşleşme (admin, teknik, aday vb.)
    if (!found) {
      if (cleanId === 'admin' || cleanId.includes('admin') || cleanId.includes('yonetici')) {
        found = users.find(u => u.role === 'ADMIN');
      } else if (cleanId === 'teknik' || cleanId.includes('teknik') || cleanId.includes('supervisor')) {
        found = users.find(u => u.role === 'TEKNIK_SORUMLU');
      } else if (cleanId === 'aday' || cleanId.includes('aday') || cleanId.includes('candidate')) {
        found = users.find(u => u.role === 'ADAY');
      }
    }

    if (found) {
      setCurrentUserId(found.id);
      setCurrentRoleState(found.role);
      setAuthCookies(found.role);

      let targetPath = '/admin-dashboard';
      if (found.role === 'TEKNIK_SORUMLU') {
        targetPath = '/supervisor-dashboard';
      } else if (found.role === 'ADAY') {
        targetPath = '/my-status';
      }

      return {
        success: true,
        role: found.role,
        targetPath,
      };
    }

    return {
      success: false,
      error: 'Girdiğiniz kullanıcı bilgisiyle eşleşen bir hesap bulunamadı. Lütfen geçerli bir e-posta veya kullanıcı adı giriniz.',
    };
  };

  // Çıkış yapma
  const logout = () => {
    if (typeof document !== 'undefined') {
      document.cookie = 'user_role=; path=/; max-age=0';
      document.cookie = 'token=; path=/; max-age=0';
    }
  };

  // Mock Hesap Değiştirme
  const switchAccount = (userIdOrRole: string) => {
    let target = users.find(u => u.id === userIdOrRole || u.role === userIdOrRole);
    if (!target) {
      const mock = MOCK_ACCOUNTS.find(m => m.id === userIdOrRole || m.role === userIdOrRole);
      if (mock) {
        target = users.find(u => u.id === mock.id || u.role === mock.role);
      }
    }
    if (target) {
      setCurrentUserId(target.id);
      setCurrentRoleState(target.role);
      setAuthCookies(target.role);
    }
  };

  // Mevcut kullanıcının profil bilgilerini güncelleme
  const updateCurrentUser = (updates: Partial<User>) => {
    if (isRemoteApiEnabled) void api.updateProfile(updates).catch(console.error);
    setUsers(prev => prev.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, ...updates };
      }
      return u;
    }));

    // Eğer bu kullanıcı aynı zamanda aday havuzundaysa aday kaydını da güncelle
    setApplicants(prev => prev.map(app => {
      if (app.email === currentUser.email) {
        const nameParts = (updates.name || currentUser.name).trim().split(' ');
        const firstName = nameParts[0] || app.firstName;
        const lastName = nameParts.slice(1).join(' ') || app.lastName;
        return {
          ...app,
          firstName,
          lastName,
          email: updates.email || app.email,
          phone: updates.phone !== undefined ? updates.phone : app.phone,
          address: updates.address !== undefined ? updates.address : app.address,
          appliedPosition: updates.title !== undefined ? updates.title : app.appliedPosition,
        };
      }
      return app;
    }));

    if (updates.role && updates.role !== currentRole) {
      setCurrentRoleState(updates.role);
      setAuthCookies(updates.role);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (isRemoteApiEnabled) await api.changePassword(currentPassword, newPassword);
  };

  // Herhangi bir kullanıcının bilgilerini güncelleme (Admin)
  const updateUser = (id: string, updates: Partial<User>) => {
    if (isRemoteApiEnabled) void api.updateUser(id, updates).catch(console.error);
    setUsers(prev => prev.map(u => (u.id === id ? { ...u, ...updates } : u)));
    if (id === currentUser.id && updates.role && updates.role !== currentRole) {
      setCurrentRoleState(updates.role);
      setAuthCookies(updates.role);
    }
  };

  // Kullanıcı silme (Admin)
  const deleteUser = (id: string) => {
    if (id === currentUser.id) return;
    if (isRemoteApiEnabled) void api.deleteUser(id).catch(console.error);
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  // Yeni Aday Ekleme (Admin)
  const addApplicant = (newApp: Omit<Applicant, 'id' | 'createdAt' | 'evaluations'>) => {
    if (isRemoteApiEnabled) void api.createApplicant(newApp).catch(console.error);
    const created: Applicant = {
      ...newApp,
      id: `app-${Date.now()}`,
      evaluations: [],
      createdAt: new Date().toISOString().split('T')[0],
      assignedExamsCount: 0,
      completedExamsCount: 0,
    };
    setApplicants(prev => [created, ...prev]);
  };

  // Aday Bilgilerini Güncelleme
  const updateApplicant = (id: string, updates: Partial<Applicant>) => {
    if (isRemoteApiEnabled) void api.updateApplicant(id, updates).catch(console.error);
    setApplicants(prev => prev.map(app => (app.id === id ? { ...app, ...updates } : app)));
  };

  // Aday Silme
  const deleteApplicant = (id: string) => {
    if (isRemoteApiEnabled) void api.deleteApplicant(id).catch(console.error);
    setApplicants(prev => prev.filter(app => app.id !== id));
    setExamAssignments(prev => prev.filter(ea => ea.applicantId !== id));
  };

  // Aday Kabul Edildi / Reddedildi Durumunu Güncelleme
  const updateApplicantStatus = (id: string, status: Applicant['status']) => {
    if (isRemoteApiEnabled) void api.updateApplicantStatus(id, status).catch(console.error);
    setApplicants(prev => prev.map(app => {
      if (app.id === id) {
        return { ...app, status };
      }
      return app;
    }));

    if (status === 'KABUL_EDILDI') {
      const target = applicants.find(a => a.id === id);
      if (target) {
        const alreadyExists = users.some(u => u.email === target.email);
        if (!alreadyExists) {
          const newUser: User = {
            id: `u-${Date.now()}`,
            name: `${target.firstName} ${target.lastName}`,
            email: target.email,
            role: 'ADAY',
            title: `Kabul Edilen Aday (${target.appliedPosition})`,
            phone: target.phone,
            address: target.address,
            department: 'Aday Havuzu',
            bio: `${target.appliedPosition} pozisyonuna kabul edildi.`,
            createdAt: new Date().toISOString().split('T')[0],
          };
          setUsers(prev => [...prev, newUser]);
        }
      }
    }
  };

  // Ön Görüşme Notları Ekleme (Admin)
  const addPreInterviewNotes = (id: string, notes: string) => {
    if (isRemoteApiEnabled) void api.updateApplicantNotes(id, notes).catch(console.error);
    setApplicants(prev => prev.map(app => (app.id === id ? { ...app, preInterviewNotes: notes } : app)));
  };

  // Değerlendirme & Yorum Ekleme (Admin ve Teknik Sorumlu)
  const addEvaluation = (applicantId: string, evaluation: { criteriaTitle: string; score: number; maxScore: number; comment: string }) => {
    if (isRemoteApiEnabled) void api.createEvaluation({ applicantId, ...evaluation }).catch(console.error);
    const newEval = {
      id: `eval-${Date.now()}`,
      ...evaluation,
      evaluatedBy: currentUser.name,
      evaluatorRole: currentRole as 'ADMIN' | 'TEKNIK_SORUMLU',
      createdAt: new Date().toISOString().split('T')[0],
    };

    setApplicants(prev => prev.map(app => {
      if (app.id === applicantId) {
        const updatedEvals = [...app.evaluations, newEval];
        const totalScore = updatedEvals.reduce((acc, curr) => acc + curr.score, 0);
        const avgScore = Math.round(totalScore / updatedEvals.length);
        return { ...app, evaluations: updatedEvals, overallScore: avgScore };
      }
      return app;
    }));
  };

  // Yeni Sınav Ekleme (Admin)
  const addExam = (exam: Omit<Exam, 'id' | 'createdAt'>) => {
    if (isRemoteApiEnabled) void api.createExam(exam).catch(console.error);
    const newExam: Exam = {
      ...exam,
      id: `exam-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setExams(prev => [...prev, newExam]);
  };

  // Sınav Güncelleme (Admin)
  const updateExam = (examId: string, updates: Partial<Exam>) => {
    if (isRemoteApiEnabled) void api.updateExam(examId, updates).catch(console.error);
    setExams(prev => prev.map(e => (e.id === examId ? { ...e, ...updates } : e)));
    if (updates.title || updates.type) {
      setExamAssignments(prev => prev.map(ea =>
        ea.examId === examId
          ? { ...ea, examTitle: updates.title ?? ea.examTitle, examType: updates.type ?? ea.examType }
          : ea
      ));
    }
  };

  // Sınav Silme (Admin)
  const deleteExam = (examId: string) => {
    if (isRemoteApiEnabled) void api.deleteExam(examId).catch(console.error);
    setExams(prev => prev.filter(e => e.id !== examId));
    setExamAssignments(prev => prev.filter(ea => ea.examId !== examId));
  };

  // Sınav - Aday Atama (Admin)
  const assignExamToApplicant = (examId: string, applicantId: string) => {
    if (isRemoteApiEnabled) void api.assignExam(examId, applicantId).catch(console.error);
    const exam = exams.find(e => e.id === examId);
    const applicant = applicants.find(a => a.id === applicantId);
    if (!exam || !applicant) return;
    if (examAssignments.some(ea => ea.examId === examId && ea.applicantId === applicantId)) return;

    const newAssignment: ExamAssignment = {
      id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      examId: exam.id,
      examTitle: exam.title,
      examType: exam.type,
      applicantId: applicant.id,
      applicantName: `${applicant.firstName} ${applicant.lastName}`,
      status: 'BEKLIYOR',
      assignedAt: new Date().toISOString().split('T')[0],
    };

    setExamAssignments(prev => [...prev, newAssignment]);
    setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, assignedExamsCount: (a.assignedExamsCount || 0) + 1 } : a));
  };

  // Sınav Atamasını Kaldırma (Admin)
  const unassignExamFromApplicant = (examId: string, applicantId: string) => {
    if (isRemoteApiEnabled) void api.unassignExam(examId, applicantId).catch(console.error);
    setExamAssignments(prev => prev.filter(ea => !(ea.examId === examId && ea.applicantId === applicantId)));
    setApplicants(prev => prev.map(a => a.id === applicantId ? { ...a, assignedExamsCount: Math.max(0, (a.assignedExamsCount || 1) - 1) } : a));
  };

  // Adayın Sınavı Tamamlaması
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
    if (isRemoteApiEnabled) void api.createCriteria(crit).catch(console.error);
    const newCrit: EvaluationCriteria = {
      ...crit,
      id: `crit-${Date.now()}`,
    };
    setCriteria(prev => [...prev, newCrit]);
  };

  // Değerlendirme Kriteri Güncelleme
  const updateCriteria = (id: string, updates: Partial<EvaluationCriteria>) => {
    if (isRemoteApiEnabled) void api.updateCriteria(id, updates).catch(console.error);
    setCriteria(prev => prev.map(c => (c.id === id ? { ...c, ...updates } : c)));
  };

  // Değerlendirme Kriteri Silme
  const deleteCriteria = (id: string) => {
    if (isRemoteApiEnabled) void api.deleteCriteria(id).catch(console.error);
    setCriteria(prev => prev.filter(c => c.id !== id));
  };

  // Online Görüşme / Mülakat Planlama
  const scheduleInterview = (interview: Omit<Interview, 'id'>) => {
    if (isRemoteApiEnabled) void api.createInterview(interview).catch(console.error);
    const newInt: Interview = {
      ...interview,
      id: `int-${Date.now()}`,
    };
    setInterviews(prev => [...prev, newInt]);
  };

  // Aday KVKK Onayı
  const approveKVKK = (applicantId: string) => {
    if (isRemoteApiEnabled) void api.approveKvkk(applicantId).catch(console.error);
    setApplicants(prev => prev.map(a => {
      if (a.id === applicantId) {
        return { ...a, kvkkApproved: true, kvkkApprovedAt: new Date().toISOString().replace('T', ' ').slice(0, 16) };
      }
      return a;
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        setCurrentRole,
        users,
        applicants,
        currentApplicant,
        exams,
        examAssignments,
        criteria,
        interviews,
        mockAccounts: MOCK_ACCOUNTS,
        login,
        logout,
        switchAccount,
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
        unassignExamFromApplicant,
        completeExam,
        addCriteria,
        updateCriteria,
        deleteCriteria,
        scheduleInterview,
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
