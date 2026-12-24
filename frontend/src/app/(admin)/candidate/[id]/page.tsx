"use client";

import React, { useState, useEffect, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/buttons/Button";
import { CardSkeleton, DetailSkeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { ApplicantComment, ApplicantStatus, ExamReview, OcrResult } from "@/types";

type TabKey = "general" | "exams" | "evaluations" | "meetings" | "comments";

function formatCvExperience(data: OcrResult["parsedData"]) {
  const months = data.experience_months;
  if (typeof months === "number" && Number.isFinite(months) && months >= 0) {
    const years = Math.floor(months / 12);
    const remainder = months % 12;
    return { years, months: remainder };
  }
  const years = data.experience_years ?? data.experienceYears;
  return typeof years === "number" && Number.isFinite(years) ? { years, months: 0 } : null;
}

function CandidateDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { t } = useLanguage();
  const toast = useToast();
  const {
    applicants,
    loadApplicant,
    updateApplicant,
    deleteApplicant,
    updateApplicantStatus,
    addPreInterviewNotes,
    addEvaluation,
    criteria,
    currentUser,
    currentRole,
    examAssignments,
    reassignExamToApplicant,
    interviews,
    isHydrating,
  } = useAuth();

  const listPath = currentRole === "TEKNIK_SORUMLU" ? "/tech-candidate" : "/candidate";
  const applicant = applicants.find((a) => a.id === resolvedParams.id);
  const [failedApplicantId, setFailedApplicantId] = useState<string | null>(null);
  useEffect(() => {
    if (isHydrating || applicant) return;
    const controller = new AbortController();
    void loadApplicant(resolvedParams.id, controller.signal).catch(() => {
      if (!controller.signal.aborted) setFailedApplicantId(resolvedParams.id);
    });
    return () => controller.abort();
  }, [applicant, isHydrating, loadApplicant, resolvedParams.id]);

  const [activeTab, setActiveTab] = useState<TabKey>("general");
  const [isEditing, setIsEditing] = useState(false);
  const [ocrFilters, setOcrFilters] = useState({
    location: "",
    skills: "",
    minExperience: "",
    education: "",
    cvText: "",
  });
  const [ocrExpUnit, setOcrExpUnit] = useState<"years" | "months">("years");

  const [firstName, setFirstName] = useState(applicant?.firstName || "");
  const [lastName, setLastName] = useState(applicant?.lastName || "");
  const [email, setEmail] = useState(applicant?.email || "");
  const [phone, setPhone] = useState(applicant?.phone || "");
  const [address, setAddress] = useState(applicant?.address || "");
  const [notes, setNotes] = useState(applicant?.preInterviewNotes || "");
  const [pendingStatus, setPendingStatus] = useState<ApplicantStatus>(
    applicant?.status || "YENI_BASVURU"
  );

  const [selectedCriteria, setSelectedCriteria] = useState(criteria[0]?.title || "Teknik Yeterlilik");
  const [scoreInput, setScoreInput] = useState(4);
  const [commentInput, setCommentInput] = useState("");

  // CV İndirme & İsteğe Bağlı AI OCR Analizi State
  const [ocrOpen, setOcrOpen] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const cvExperience = ocrResult ? formatCvExperience(ocrResult.parsedData) : null;
  const [ocrNotFound, setOcrNotFound] = useState(false);
  const [isLoadingOcr, setIsLoadingOcr] = useState(false);
  const [isRefreshingOcr, setIsRefreshingOcr] = useState(false);
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);
  const [showRawOcr, setShowRawOcr] = useState(false);

  // Sınav Cevap Karşılaştırma Modalı State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [examReview, setExamReview] = useState<ExamReview | null>(null);
  const [isLoadingReview, setIsLoadingReview] = useState(false);
  const [reassigningExamId, setReassigningExamId] = useState<string | null>(null);

  // Bağımsız Yorumlar State (Admin & Teknik Sorumlu)
  const [comments, setComments] = useState<ApplicantComment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const [isSavingComment, setIsSavingComment] = useState(false);

  // Sync form fields when applicant finishes hydrating
  useEffect(() => {
    if (!applicant) return;
    setFirstName(applicant.firstName || "");
    setLastName(applicant.lastName || "");
    setEmail(applicant.email || "");
    setPhone(applicant.phone || "");
    setAddress(applicant.address || "");
    setNotes(applicant.preInterviewNotes || "");
    setPendingStatus(applicant.status);
  }, [applicant]);

  // Reset OCR panel & fetch independent comments when switching applicants
  useEffect(() => {
    setOcrOpen(false);
    setOcrResult(null);
    setOcrNotFound(false);
    setShowRawOcr(false);
    setNewCommentText("");

    if (!applicant?.id) {
      setComments([]);
      return;
    }

    let cancelled = false;
    setIsLoadingComments(true);
    void api
      .listApplicantComments(applicant.id)
      .then((res) => {
        if (!cancelled) setComments(res);
      })
      .catch(() => {
        if (!cancelled) setComments([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingComments(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applicant?.id]);

  if (!applicant && (isHydrating || failedApplicantId !== resolvedParams.id)) {
    return <DetailSkeleton />;
  }

  if (!applicant) {
    return (
      <div className="p-8 text-center bg-surface-panel rounded-xl max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-lg font-bold text-black">Aday bulunamadı</h2>
        <Button variant="primary" size="sm" onClick={() => router.push(listPath)}>
          ← Aday Listesine Dön
        </Button>
      </div>
    );
  }

  const candidateExams = examAssignments.filter((ea) => ea.applicantId === applicant.id);

  const grantExamRetake = async (examId: string) => {
    if (!window.confirm(t("Adaya ek bir sınav hakkı verilsin mi?"))) return;
    setReassigningExamId(examId);
    try {
      await reassignExamToApplicant(examId, applicant.id);
      toast.success("Adaya ek sınav hakkı verildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ek sınav hakkı verilemedi.");
    } finally {
      setReassigningExamId(null);
    }
  };
  const candidateMeetings = interviews.filter((i) => i.applicantId === applicant.id);

  const handleSaveProfile = () => {
    const profileChanged =
      firstName !== (applicant.firstName || "") ||
      lastName !== (applicant.lastName || "") ||
      email !== (applicant.email || "") ||
      phone !== (applicant.phone || "") ||
      address !== (applicant.address || "");

    const notesChanged = notes !== (applicant.preInterviewNotes || "");
    const statusChanged = pendingStatus !== applicant.status;

    if (profileChanged) {
      updateApplicant(applicant.id, {
        firstName,
        lastName,
        email,
        phone,
        address,
      });
    }
    if (notesChanged) {
      addPreInterviewNotes(applicant.id, notes);
    }
    if (statusChanged) {
      updateApplicantStatus(applicant.id, pendingStatus);
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setFirstName(applicant.firstName || "");
    setLastName(applicant.lastName || "");
    setEmail(applicant.email || "");
    setPhone(applicant.phone || "");
    setAddress(applicant.address || "");
    setNotes(applicant.preInterviewNotes || "");
    setPendingStatus(applicant.status);
    setIsEditing(false);
  };

  const handleToggleOcrView = async () => {
    if (ocrOpen) {
      setOcrOpen(false);
      return;
    }
    setOcrOpen(true);
    setIsLoadingOcr(true);
    setOcrNotFound(false);
    try {
      const res = await api.getApplicantOcrResult(applicant.id);
      setOcrResult(res);
    } catch {
      setOcrResult(null);
      setOcrNotFound(true);
    } finally {
      setIsLoadingOcr(false);
    }
  };

  const handleRefreshOcr = async () => {
    setIsRefreshingOcr(true);
    setOcrNotFound(false);
    try {
      const res = await api.reanalyzeApplicantOcr(applicant.id);
      setOcrResult(res);
      toast.success("OCR analizi yenilendi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "OCR analizi yenilenemedi.");
    } finally {
      setIsRefreshingOcr(false);
    }
  };

  const handleOpenExamReview = async (assignmentId: string) => {
    setReviewModalOpen(true);
    setExamReview(null);
    setIsLoadingReview(true);
    try {
      const review = await api.getAssignmentReview(assignmentId);
      setExamReview(review);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sınav cevapları yüklenemedi.");
      setReviewModalOpen(false);
    } finally {
      setIsLoadingReview(false);
    }
  };

  const handleDownloadCv = async () => {
    setIsDownloadingCv(true);
    try {
      await api.downloadApplicantCv(
        applicant.id,
        `${applicant.firstName}_${applicant.lastName}_CV.pdf`
      );
      toast.success("CV dosyası indirildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "CV dosyası bulunamadı veya indirilemedi.");
    } finally {
      setIsDownloadingCv(false);
    }
  };

  const handleDelete = () => {
    if (confirm(t(`${applicant.firstName} ${applicant.lastName} adlı adayı silmek istediğinize emin misiniz?`))) {
      deleteApplicant(applicant.id);
      router.push(listPath);
    }
  };

  const handleStatusChange = (status: ApplicantStatus) => {
    updateApplicantStatus(applicant.id, status);
  };

  const handleAddStandaloneComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;
    setIsSavingComment(true);
    try {
      const created = await api.addApplicantComment(applicant.id, newCommentText.trim());
      setComments((prev) => [created, ...prev]);
      setNewCommentText("");
      toast.success("Yorumunuz kaydedildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Yorum kaydedilemedi.");
    } finally {
      setIsSavingComment(false);
    }
  };

  const handleAddEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    addEvaluation(applicant.id, {
      criteriaTitle: selectedCriteria || criteria[0]?.title || "Genel Değerlendirme",
      score: Number(scoreInput),
      maxScore: 5,
      comment: commentInput,
    });
    setCommentInput("");
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: "general", label: "Genel Bilgiler" },
    { key: "exams", label: "Sınavlar" },
    { key: "evaluations", label: "Değerlendirmeler" },
    { key: "meetings", label: "Toplantılar" },
    { key: "comments", label: "Yorumlar" },
  ];

  const statusMeta: Record<
    ApplicantStatus,
    { label: string; dot: string; pill: string }
  > = {
    YENI_BASVURU: {
      label: "Yeni Başvuru",
      dot: "bg-sky-500",
      pill: "bg-sky-50 text-sky-800 border-sky-200",
    },
    ON_GORUSME: {
      label: "Ön Görüşme",
      dot: "bg-indigo-500",
      pill: "bg-indigo-50 text-indigo-800 border-indigo-200",
    },
    SINAV_ASAMASINDA: {
      label: "Sınav Aşamasında",
      dot: "bg-amber-500",
      pill: "bg-amber-50 text-amber-800 border-amber-200",
    },
    MULAKAT_ASAMASINDA: {
      label: "Mülakat Aşamasında",
      dot: "bg-violet-500",
      pill: "bg-violet-50 text-violet-800 border-violet-200",
    },
    KABUL_EDILDI: {
      label: "Kabul Edildi",
      dot: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
    REDDEDILDI: {
      label: "Reddedildi",
      dot: "bg-rose-500",
      pill: "bg-rose-50 text-rose-800 border-rose-200",
    },
  };

  const displayedStatus = isEditing ? pendingStatus : applicant.status;
  const currentStatusMeta = statusMeta[displayedStatus];

  return (
    <div className="max-w-5xl mx-auto pt-2 pb-10 space-y-5">
      {/* Üst Başlık ve Kurumsal Durum / Karar Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(listPath)}
            className="p-1.5 text-black hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              {applicant.firstName} {applicant.lastName}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">{applicant.appliedPosition}</p>
          </div>
        </div>
      </div>

      {/* Klasör Tipi Sekmeler */}
      <div>
        <div className="flex flex-wrap gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-6 py-2.5 text-xs font-bold rounded-t-lg transition-colors cursor-pointer ${
                  active
                    ? "bg-surface-panel text-black border-b-2 border-ui-primary"
                    : "bg-[#DCDCDC] text-gray-700 hover:bg-[#E5E5E5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sekme İçerik Paneli */}
        <div className="bg-surface-panel rounded-b-xl rounded-tr-xl p-6 min-h-[380px]">
          {activeTab === "general" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Genel Bilgiler</h2>
                {currentRole === "ADMIN" && (
                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Button variant="save" size="sm" onClick={handleSaveProfile}>
                          Kaydet
                        </Button>
                        <Button variant="cancel" size="sm" onClick={handleCancelEdit}>
                          İptal
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          <span>Düzenle</span>
                        </Button>
                        <Button variant="danger" size="sm" onClick={handleDelete}>
                          Sil
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Fotoğraf + 2 Kolon Form */}
              <div className="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-6 items-start">
                <div className="w-[140px] h-[165px] bg-ui-cancel rounded flex flex-col items-center justify-center text-black font-bold text-sm select-none mx-auto md:mx-0">
                  <div className="w-16 h-16 rounded-full bg-ui-primary text-white flex items-center justify-center text-2xl font-bold mb-2">
                    {applicant.firstName.charAt(0)}
                    {applicant.lastName.charAt(0)}
                  </div>
                  <span className="text-xs text-gray-700 font-semibold">Fotoğraf</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">İsim</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Soyisim</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">E-posta</label>
                    <input
                      type="email"
                      readOnly={!isEditing}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Telefon</label>
                    <input
                      type="text"
                      readOnly={!isEditing}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-2">Adres</label>
                    <textarea
                      rows={3}
                      readOnly={!isEditing}
                      value={!isEditing && address === "Belirtilmedi" ? t("Belirtilmedi") : address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-400 text-gray-800"
                      }`}
                    />
                  </div>

                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-2">Notlar</label>
                    <textarea
                      rows={3}
                      readOnly={!isEditing}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className={`flex-1 px-3 py-1.5 text-xs rounded border resize-none ${
                        isEditing ? "bg-white border-ui-primary" : "bg-[#E8E8E8] border-gray-500 text-gray-800"
                      }`}
                    />
                  </div>

                  {/* Satır 1: Sol = Başvuru Durumu | Sağ = CV */}
                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-1.5">Başvuru Durumu</label>
                    <div className="flex-1 flex flex-col gap-2">
                      <div
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border text-xs font-semibold ${currentStatusMeta.pill}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${currentStatusMeta.dot}`} />
                        <span>{currentStatusMeta.label}</span>
                      </div>
                      {currentRole === "ADMIN" && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!isEditing}
                            title={!isEditing ? "Durumu değiştirmek için önce Düzenle butonuna basın" : "Adayı Kabul Et"}
                            onClick={() => setPendingStatus("KABUL_EDILDI")}
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                              !isEditing ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
                            } ${
                              displayedStatus === "KABUL_EDILDI"
                                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                                : "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50 disabled:hover:bg-white"
                            }`}
                          >
                            <span>✓</span>
                            <span>Kabul Et</span>
                          </button>
                          <button
                            type="button"
                            disabled={!isEditing}
                            title={!isEditing ? "Durumu değiştirmek için önce Düzenle butonuna basın" : "Adayı Reddet"}
                            onClick={() => setPendingStatus("REDDEDILDI")}
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                              !isEditing ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
                            } ${
                              displayedStatus === "REDDEDILDI"
                                ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                                : "bg-white text-rose-700 border-rose-300 hover:bg-rose-50 disabled:hover:bg-white"
                            }`}
                          >
                            <span>✕</span>
                            <span>Reddet</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0 pt-1.5">CV Durumu</label>
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="px-3 py-1.5 text-xs text-center rounded border border-gray-400 bg-[#E8E8E8] text-gray-800 font-medium">
                        {applicant.cvFilePath ? "CV Yüklendi" : "CV Bekleniyor"}
                      </div>
                      <Button
                        variant="details"
                        size="sm"
                        fullWidth
                        disabled={isDownloadingCv}
                        onClick={handleDownloadCv}
                      >
                        {isDownloadingCv ? "İndiriliyor..." : "CV İndir"}
                      </Button>
                    </div>
                  </div>

                  {/* Satır 2: Sol = Form Durumu (tek satır) | Sağ = OCR Analizi (tek satır) */}
                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">Form Durumu</label>
                    <div className="flex-1 px-3 py-1.5 text-xs text-center rounded border border-gray-400 bg-[#E8E8E8] text-gray-800 font-medium">
                      {applicant.kvkkApproved ? "Onaylandı" : "Bekliyor"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="w-24 text-xs font-bold text-black shrink-0">OCR Analizi</label>
                    <Button
                      variant="details"
                      size="sm"
                      fullWidth
                      disabled={isLoadingOcr}
                      onClick={() => void handleToggleOcrView()}
                    >
                      {isLoadingOcr ? "Yükleniyor..." : ocrOpen ? "Gizle" : "Görüntüle"}
                    </Button>
                  </div>
                </div>
              </div>

              {/* İsteğe Bağlı AI Unlimited-OCR Analiz Sonuç Paneli */}
              {ocrOpen && (
                <div className="pt-4 border-t border-gray-300/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-black uppercase tracking-wide">
                      OCR Analiz Sonucu
                    </h3>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {applicant.cvFilePath && (
                        <button
                          type="button"
                          disabled={isRefreshingOcr || isLoadingOcr}
                          onClick={() => void handleRefreshOcr()}
                          title="CV üzerinden OCR analizini yeniden çalıştır"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 text-ui-primary border border-[#8FA5BE] text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <svg
                            className={`w-3.5 h-3.5 ${isRefreshingOcr ? "animate-spin" : ""}`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2.2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                          <span>{isRefreshingOcr ? "Yenileniyor..." : "Yenile"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isLoadingOcr ? (
                    <CardSkeleton lines={3} />
                  ) : ocrResult ? (() => {
                    const norm = (v: string) => v.toLocaleLowerCase("tr-TR").trim();
                    const locFilter = norm(ocrFilters.location);
                    const eduFilter = norm(ocrFilters.education);
                    const textFilter = norm(ocrFilters.cvText);
                    const skillTokens = ocrFilters.skills
                      .split(",")
                      .map((s) => norm(s))
                      .filter(Boolean);
                    const minExpVal =
                      ocrFilters.minExperience.trim() !== "" ? Number(ocrFilters.minExperience) : null;
                    const minExpMonths =
                      minExpVal !== null && Number.isFinite(minExpVal)
                        ? ocrExpUnit === "years"
                          ? minExpVal * 12
                          : minExpVal
                        : null;

                    const parsedSkills = Array.isArray(ocrResult.parsedData.skills)
                      ? ocrResult.parsedData.skills
                      : [];
                    const parsedEducation = Array.isArray(ocrResult.parsedData.education)
                      ? ocrResult.parsedData.education
                      : [];
                    const parsedLocation = ocrResult.parsedData.location
                      ? String(ocrResult.parsedData.location)
                      : "";
                    const totalCandidateMonths = cvExperience
                      ? cvExperience.years * 12 + cvExperience.months
                      : null;

                    const locMatched = locFilter ? norm(parsedLocation).includes(locFilter) : null;
                    const expMatched =
                      minExpMonths !== null
                        ? totalCandidateMonths !== null && totalCandidateMonths >= minExpMonths
                        : null;
                    const matchedSkillTokens = skillTokens.filter((token) =>
                      parsedSkills.some((sk) => norm(sk).includes(token))
                    );
                    const skillsMatched =
                      skillTokens.length > 0 ? matchedSkillTokens.length === skillTokens.length : null;
                    const filteredEducation = eduFilter
                      ? parsedEducation.filter((entry) => norm(entry).includes(eduFilter))
                      : parsedEducation;
                    const eduMatched = eduFilter ? filteredEducation.length > 0 : null;
                    const textMatched = textFilter
                      ? norm(ocrResult.rawText || "").includes(textFilter)
                      : null;

                    const checks = [locMatched, skillsMatched, expMatched, eduMatched, textMatched].filter(
                      (c): c is boolean => c !== null
                    );
                    const hasAnyOcrFilter = checks.length > 0;
                    const allMatched = hasAnyOcrFilter && checks.every(Boolean);

                    return (
                    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3 text-xs">
                      {/* CV / OCR Filtre Çubuğu */}
                      <div className="rounded-lg border border-gray-200 bg-gray-50/80 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-gray-800">CV Filtreleri</span>
                          <div className="flex items-center gap-2">
                            {hasAnyOcrFilter && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  allMatched
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {allMatched
                                  ? "✓ Tüm kriterler eşleşti"
                                  : `${checks.filter(Boolean).length} / ${checks.length} kriter eşleşti`}
                              </span>
                            )}
                            {hasAnyOcrFilter && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOcrFilters({
                                    location: "",
                                    skills: "",
                                    minExperience: "",
                                    education: "",
                                    cvText: "",
                                  });
                                  setOcrExpUnit("years");
                                }}
                                className="px-2 py-0.5 rounded border border-gray-300 bg-white text-[11px] font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                              >
                                Temizle
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
                          <div className="flex flex-col gap-1">
                            <label htmlFor="ocr-filter-location" className="text-[11px] font-medium text-gray-700">
                              CV Konumu
                            </label>
                            <input
                              id="ocr-filter-location"
                              type="text"
                              value={ocrFilters.location}
                              onChange={(e) => setOcrFilters((prev) => ({ ...prev, location: e.target.value }))}
                              placeholder="Örn: İstanbul"
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label htmlFor="ocr-filter-skills" className="text-[11px] font-medium text-gray-700">
                              Beceriler (virgülle ayırın)
                            </label>
                            <input
                              id="ocr-filter-skills"
                              type="text"
                              value={ocrFilters.skills}
                              onChange={(e) => setOcrFilters((prev) => ({ ...prev, skills: e.target.value }))}
                              placeholder="Python, SQL..."
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label htmlFor="ocr-filter-min-exp" className="text-[11px] font-medium text-gray-700">
                              Minimum Deneyim
                            </label>
                            <div className="flex gap-1">
                              <input
                                id="ocr-filter-min-exp"
                                type="number"
                                min={0}
                                max={ocrExpUnit === "months" ? 960 : 80}
                                step={ocrExpUnit === "months" ? 1 : "any"}
                                value={ocrFilters.minExperience}
                                onChange={(e) => setOcrFilters((prev) => ({ ...prev, minExperience: e.target.value }))}
                                className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                              />
                              <select
                                aria-label="Deneyim Birimi"
                                value={ocrExpUnit}
                                onChange={(e) =>
                                  setOcrExpUnit(e.target.value === "months" ? "months" : "years")
                                }
                                className="rounded-md border border-gray-300 bg-white px-1.5 text-xs"
                              >
                                <option value="years">Yıl</option>
                                <option value="months">Ay</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label htmlFor="ocr-filter-education" className="text-[11px] font-medium text-gray-700">
                              Eğitim
                            </label>
                            <input
                              id="ocr-filter-education"
                              type="text"
                              value={ocrFilters.education}
                              onChange={(e) => setOcrFilters((prev) => ({ ...prev, education: e.target.value }))}
                              placeholder="Örn: Bilgisayar"
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label htmlFor="ocr-filter-cv-text" className="text-[11px] font-medium text-gray-700">
                              CV Metninde Ara
                            </label>
                            <input
                              id="ocr-filter-cv-text"
                              type="text"
                              value={ocrFilters.cvText}
                              onChange={(e) => setOcrFilters((prev) => ({ ...prev, cvText: e.target.value }))}
                              placeholder="Anahtar kelime..."
                              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      {parsedSkills.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <p className="font-bold text-gray-700">Tespit Edilen Yetkinlikler</p>
                            {skillsMatched !== null && (
                              <span
                                className={`text-[11px] font-semibold ${
                                  skillsMatched ? "text-emerald-700" : "text-rose-700"
                                }`}
                              >
                                {skillsMatched
                                  ? `✓ Eşleşti (${matchedSkillTokens.length}/${skillTokens.length})`
                                  : `✕ Eksik (${matchedSkillTokens.length}/${skillTokens.length})`}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {parsedSkills.map((skill, idx) => {
                              const isHighlighted =
                                skillTokens.length > 0 &&
                                skillTokens.some((token) => norm(skill).includes(token));
                              return (
                                <span
                                  key={`${skill}-${idx}`}
                                  className={`px-2.5 py-0.5 rounded-full border font-semibold text-[11px] ${
                                    isHighlighted
                                      ? "bg-emerald-50 text-emerald-800 border-emerald-300 ring-1 ring-emerald-300"
                                      : "bg-blue-50 text-ui-primary border-blue-200"
                                  }`}
                                >
                                  {skill}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {parsedEducation.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <p className="font-bold text-gray-700">Eğitim</p>
                            {eduMatched !== null && (
                              <span
                                className={`text-[11px] font-semibold ${
                                  eduMatched ? "text-emerald-700" : "text-rose-700"
                                }`}
                              >
                                {eduMatched ? "✓ Eşleşti" : "✕ Eşleşmedi"}
                              </span>
                            )}
                          </div>
                          {filteredEducation.length > 0 ? (
                            <ul className="list-disc space-y-1 pl-4 text-gray-700">
                              {filteredEducation.map((entry, index) => (
                                <li key={`${entry}-${index}`}>{entry}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-[11px] text-gray-500 italic">
                              Girilen eğitim filtresiyle eşleşen kayıt bulunamadı.
                            </p>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-gray-700">
                        {ocrResult.parsedData.phone && (
                          <div className="bg-gray-50 rounded-lg px-3 py-2 border border-gray-200/70">
                            <span className="text-gray-500 block">Telefon</span>
                            <span className="font-semibold">{String(ocrResult.parsedData.phone)}</span>
                          </div>
                        )}
                        {(parsedLocation || locMatched !== null) && (
                          <div
                            className={`rounded-lg px-3 py-2 border ${
                              locMatched === true
                                ? "bg-emerald-50/70 border-emerald-200"
                                : locMatched === false
                                ? "bg-rose-50/70 border-rose-200"
                                : "bg-gray-50 border-gray-200/70"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500 block">Konum</span>
                              {locMatched !== null && (
                                <span className={locMatched ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}>
                                  {locMatched ? "✓ Eşleşti" : "✕ Eşleşmedi"}
                                </span>
                              )}
                            </div>
                            <span className="font-semibold">{parsedLocation || "-"}</span>
                          </div>
                        )}
                        {(cvExperience || expMatched !== null) && (
                          <div
                            className={`rounded-lg px-3 py-2 border ${
                              expMatched === true
                                ? "bg-emerald-50/70 border-emerald-200"
                                : expMatched === false
                                ? "bg-rose-50/70 border-rose-200"
                                : "bg-gray-50 border-gray-200/70"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-gray-500 block">Deneyim</span>
                              {expMatched !== null && (
                                <span className={expMatched ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}>
                                  {expMatched ? "✓ Karşılıyor" : "✕ Karşılamıyor"}
                                </span>
                              )}
                            </div>
                            <span className="font-semibold">
                              {cvExperience ? (
                                <>
                                  {cvExperience.years > 0 && <>{cvExperience.years} <span>yıl</span></>}
                                  {cvExperience.years > 0 && cvExperience.months > 0 && " "}
                                  {(cvExperience.months > 0 || cvExperience.years === 0) && (
                                    <>{cvExperience.months} <span>ay</span></>
                                  )}
                                </>
                              ) : (
                                "-"
                              )}
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setShowRawOcr((prev) => !prev)}
                            className="text-ui-primary font-semibold hover:underline cursor-pointer text-[11px]"
                          >
                            {showRawOcr || textFilter ? "Ham OCR Metnini Gizle ▲" : "Ham OCR Metnini Göster ▼"}
                          </button>
                          {textMatched !== null && (
                            <span
                              className={`text-[11px] font-semibold ${
                                textMatched ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {textMatched ? "✓ Metinde bulundu" : "✕ Metinde bulunamadı"}
                            </span>
                          )}
                        </div>
                        {(showRawOcr || Boolean(textFilter)) && (
                          <pre className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-[11px] text-gray-800 whitespace-pre-wrap max-h-56 overflow-y-auto font-mono">
                            {ocrResult.rawText}
                          </pre>
                        )}
                      </div>
                    </div>
                    );
                  })() : ocrNotFound ? (
                    <div className="bg-white/80 rounded-xl border border-dashed border-gray-300 p-4 text-xs text-gray-600">
                      Aday henüz özgeçmiş (CV) yüklememiş; CV yüklendiğinde OCR analizi burada görüntülenecektir.
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {activeTab === "exams" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Sınavlar</h2>
                {currentRole === "ADMIN" && (
                  <Button variant="primary" size="sm" onClick={() => router.push("/exams")}>
                    Sınav Yönetimine Git
                  </Button>
                )}
              </div>
              {candidateExams.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-5 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Giriş Tarihi</span>
                    <span>Adı</span>
                    <span>Türü</span>
                    <span>Başarı Yüzdesi</span>
                    <span></span>
                  </div>
                  {candidateExams.map((ex) => (
                    <div
                      key={ex.id}
                      className="grid grid-cols-5 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{ex.completedAt || ex.assignedAt}</span>
                      <span className="font-medium truncate">{ex.examTitle}</span>
                      <span>{ex.examType === "INGILIZCE" ? "İngilizce" : ex.examType === "TEKNIK" ? "Teknik" : "Karakter"}</span>
                      <span className="font-semibold">{ex.score !== undefined ? `%${ex.score}` : "-"}</span>
                      <div className="flex items-center justify-center gap-2">
                        {ex.status === "TAMAMLANDI" && (
                          <button
                            type="button"
                            onClick={() => void handleOpenExamReview(ex.id)}
                            className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-ui-primary border border-blue-200 font-bold text-[11px] cursor-pointer whitespace-nowrap"
                          >
                            Cevapları İncele
                          </button>
                        )}
                        {currentRole === "ADMIN" && ex.status === "TAMAMLANDI" &&
                          candidateExams.find((attempt) => attempt.examId === ex.examId)?.id === ex.id &&
                          !candidateExams.some((attempt) => attempt.examId === ex.examId && attempt.status !== "TAMAMLANDI") && (
                          <button
                            type="button"
                            onClick={() => void grantExamRetake(ex.examId)}
                            disabled={reassigningExamId !== null}
                            className="text-ui-primary font-bold hover:underline disabled:opacity-50"
                          >
                            {reassigningExamId === ex.examId ? "Atanıyor…" : "Ek Hak Ver"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => router.push(`/exams/${ex.examId}`)}
                          className="text-ui-primary font-bold hover:underline cursor-pointer"
                        >
                          Sınav
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">Adaya henüz sınav atanmamış.</p>
              )}
            </div>
          )}

          {activeTab === "evaluations" && (
            <div className="space-y-5">
              <h2 className="text-sm font-bold text-black">Değerlendirmeler</h2>
              {applicant.evaluations.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Değerlendirme Tarihi</span>
                    <span>Adı</span>
                    <span>Değerlendiren</span>
                    <span>Puan</span>
                  </div>
                  {applicant.evaluations.map((ev) => (
                    <div
                      key={ev.id}
                      className="grid grid-cols-4 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{ev.createdAt}</span>
                      <span className="font-medium">{ev.criteriaTitle}</span>
                      <span>{ev.evaluatedBy}</span>
                      <span className="font-bold text-ui-primary">{ev.score} / {ev.maxScore}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">Henüz değerlendirme yapılmamış.</p>
              )}

              <form onSubmit={handleAddEvaluation} className="bg-white rounded-lg p-4 space-y-3 border border-gray-200">
                <h3 className="text-xs font-bold text-black">Yeni Değerlendirme Ekle ({currentUser.name})</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <select
                    value={selectedCriteria}
                    onChange={(e) => setSelectedCriteria(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-xs bg-white outline-none focus:border-ui-primary"
                  >
                    {criteria.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[11px] text-gray-500 font-medium">En Az</span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setScoreInput(num)}
                          className={`w-8 h-8 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            scoreInput === num
                              ? "bg-ui-primary text-white border-ui-primary shadow-xs scale-105"
                              : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-blue-50 hover:border-ui-primary"
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-gray-500 font-medium">En Çok</span>
                  </div>
                </div>
                <textarea
                  rows={2}
                  required
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Değerlendirme yorumu..."
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="save" size="sm">
                    Kaydet
                  </Button>
                </div>
              </form>
            </div>
          )}

          {activeTab === "meetings" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-black">Toplantılar</h2>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => router.push(currentRole === "TEKNIK_SORUMLU" ? "/tech-meetings" : "/meetings")}
                >
                  Toplantı Yönetimine Git
                </Button>
              </div>
              {candidateMeetings.length > 0 ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 px-4 py-2 text-xs font-bold text-black text-center">
                    <span>Toplantı Tarihi</span>
                    <span>Adı</span>
                    <span>Türü</span>
                    <span></span>
                  </div>
                  {candidateMeetings.map((m) => (
                    <div
                      key={m.id}
                      className="grid grid-cols-4 items-center px-4 py-3 bg-white rounded-lg text-xs text-gray-800 text-center shadow-2xs"
                    >
                      <span>{m.scheduledDate} • {m.scheduledTime}</span>
                      <span className="font-medium">{m.notes || "Ön Görüşme"}</span>
                      <span>Mülakat</span>
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            m.status === "PLANLANDI"
                              ? `/room/${m.id}`
                              : currentRole === "TEKNIK_SORUMLU"
                              ? `/tech-meetings/${m.id}`
                              : `/meetings/${m.id}`
                          )
                        }
                        className="text-ui-primary font-bold hover:underline cursor-pointer"
                      >
                        {m.status === "PLANLANDI" ? "Odaya Katıl" : "Detaylar"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">Planlanmış toplantı bulunmuyor.</p>
              )}
            </div>
          )}

          {activeTab === "comments" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-bold text-black">Yorumlar</h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  Admin ve Teknik Sorumlu&apos;nun aday hakkında puandan bağımsız olarak paylaştığı serbest yorumlar.
                </p>
              </div>

              <form
                onSubmit={(e) => void handleAddStandaloneComment(e)}
                className="bg-white rounded-xl p-4 space-y-3 border border-gray-200"
              >
                <label className="block text-xs font-bold text-black">
                  Yeni Yorum Ekle ({currentUser.name})
                </label>
                <textarea
                  rows={3}
                  required
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder="Aday hakkındaki gözlem veya yorumunuzu yazınız..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs outline-none focus:border-ui-primary focus:ring-2 focus:ring-ui-primary/15"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="save" size="sm" disabled={isSavingComment}>
                    {isSavingComment ? "Kaydediliyor..." : "Yorumu Kaydet"}
                  </Button>
                </div>
              </form>

              {isLoadingComments ? (
                <CardSkeleton lines={3} />
              ) : comments.length > 0 ? (
                <div className="space-y-2.5">
                  {comments.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-gray-200 p-4 space-y-2 text-xs shadow-2xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              item.authorRole === "ADMIN"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-sky-50 text-sky-700 border-sky-200"
                            }`}
                          >
                            {item.authorRole === "ADMIN" ? "Admin" : "Teknik Sorumlu"}
                          </span>
                          <span className="font-bold text-gray-900">{item.authorName}</span>
                        </div>
                        <span className="text-[11px] text-gray-400">{item.createdAt}</span>
                      </div>
                      <p className="text-gray-800 whitespace-pre-wrap leading-relaxed pt-1 border-t border-gray-100">
                        {item.comment}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic py-6 text-center">
                  Henüz bağımsız yorum eklenmemiş.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sınav Cevap Karşılaştırma Modalı */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {examReview ? examReview.examTitle : "Sınav Cevap Karşılaştırması"}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {applicant.firstName} {applicant.lastName} — Doğru / Yanlış Cevap Analizi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 text-lg font-bold px-1.5 cursor-pointer"
                aria-label="Kapat"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {isLoadingReview ? (
                <CardSkeleton lines={5} />
              ) : examReview ? (() => {
                const blankCount = examReview.questions.filter((q) => q.selectedOptionIndex === null).length;
                const wrongOnlyCount = examReview.questions.filter(
                  (q) => q.selectedOptionIndex !== null && !q.isCorrect
                ).length;

                return (
                <>
                  {/* Özet Skor Barı */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                      <span className="text-[11px] text-gray-500 block">Toplam Soru</span>
                      <span className="text-lg font-extrabold text-gray-900">{examReview.totalQuestions}</span>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                      <span className="text-[11px] text-emerald-700 block">Doğru</span>
                      <span className="text-lg font-extrabold text-emerald-700">{examReview.correctCount}</span>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-3">
                      <span className="text-[11px] text-rose-700 block">Yanlış</span>
                      <span className="text-lg font-extrabold text-rose-700">{wrongOnlyCount}</span>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <span className="text-[11px] text-amber-700 block">Boş</span>
                      <span className="text-lg font-extrabold text-amber-700">{blankCount}</span>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                      <span className="text-[11px] text-ui-primary block">Başarı Puanı</span>
                      <span className="text-lg font-extrabold text-ui-primary">
                        {examReview.score !== undefined && examReview.score !== null ? `%${examReview.score}` : "-"}
                      </span>
                    </div>
                  </div>

                  {/* Soru Bazlı Karşılaştırma */}
                  <div className="space-y-4">
                    {examReview.questions.map((q, idx) => {
                      const isBlank = q.selectedOptionIndex === null;
                      return (
                      <div
                        key={q.id}
                        className={`rounded-xl border p-4 space-y-2.5 ${
                          q.isCorrect
                            ? "border-emerald-200 bg-emerald-50/25"
                            : isBlank
                            ? "border-amber-200 bg-amber-50/30"
                            : "border-rose-200 bg-rose-50/25"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-xs sm:text-sm font-bold text-gray-900">
                            {idx + 1}. {q.questionText}
                          </p>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 border ${
                              q.isCorrect
                                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                : isBlank
                                ? "bg-amber-100 text-amber-800 border-amber-200"
                                : "bg-rose-100 text-rose-800 border-rose-200"
                            }`}
                          >
                            {q.isCorrect ? "✓ Doğru" : isBlank ? "— Boş" : "✕ Yanlış"}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const isCorrectOpt = optIdx === q.correctOptionIndex;
                            const isSelectedOpt = optIdx === q.selectedOptionIndex;
                            let optClass = "bg-white border-gray-200 text-gray-700";
                            if (isSelectedOpt && isCorrectOpt) {
                              optClass = "bg-emerald-100 border-emerald-400 text-emerald-950 font-semibold";
                            } else if (isSelectedOpt && !isCorrectOpt) {
                              optClass = "bg-rose-100 border-rose-400 text-rose-950 font-semibold";
                            } else if (isCorrectOpt) {
                              optClass = "bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold";
                            }

                            return (
                              <div
                                key={optIdx}
                                className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${optClass}`}
                              >
                                <span>{opt}</span>
                                <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-bold">
                                  {isSelectedOpt && (
                                    <span className={isCorrectOpt ? "text-emerald-800" : "text-rose-800"}>
                                      {isCorrectOpt ? "✓ Adayın Cevabı" : "✕ Adayın Cevabı"}
                                    </span>
                                  )}
                                  {!isSelectedOpt && isCorrectOpt && (
                                    <span className="text-emerald-700">✓ Doğru Cevap</span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </>
                );
              })() : null}
            </div>

            <div className="px-6 py-3 border-t border-gray-200 bg-slate-50 flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setReviewModalOpen(false)}>
                Kapat
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CandidateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <CandidateDetailContent params={params} />
    </Suspense>
  );
}
