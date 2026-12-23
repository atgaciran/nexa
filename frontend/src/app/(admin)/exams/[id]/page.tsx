"use client";

import React, { useState, useEffect, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/buttons/Button";
import { DetailSkeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { exportToCsv } from "@/utils/export";
import { Exam, ExamQuestion } from "@/types";

function ExamDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const toast = useToast();
  const {
    exams,
    applicants,
    examAssignments,
    assignExamToApplicant,
    unassignExamFromApplicant,
    updateExam,
    deleteExam,
    isHydrating,
  } = useAuth();

  const listExam = exams.find((e) => e.id === resolvedParams.id);
  const [remoteExam, setRemoteExam] = useState<Exam | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // GET /api/v1/exams/{id} ile güncel soru listesini çek
  useEffect(() => {
    if (!resolvedParams.id) return;
    let cancelled = false;
    setIsLoadingDetail(true);
    void api.getExam(resolvedParams.id)
      .then((detail) => {
        if (!cancelled) setRemoteExam(detail);
      })
      .catch(() => {
        if (!cancelled) setRemoteExam(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resolvedParams.id]);

  const exam: Exam | undefined = remoteExam
    ? { ...(listExam ?? remoteExam), ...remoteExam, questions: remoteExam.questions ?? listExam?.questions }
    : listExam;

  // Dual-list search & selection states
  const [leftFirstName, setLeftFirstName] = useState("");
  const [leftLastName, setLeftLastName] = useState("");
  const [rightFirstName, setRightFirstName] = useState("");
  const [rightLastName, setRightLastName] = useState("");
  const [selectedToAssign, setSelectedToAssign] = useState<string[]>([]);
  const [selectedToUnassign, setSelectedToUnassign] = useState<string[]>([]);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(exam?.title || "");
  const [editDescription, setEditDescription] = useState(exam?.description || "");
  const [editQuestions, setEditQuestions] = useState<ExamQuestion[]>(
    exam?.questions || []
  );

  if ((isHydrating || isLoadingDetail) && !exam) {
    return <DetailSkeleton />;
  }

  if (!exam) {
    return (
      <div className="p-8 text-center bg-[#EFEFEF] rounded-xl max-w-xl mx-auto mt-8">
        <h2 className="text-lg font-bold text-black mb-3">Sınav bulunamadı</h2>
        <button
          onClick={() => router.push("/exams")}
          className="px-4 py-2 rounded bg-[#254e7a] text-white text-xs font-semibold cursor-pointer"
        >
          ← Sınav Listesine Dön
        </button>
      </div>
    );
  }

  const assignedApplicantIds = new Set(
    examAssignments.filter((ea) => ea.examId === exam.id).map((ea) => ea.applicantId)
  );
  const openApplicantIds = new Set(
    examAssignments.filter((ea) => ea.examId === exam.id && ea.status !== "TAMAMLANDI").map((ea) => ea.applicantId)
  );

  const unassignedApplicants = applicants.filter((a) => {
    if (assignedApplicantIds.has(a.id)) return false;
    const matchFirst = !leftFirstName || a.firstName.toLowerCase().includes(leftFirstName.toLowerCase());
    const matchLast = !leftLastName || a.lastName.toLowerCase().includes(leftLastName.toLowerCase());
    return matchFirst && matchLast;
  });

  const assignedApplicants = applicants.filter((a) => {
    if (!assignedApplicantIds.has(a.id)) return false;
    const matchFirst = !rightFirstName || a.firstName.toLowerCase().includes(rightFirstName.toLowerCase());
    const matchLast = !rightLastName || a.lastName.toLowerCase().includes(rightLastName.toLowerCase());
    return matchFirst && matchLast;
  });

  const toggleSelectLeft = (id: string) => {
    setSelectedToAssign((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectRight = (id: string) => {
    setSelectedToUnassign((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignSelected = async () => {
    if (selectedToAssign.length === 0) return;
    const ids = selectedToAssign;
    setSelectedToAssign([]);
    const results = await Promise.all(ids.map((appId) => assignExamToApplicant(exam.id, appId, { silent: true })));
    const count = results.filter(Boolean).length;
    if (count) toast.success(`${count} adaya sınav atandı.`);
  };

  const handleUnassignSelected = async () => {
    if (selectedToUnassign.length === 0) return;
    const ids = selectedToUnassign;
    setSelectedToUnassign([]);
    const results = await Promise.all(ids.map((appId) => unassignExamFromApplicant(exam.id, appId, { silent: true })));
    const count = results.filter(Boolean).length;
    if (count) toast.info(`${count} adayın açık sınav hakkı kaldırıldı.`);
  };

  const startEditing = () => {
    setEditTitle(exam.title);
    setEditDescription(exam.description);
    setEditQuestions(
      exam.questions && exam.questions.length > 0
        ? exam.questions.map((q) => ({ ...q, options: [...q.options] }))
        : [
            {
              id: `q-${Date.now()}`,
              text: "Örnek Soru",
              options: ["1. Seçenek", "2. Seçenek"],
              correctOptionIndex: 0,
            },
          ]
    );
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    updateExam(exam.id, {
      title: editTitle,
      description: editDescription,
      questions: editQuestions,
      questionCount: editQuestions.length,
    });
    setIsEditing(false);
  };

  const handleDeleteExam = () => {
    if (confirm(`"${exam.title}" sınavını silmek istediğinize emin misiniz?`)) {
      deleteExam(exam.id);
      router.push("/exams");
    }
  };

  const handleExportExam = () => {
    const rows = (exam.questions || []).map((q, idx) => ({
      SoruNo: idx + 1,
      Soru: q.text,
      Secenekler: q.options.join(" | "),
    }));
    if (rows.length > 0) {
      exportToCsv(`Sinav_${exam.id}`, rows);
    } else {
      exportToCsv(`Sinav_${exam.id}`, [exam]);
    }
  };

  const addEditQuestion = () => {
    setEditQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        text: "",
        options: ["1. Seçenek", "2. Seçenek"],
        correctOptionIndex: 0,
      },
    ]);
  };

  const removeEditQuestion = (qIdx: number) => {
    setEditQuestions((prev) => prev.filter((_, i) => i !== qIdx));
  };

  const addOptionToQuestion = (qIdx: number) => {
    setEditQuestions((prev) =>
      prev.map((q, i) =>
        i === qIdx ? { ...q, options: [...q.options, `${q.options.length + 1}. Seçenek`] } : q
      )
    );
  };

  const removeOptionFromQuestion = (qIdx: number, oIdx: number) => {
    setEditQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, idx) => idx !== oIdx);
        return {
          ...q,
          options: nextOptions,
          correctOptionIndex: Math.min(q.correctOptionIndex, nextOptions.length - 1),
        };
      })
    );
  };

  // DÜZENLEME GÖRÜNÜMÜ (Mockup: exams_details_edit.jpg)
  if (isEditing) {
    return (
      <div className="max-w-4xl mx-auto pt-2 pb-12 space-y-6">
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
          aria-label="Geri Dön"
        >
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        {/* Başlık ve Açıklama Kartı */}
        <div className="bg-[#F6F6F6] rounded-md overflow-hidden border border-gray-200/80">
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="Başlık"
              className="w-full text-center text-sm font-bold text-black bg-transparent outline-none"
            />
          </div>
          <div className="p-3">
            <input
              type="text"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Sınav Açıklaması"
              className="w-full text-xs text-gray-800 bg-transparent outline-none"
            />
          </div>
        </div>

        {/* Sorular */}
        <div className="space-y-5">
          {editQuestions.map((q, qIdx) => (
            <div key={q.id} className="bg-[#F6F6F6] rounded-sm overflow-hidden border border-gray-200/80">
              {/* Soru Başlığı */}
              <div className="bg-[#E5E5E5] px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-xs font-bold text-black">{qIdx + 1}.</span>
                  <input
                    type="text"
                    value={q.text}
                    onChange={(e) =>
                      setEditQuestions((prev) =>
                        prev.map((item, i) => (i === qIdx ? { ...item, text: e.target.value } : item))
                      )
                    }
                    placeholder="Soru metni..."
                    className="flex-1 text-xs font-bold text-black bg-transparent outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeEditQuestion(qIdx)}
                  className="text-red-600 hover:text-red-800 cursor-pointer p-1"
                  title="Soruyu Sil"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>

              {/* Seçenekler */}
              <div className="divide-y divide-gray-200">
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1">
                      <input
                        type="radio"
                        name={`edit-correct-${qIdx}`}
                        checked={q.correctOptionIndex === oIdx}
                        onChange={() =>
                          setEditQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx ? { ...item, correctOptionIndex: oIdx } : item
                            )
                          )
                        }
                        className="w-4 h-4 accent-[#254e7a] cursor-pointer"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setEditQuestions((prev) =>
                            prev.map((item, i) =>
                              i === qIdx
                                ? {
                                    ...item,
                                    options: item.options.map((o, idx) =>
                                      idx === oIdx ? e.target.value : o
                                    ),
                                  }
                                : item
                            )
                          )
                        }
                        className="flex-1 text-xs font-semibold text-gray-900 bg-transparent outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeOptionFromQuestion(qIdx, oIdx)}
                      className="text-black hover:text-red-600 font-bold text-sm px-1 cursor-pointer"
                      title="Seçeneği Sil"
                    >
                      ✕
                    </button>
                  </div>
                ))}

                {/* Seçenek ekle */}
                <button
                  type="button"
                  onClick={() => addOptionToQuestion(qIdx)}
                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-black hover:bg-gray-200/60 flex items-center gap-3 cursor-pointer"
                >
                  <span className="text-base leading-none">+</span>
                  <span>Seçenek ekle</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Soru Ekle Butonu */}
        <div>
          <button
            type="button"
            onClick={addEditQuestion}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#EBEBEB] hover:bg-gray-200 text-xs font-bold text-black transition-colors cursor-pointer"
          >
            <span className="text-base leading-none">+</span>
            <span>Soru Ekle</span>
          </button>
        </div>

        {/* Alt Aksiyon Butonları */}
        <div className="flex justify-end gap-3 pt-6">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-7 py-2 rounded bg-[#B30000] hover:bg-[#910000] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={handleSaveEdit}
            className="px-7 py-2 rounded bg-[#6A9970] hover:bg-[#56825B] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Kaydet
          </button>
        </div>
      </div>
    );
  }

  // DETAY VE ADAYA SINAV ATAMA GÖRÜNÜMÜ (Mockup: exams_details.jpg)
  return (
    <div className="max-w-4xl mx-auto pt-2 pb-12 space-y-8">
      {/* BÖLÜM 1: SINAVI ADAYA ATA */}
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/exams")}
            className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-xl font-bold text-black">Sınavı Adaya Ata</h1>
        </div>

        {/* Dual-List Transfer Kutusu */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_56px_1fr] items-center gap-4">
          {/* Sol Kutu: Atanabilecek Adaylar */}
          <div className="bg-[#F6F6F6] rounded-md border border-gray-200 overflow-hidden flex flex-col h-[270px]">
            <div className="bg-[#D9D9D9] px-3 py-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-gray-800 mb-0.5">İsim</label>
                <input
                  type="text"
                  value={leftFirstName}
                  onChange={(e) => setLeftFirstName(e.target.value)}
                  className="w-full px-2 py-0.5 text-xs bg-[#EFEFEF] border border-gray-600/70 rounded-xs outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-800 mb-0.5">Soyisim</label>
                <input
                  type="text"
                  value={leftLastName}
                  onChange={(e) => setLeftLastName(e.target.value)}
                  className="w-full px-2 py-0.5 text-xs bg-[#EFEFEF] border border-gray-600/70 rounded-xs outline-none focus:bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
              {unassignedApplicants.length > 0 ? (
                unassignedApplicants.map((app) => {
                  const checked = selectedToAssign.includes(app.id);
                  return (
                    <label
                      key={app.id}
                      className={`flex items-center gap-2.5 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                        checked ? "bg-blue-50" : "hover:bg-gray-200/50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectLeft(app.id)}
                        className="w-4 h-4 rounded-full accent-[#254e7a] cursor-pointer"
                      />
                      <span className="text-xs text-gray-900 font-medium">
                        {app.firstName} {app.lastName}
                      </span>
                    </label>
                  );
                })
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-gray-400 italic">
                  Atanabilecek aday kalmadı.
                </div>
              )}
            </div>

            <div className="py-2.5 border-t border-gray-200/80 text-center bg-[#F6F6F6]">
              <button
                type="button"
                onClick={handleAssignSelected}
                disabled={selectedToAssign.length === 0}
                className="text-xs font-bold text-black hover:text-[#254e7a] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Kişiye Sınav Ata {selectedToAssign.length > 0 ? `(${selectedToAssign.length})` : ""}
              </button>
            </div>
          </div>

          {/* Orta Çift Yönlü Ok İkonu */}
          <div className="flex items-center justify-center text-[#254e7a]">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>

          {/* Sağ Kutu: Sınava Atanmış Adaylar */}
          <div className="bg-[#F6F6F6] rounded-md border border-gray-200 overflow-hidden flex flex-col h-[270px]">
            <div className="bg-[#D9D9D9] px-3 py-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-gray-800 mb-0.5">İsim</label>
                <input
                  type="text"
                  value={rightFirstName}
                  onChange={(e) => setRightFirstName(e.target.value)}
                  className="w-full px-2 py-0.5 text-xs bg-[#EFEFEF] border border-gray-600/70 rounded-xs outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-800 mb-0.5">Soyisim</label>
                <input
                  type="text"
                  value={rightLastName}
                  onChange={(e) => setRightLastName(e.target.value)}
                  className="w-full px-2 py-0.5 text-xs bg-[#EFEFEF] border border-gray-600/70 rounded-xs outline-none focus:bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
              {assignedApplicants.length > 0 ? (
                assignedApplicants.map((app) => {
                  const hasOpenAttempt = openApplicantIds.has(app.id);
                  const checked = hasOpenAttempt && selectedToUnassign.includes(app.id);
                  return (
                    <label
                      key={app.id}
                      title={!hasOpenAttempt ? "Tamamlanan sınav ataması kaldırılamaz" : undefined}
                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded transition-colors ${
                        !hasOpenAttempt
                          ? "opacity-75 cursor-default"
                          : checked
                          ? "bg-red-50 cursor-pointer"
                          : "hover:bg-gray-200/50 cursor-pointer"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          disabled={!hasOpenAttempt}
                          checked={checked}
                          onChange={() => {
                            if (hasOpenAttempt) toggleSelectRight(app.id);
                          }}
                          className="w-4 h-4 rounded-full accent-[#B30000] cursor-pointer disabled:cursor-not-allowed"
                        />
                        <span className="text-xs text-gray-900 font-medium truncate">
                          {app.firstName} {app.lastName}
                        </span>
                      </span>
                      {!hasOpenAttempt && (
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                          Tamamlandı
                        </span>
                      )}
                    </label>
                  );
                })
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-gray-400 italic">
                  Henüz bu sınava atanmış aday yok.
                </div>
              )}
            </div>

            <div className="py-2.5 border-t border-gray-200/80 text-center bg-[#F6F6F6]">
              <button
                type="button"
                onClick={handleUnassignSelected}
                disabled={selectedToUnassign.length === 0}
                className="text-xs font-bold text-black hover:text-[#B30000] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Atamayı Kaldır {selectedToUnassign.length > 0 ? `(${selectedToUnassign.length})` : ""}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ayırıcı Çizgi */}
      <hr className="border-gray-300" />

      {/* BÖLÜM 2: SINAV DETAYLARI */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-black">Sınav Detayları</h2>
          <div className="flex items-center gap-2.5">
            <Button variant="save" size="sm" onClick={startEditing}>
              Düzenle
            </Button>
            <Button variant="export" size="sm" onClick={handleExportExam}>
              Dışa Aktar
            </Button>
            <Button variant="danger" size="sm" onClick={handleDeleteExam}>
              Sil
            </Button>
          </div>
        </div>

        {/* Sınav Başlık ve Açıklama */}
        <div className="bg-[#F6F6F6] rounded-md overflow-hidden border border-gray-200/70">
          <div className="py-3 px-4 border-b border-gray-200 text-center text-sm font-bold text-black">
            {exam.title}
          </div>
          <div className="py-3 px-4 text-xs text-gray-800">
            {exam.description}
          </div>
        </div>

        {/* Sorular Önizlemesi */}
        <div className="space-y-4">
          {exam.questions && exam.questions.length > 0 ? (
            exam.questions.map((q, qIdx) => (
              <div key={q.id} className="bg-[#F6F6F6] rounded-sm overflow-hidden border border-gray-200/70">
                <div className="bg-[#E5E5E5] px-4 py-3 text-xs font-bold text-black">
                  {qIdx + 1}. {q.text}
                </div>
                <div className="divide-y divide-gray-200">
                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="px-4 py-2.5 flex items-center gap-3 text-xs font-semibold text-gray-900">
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          q.correctOptionIndex === oIdx
                            ? "border-[#254e7a] bg-[#254e7a]/15"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {q.correctOptionIndex === oIdx && (
                          <span className="w-2 h-2 rounded-full bg-[#254e7a]" />
                        )}
                      </span>
                      <span>{opt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-gray-500 bg-[#F6F6F6] rounded">
              Bu sınava henüz soru eklenmemiş. Düzenle butonuna tıklayarak soru ekleyebilirsiniz.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <ExamDetailContent params={params} />
    </Suspense>
  );
}
