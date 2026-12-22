"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/buttons/Button";
import { DetailSkeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { Interview, InterviewRecording } from "@/types";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDurationLabel(seconds?: number): string {
  if (seconds === undefined || seconds === null) return "-";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const STATUS_META: Record<
  Interview["status"],
  { label: string; dot: string; pill: string }
> = {
  PLANLANDI: {
    label: "Planlandı",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-800 border-sky-200",
  },
  TAMAMLANDI: {
    label: "Tamamlandı",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  IPTAL: {
    label: "İptal Edildi",
    dot: "bg-rose-500",
    pill: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

function MeetingDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { interviews, applicants, updateInterviewStatus, currentRole, isHydrating } = useAuth();
  const toast = useToast();

  const listPath = currentRole === "TEKNIK_SORUMLU" ? "/tech-meetings" : "/meetings";
  const candidateBasePath = currentRole === "TEKNIK_SORUMLU" ? "/tech-candidate" : "/candidate";
  const interview = interviews.find((item) => item.id === resolvedParams.id);
  const applicant = interview
    ? applicants.find((a) => a.id === interview.applicantId)
    : undefined;

  const [notesInput, setNotesInput] = useState(interview?.notes || "");
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [recordings, setRecordings] = useState<InterviewRecording[]>([]);
  const [isLoadingRecordings, setIsLoadingRecordings] = useState(true);
  const [deletingRecordingId, setDeletingRecordingId] = useState<string | null>(null);

  useEffect(() => {
    if (interview) {
      setNotesInput(interview.notes || "");
    }
  }, [interview]);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingRecordings(true);
    void api
      .listInterviewRecordings(resolvedParams.id)
      .then((items) => {
        if (!cancelled) setRecordings(items);
      })
      .catch(() => {
        if (!cancelled) setRecordings([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRecordings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resolvedParams.id]);

  const handleDeleteRecording = async (recordingId: string) => {
    if (!window.confirm("Bu video kaydını silmek istediğinize emin misiniz?")) return;
    setDeletingRecordingId(recordingId);
    try {
      await api.deleteInterviewRecording(recordingId);
      setRecordings((prev) => prev.filter((item) => item.id !== recordingId));
      toast.success("Video kaydı silindi.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Video kaydı silinemedi.");
    } finally {
      setDeletingRecordingId(null);
    }
  };

  if (isHydrating && !interview) {
    return <DetailSkeleton />;
  }

  if (!interview) {
    return (
      <div className="p-8 text-center bg-surface-panel rounded-xl max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-lg font-bold text-black">Toplantı kaydı bulunamadı</h2>
        <Button variant="primary" size="sm" onClick={() => router.push(listPath)}>
          ← Toplantı Listesine Dön
        </Button>
      </div>
    );
  }

  const meta = STATUS_META[interview.status];
  const isJoinable = interview.status === "PLANLANDI";

  const evaluations = applicant?.evaluations ?? [];
  const adminEvals = evaluations.filter((e) => e.evaluatorRole === "ADMIN");
  const techEvals = evaluations.filter((e) => e.evaluatorRole === "TEKNIK_SORUMLU");

  const calcAvg = (list: typeof evaluations) => {
    if (list.length === 0) return null;
    const sum = list.reduce((acc, item) => acc + item.score, 0);
    return (sum / list.length).toFixed(1);
  };

  const overallAvg = calcAvg(evaluations);
  const adminAvg = calcAvg(adminEvals);
  const techAvg = calcAvg(techEvals);

  const handleSaveNotes = (e: React.FormEvent) => {
    e.preventDefault();
    updateInterviewStatus(interview.id, interview.status, notesInput.trim());
    setIsEditingNotes(false);
  };

  return (
    <div className="max-w-4xl mx-auto pt-2 pb-12 space-y-6">
      {/* Üst Başlık ve Durum */}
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
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Toplantı Detayları</h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${meta.pill}`}
              >
                <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {interview.scheduledDate} • {interview.scheduledTime}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isJoinable ? (
            <>
              <Link
                href={`/room/${interview.id}`}
                className="px-4 py-2 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-white text-xs font-semibold transition-colors"
              >
                Görüşmeye Katıl
              </Link>
              <button
                type="button"
                onClick={() => updateInterviewStatus(interview.id, "TAMAMLANDI", notesInput.trim())}
                title="Görüşmeyi Tamamlandı Olarak İşaretle"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-sm font-bold transition-colors cursor-pointer"
              >
                ✓
              </button>
              <button
                type="button"
                onClick={() => updateInterviewStatus(interview.id, "IPTAL", notesInput.trim())}
                title="Görüşmeyi İptal Et"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-bold transition-colors cursor-pointer"
              >
                ✕
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled
              title={
                interview.status === "TAMAMLANDI"
                  ? "Bu görüşme tamamlandığı için odaya tekrar girilemez"
                  : "Bu görüşme iptal edildiği için odaya girilemez"
              }
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-400 border border-gray-200 text-xs font-semibold cursor-not-allowed"
            >
              Odaya Katılım Kapalı
            </button>
          )}
        </div>
      </div>

      {/* Genel Toplantı Bilgileri Kartı */}
      <div className="bg-surface-panel rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-black">Görüşme Bilgileri</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-white rounded-lg p-3.5 border border-gray-200/80">
            <span className="text-gray-500 block mb-1">Aday</span>
            <Link
              href={`${candidateBasePath}/${interview.applicantId}`}
              className="font-bold text-ui-primary hover:underline text-sm"
            >
              {interview.applicantName}
            </Link>
            {interview.applicantEmail && (
              <span className="block text-gray-500 mt-0.5">{interview.applicantEmail}</span>
            )}
          </div>

          <div className="bg-white rounded-lg p-3.5 border border-gray-200/80">
            <span className="text-gray-500 block mb-1">Mülakatçı</span>
            <span className="font-bold text-gray-900 text-sm block">{interview.interviewerName}</span>
            <span className="text-gray-500 mt-0.5 block">
              {interview.interviewerRole === "ADMIN" ? "Admin / İK" : "Teknik Sorumlu"}
            </span>
          </div>

          <div className="bg-white rounded-lg p-3.5 border border-gray-200/80">
            <span className="text-gray-500 block mb-1">Tarih & Saat</span>
            <span className="font-semibold text-gray-900 text-sm">
              {interview.scheduledDate} — {interview.scheduledTime}
            </span>
          </div>

          <div className="bg-white rounded-lg p-3.5 border border-gray-200/80">
            <span className="text-gray-500 block mb-1">Görüşme Durumu</span>
            <span className="font-semibold text-gray-900 text-sm">{meta.label}</span>
          </div>
        </div>
      </div>

      {/* Toplantı Video Kayıtları */}
      <div className="bg-surface-panel rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-sm font-bold text-black">Toplantı Video Kayıtları</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Görüşme odasındaki &quot;Kaydı Başlat&quot; butonuyla kaydedilen mülakat videoları.
            </p>
          </div>
          {recordings.length > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-white border border-gray-200 text-xs font-semibold text-gray-700">
              {recordings.length} Kayıt
            </span>
          )}
        </div>

        {isLoadingRecordings ? (
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center text-xs text-gray-500">
            Video kayıtları yükleniyor...
          </div>
        ) : recordings.length === 0 ? (
          <div className="bg-white/80 rounded-xl border border-dashed border-gray-300 p-5 text-center text-xs text-gray-500">
            Bu toplantı için henüz kaydedilmiş video bulunmuyor.
          </div>
        ) : (
          <div className="space-y-4">
            {recordings.map((rec, idx) => (
              <div
                key={rec.id}
                className="bg-white rounded-xl border border-gray-200 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-ui-primary font-bold border border-blue-200">
                      Kayıt #{recordings.length - idx}
                    </span>
                    <span className="font-semibold text-gray-900">{rec.recordedByName}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-600">Süre: {formatDurationLabel(rec.durationSeconds)}</span>
                    <span className="text-gray-400">•</span>
                    <span className="text-gray-600">{formatFileSize(rec.fileSizeBytes)}</span>
                    {rec.createdAt && (
                      <>
                        <span className="text-gray-400">•</span>
                        <span className="text-gray-500">{rec.createdAt}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={api.getInterviewRecordingFileUrl(rec.id, true)}
                      download={rec.fileName}
                      className="px-3 py-1.5 rounded-lg bg-ui-primary hover:bg-ui-primary-hover text-white text-xs font-semibold transition-colors"
                    >
                      İndir
                    </a>
                    <button
                      type="button"
                      disabled={deletingRecordingId === rec.id}
                      onClick={() => void handleDeleteRecording(rec.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {deletingRecordingId === rec.id ? "Siliniyor..." : "Sil"}
                    </button>
                  </div>
                </div>
                <video
                  controls
                  preload="metadata"
                  src={api.getInterviewRecordingFileUrl(rec.id)}
                  className="w-full rounded-lg bg-black max-h-[420px]"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Toplantı Notları (Admin & Teknik Sorumlu) */}
      <div className="bg-surface-panel rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-black">Toplantı Notları</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Görüşme gündemi ve mülakat sırasında / sonrasında alınan değerlendirme notları.
            </p>
          </div>
          {!isEditingNotes && (
            <Button variant="outline" size="sm" onClick={() => setIsEditingNotes(true)}>
              Notları Düzenle
            </Button>
          )}
        </div>

        {isEditingNotes ? (
          <form onSubmit={handleSaveNotes} className="space-y-3">
            <textarea
              rows={5}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Toplantı notlarınızı buraya yazınız..."
              className="w-full p-3.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-xl text-gray-900 outline-none focus:border-ui-primary focus:ring-2 focus:ring-ui-primary/15"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="cancel"
                size="sm"
                onClick={() => {
                  setNotesInput(interview.notes || "");
                  setIsEditingNotes(false);
                }}
              >
                İptal
              </Button>
              <Button type="submit" variant="save" size="sm">
                Notları Kaydet
              </Button>
            </div>
          </form>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-xs sm:text-sm text-gray-800 whitespace-pre-wrap leading-relaxed min-h-[96px]">
            {interview.notes ? (
              interview.notes
            ) : (
              <span className="text-gray-400 italic">Bu toplantı için henüz not girilmemiş.</span>
            )}
          </div>
        )}
      </div>

      {/* Admin Ön Görüşme Notu */}
      {applicant && (
        <div className="bg-surface-panel rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-black">Admin Ön Görüşme Notu</h2>
            <Link
              href={`${candidateBasePath}/${applicant.id}`}
              className="text-xs font-semibold text-ui-primary hover:underline"
            >
              Aday Profiline Git →
            </Link>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-xs sm:text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
            {applicant.preInterviewNotes ? (
              applicant.preInterviewNotes
            ) : (
              <span className="text-gray-400 italic">Henüz ön görüşme notu eklenmemiş.</span>
            )}
          </div>
        </div>
      )}

      {/* Admin & Teknik Sorumlu Değerlendirmeleri + Ortalamalar */}
      <div className="bg-surface-panel rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-sm font-bold text-black">Değerlendirmeler ve Puan Ortalamaları</h2>
          <p className="text-xs text-gray-600 mt-0.5">
            Admin ve Teknik Sorumlu tarafından bu aday için girilen tüm puanlamalar ve yorumlar.
          </p>
        </div>

        {/* Ortalama Kartları */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 text-center">
            <span className="text-[11px] font-semibold text-gray-500 block">Genel Ortalama</span>
            <span className="text-xl font-extrabold text-ui-primary mt-1 block">
              {overallAvg !== null ? `${overallAvg} / 5` : "-"}
            </span>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 text-center">
            <span className="text-[11px] font-semibold text-gray-500 block">Admin Ortalaması</span>
            <span className="text-xl font-extrabold text-purple-700 mt-1 block">
              {adminAvg !== null ? `${adminAvg} / 5` : "-"}
            </span>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 text-center">
            <span className="text-[11px] font-semibold text-gray-500 block">Teknik Sorumlu Ort.</span>
            <span className="text-xl font-extrabold text-sky-700 mt-1 block">
              {techAvg !== null ? `${techAvg} / 5` : "-"}
            </span>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3.5 text-center">
            <span className="text-[11px] font-semibold text-gray-500 block">Değerlendirme Sayısı</span>
            <span className="text-xl font-extrabold text-gray-900 mt-1 block">
              {evaluations.length}
            </span>
          </div>
        </div>

        {/* Değerlendirme Listesi */}
        {evaluations.length > 0 ? (
          <div className="space-y-2.5">
            {evaluations.map((ev) => (
              <div
                key={ev.id}
                className="bg-white rounded-xl border border-gray-200 p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        ev.evaluatorRole === "ADMIN"
                          ? "bg-purple-50 text-purple-700 border-purple-200"
                          : "bg-sky-50 text-sky-700 border-sky-200"
                      }`}
                    >
                      {ev.evaluatorRole === "ADMIN" ? "Admin" : "Teknik Sorumlu"}
                    </span>
                    <span className="font-bold text-gray-900">{ev.evaluatedBy}</span>
                    <span className="text-gray-400">•</span>
                    <span className="font-semibold text-gray-700">{ev.criteriaTitle}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-gray-400">{ev.createdAt}</span>
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-ui-primary border border-blue-200 font-extrabold">
                      {ev.score} / {ev.maxScore}
                    </span>
                  </div>
                </div>
                {ev.comment && (
                  <p className="text-gray-700 leading-relaxed pt-1 border-t border-gray-100">
                    {ev.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white/80 rounded-xl border border-dashed border-gray-300 p-5 text-center text-xs text-gray-500">
            Bu aday için henüz değerlendirme veya yorum girilmemiş.
          </div>
        )}
      </div>
    </div>
  );
}

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <MeetingDetailContent params={params} />
    </Suspense>
  );
}
