"use client";

import React, { useCallback, useEffect, useRef, useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/buttons/Button";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

interface SolveQuestion {
  id: string;
  text: string;
  options: string[];
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function CandidateSolveExamContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const toast = useToast();
  const { examAssignments, completeExam, isHydrating } = useAuth();

  const assignment = examAssignments.find((a) => a.id === resolvedParams.id);

  const [currentPage, setCurrentPage] = useState(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [remoteQuestions, setRemoteQuestions] = useState<SolveQuestion[] | null>(null);
  const [durationMinutes, setDurationMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const autoSubmittedRef = useRef(false);

  const assignmentId = assignment?.id;
  const answersStorageKey = assignmentId ? `nexa_exam_answers_${assignmentId}` : null;

  // Daha önce işaretlenen cevapları (refresh sonrası) geri yükle
  useEffect(() => {
    if (!answersStorageKey) return;
    try {
      const saved = window.localStorage.getItem(answersStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setAnswers(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [answersStorageKey]);

  // İşaretlenen cevapları anlık sakla
  useEffect(() => {
    if (!answersStorageKey || isSaved) return;
    try {
      window.localStorage.setItem(answersStorageKey, JSON.stringify(answers));
    } catch {
      // ignore storage errors
    }
  }, [answers, answersStorageKey, isSaved]);

  useEffect(() => {
    if (!assignmentId || isSaved) return;
    let cancelled = false;
    setLoadError(null);
    void api.getExamForSolving(assignmentId)
      .then((result) => {
        if (cancelled) return;
        setRemoteQuestions(result.questions.map((question) => ({
          id: question.id,
          text: question.questionText,
          options: question.options,
        })));
        const mins = result.exam?.durationMinutes;
        if (typeof mins === "number" && mins > 0) {
          setDurationMinutes(mins);
        }
        if (typeof result.remainingSeconds === "number") {
          setRemainingSeconds(Math.max(0, result.remainingSeconds));
        } else if (typeof mins === "number" && mins > 0) {
          setRemainingSeconds(mins * 60);
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "Sınav soruları yüklenemedi.");
      });
    return () => {
      cancelled = true;
    };
  }, [assignmentId, isSaved]);

  const submitCurrentExam = useCallback(
    async (autoSubmitted = false) => {
      if (!assignmentId || isSaved || isSubmitting) return;
      setIsSubmitting(true);
      try {
        const result = await api.submitExam(assignmentId, answersRef.current);
        completeExam(assignmentId, result.score ?? 0);
        try {
          if (answersStorageKey) window.localStorage.removeItem(answersStorageKey);
        } catch {
          // ignore storage errors
        }
        toast.success(
          autoSubmitted
            ? "Süre doldu, cevaplarınız otomatik olarak kaydedildi."
            : "Sınav cevaplarınız kaydedildi ve puanlandı."
        );
        setIsSaved(true);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Sınav gönderilemedi.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [answersStorageKey, assignmentId, completeExam, isSaved, isSubmitting, toast]
  );

  // Canlı geri sayım sayacı
  useEffect(() => {
    if (remainingSeconds === null || isSaved || loadError) return;
    if (remainingSeconds <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void submitCurrentExam(true);
      }
      return;
    }
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [remainingSeconds, isSaved, loadError, submitCurrentExam]);

  if (isHydrating && !assignment) {
    return (
      <div className="max-w-3xl mx-auto mt-8 px-4 space-y-4">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={4} />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="p-8 text-center bg-white rounded shadow max-w-xl mx-auto mt-8">
        <h2 className="text-lg font-bold text-black mb-2">Sınav kaydı bulunamadı</h2>
        <Button variant="secondary" size="sm" onClick={() => router.push("/my-exams")}>
          ← Sınavlarıma Dön
        </Button>
      </div>
    );
  }

  if (loadError && !isSaved) {
    return (
      <div className="p-8 text-center bg-white rounded shadow max-w-xl mx-auto mt-8 space-y-3">
        <h2 className="text-lg font-bold text-red-700">Sınav yüklenemedi</h2>
        <p className="text-sm text-gray-600">{loadError}</p>
        <Button variant="secondary" size="sm" onClick={() => router.push("/my-exams")}>
          ← Sınavlarıma Dön
        </Button>
      </div>
    );
  }

  if (remoteQuestions === null) {
    return (
      <div className="max-w-3xl mx-auto mt-8 px-4 space-y-4">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={4} />
      </div>
    );
  }

  const questions = remoteQuestions;
  const totalQuestions = questions.length;
  const currentQ = questions[currentPage - 1];

  if (totalQuestions === 0 || !currentQ) {
    return (
      <div className="p-8 text-center bg-white rounded shadow max-w-xl mx-auto mt-8 space-y-3">
        <h2 className="text-lg font-bold text-black">Bu sınavda henüz soru bulunmuyor</h2>
        <Button variant="secondary" size="sm" onClick={() => router.push("/my-exams")}>
          ← Sınavlarıma Dön
        </Button>
      </div>
    );
  }

  const currentQKey = String(currentQ.id);
  const currentSelected = answers[currentQKey];
  const answeredCount = Object.keys(answers).length;
  const blankCount = totalQuestions - answeredCount;

  const handleToggleOption = (optIndex: number) => {
    setAnswers((prev) => {
      if (prev[currentQKey] === optIndex) {
        const next = { ...prev };
        delete next[currentQKey];
        return next;
      }
      return {
        ...prev,
        [currentQKey]: optIndex,
      };
    });
  };

  const handleClearCurrentAnswer = () => {
    setAnswers((prev) => {
      if (!(currentQKey in prev)) return prev;
      const next = { ...prev };
      delete next[currentQKey];
      return next;
    });
  };

  const handleSave = async () => {
    if (blankCount > 0) {
      const ok = window.confirm(
        `${blankCount} soru boş bırakıldı. Sınavı bu şekilde tamamlamak istediğinize emin misiniz?`
      );
      if (!ok) return;
    }
    await submitCurrentExam(false);
  };

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isWarningTime = remainingSeconds !== null && remainingSeconds > 60 && remainingSeconds <= 300;

  return (
    <main className="flex-1 p-6">
      {/* Geri Butonu, Başlık ve Canlı Süre */}
      <div className="w-full max-w-3xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-200 rounded text-gray-700 cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-black">Sınav Çözümü</h1>
        </div>

        {!isSaved && remainingSeconds !== null && (
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-sm font-bold tabular-nums ${
              isLowTime
                ? "bg-rose-50 text-rose-700 border-rose-300 animate-pulse"
                : isWarningTime
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-blue-50 text-[#0d428c] border-blue-200"
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Kalan Süre:</span>
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>
        )}
      </div>

      <div className="max-w-3xl mx-auto">
        {/* Sınav Bilgi Kartı */}
        <div className="bg-white rounded shadow p-6 mb-6 border border-gray-200">
          <div className="text-center text-xl font-semibold mb-2 text-black">
            {assignment.examTitle}
          </div>
          <div className="text-center text-gray-600 text-sm">
            {assignment.examType} Değerlendirmesi • Toplam {totalQuestions} Soru
            {durationMinutes ? ` • ${durationMinutes} dk` : ""}
          </div>
        </div>

        {isSaved ? (
          <div className="bg-white rounded shadow p-8 text-center border border-gray-200 space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 text-2xl font-bold flex items-center justify-center mx-auto">
              ✓
            </div>
            <h2 className="text-xl font-bold text-black">Cevaplarınız Başarıyla Kaydedildi!</h2>
            <p className="text-sm text-gray-600">
              Sınav sonucunuz sisteme işlendi. Değerlendirme sürecini profilinizden takip edebilirsiniz.
            </p>
            <Button variant="primary" size="sm" onClick={() => router.push("/my-exams")}>
              Sınav Listesine Dön
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded shadow p-6 mb-6 border border-gray-200 flex flex-col h-[520px]">
            {/* Soru ve Şıklar (sabit yüksekliğin üst esnek alanı) */}
            <div className="flex-1 overflow-y-auto pr-1">
              <div className="mb-4 font-semibold text-black">
                {currentPage}. Soru:
              </div>

              <p className="text-sm text-gray-800 font-medium mb-4">{currentQ.text}</p>

              <div className="space-y-2 pb-2">
                {currentQ.options.map((opt, optIdx) => {
                  const isSelected = currentSelected === optIdx;
                  return (
                    <button
                      type="button"
                      key={optIdx}
                      onClick={() => handleToggleOption(optIdx)}
                      aria-pressed={isSelected}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded border text-sm cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-50 border-blue-500 font-semibold text-blue-900"
                          : "bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-800"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? "border-[#0d428c] bg-[#0d428c]" : "border-gray-400 bg-white"
                        }`}
                      >
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Altta Sabit Navigasyon & Tamamlama Çubuğu */}
            <div className="mt-auto pt-4 border-t border-gray-200 shrink-0 space-y-4 bg-white">
              <div className="flex justify-between items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => prev - 1)}
                >
                  Önceki
                </Button>

                <div className="flex flex-wrap justify-center gap-2">
                  {Array.from({ length: totalQuestions }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      className={`w-8 h-8 rounded border text-sm cursor-pointer ${
                        pageNum === currentPage
                          ? "bg-gray-800 text-white font-bold"
                          : answers[String(questions[pageNum - 1].id)] !== undefined
                          ? "bg-blue-100 text-blue-800 border-blue-300"
                          : "bg-white text-gray-800 border-gray-300"
                      }`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      handleClearCurrentAnswer();
                      if (currentPage < totalQuestions) {
                        setCurrentPage((prev) => prev + 1);
                      }
                    }}
                  >
                    Boş Bırak
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage === totalQuestions}
                    onClick={() => setCurrentPage((prev) => prev + 1)}
                  >
                    Sonraki
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                <span className="text-xs text-gray-600">
                  Cevaplanan: <strong>{answeredCount}</strong> / {totalQuestions}
                  {blankCount > 0 ? ` • Boş: ${blankCount}` : ""}
                </span>
                <Button
                  variant="save"
                  size="sm"
                  onClick={() => void handleSave()}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Kaydediliyor..." : "Sınavı Tamamla & Kaydet"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CandidateSolveExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <CandidateSolveExamContent params={params} />
    </Suspense>
  );
}

