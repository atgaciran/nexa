"use client";

import React, { useRef, useState } from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";

export default function CandidateDashboardPage() {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { currentApplicant, examAssignments, interviews } = useAuth();

  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const myExams = examAssignments.filter(
    (e) => !currentApplicant || e.applicantId === currentApplicant.id
  );
  const myInterviews = interviews.filter(
    (i) => !currentApplicant || i.applicantId === currentApplicant.id
  );

  const hasCv = Boolean(uploadedFileName || currentApplicant?.cvFilePath);

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentApplicant) return;
    e.target.value = "";

    setIsUploadingCv(true);
    try {
      await api.uploadApplicantCv(currentApplicant.id, file);
      setUploadedFileName(file.name);
      toast.success("Özgeçmişiniz (CV) yüklendi ve analiz edildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "CV yüklenirken bir hata oluştu.");
    } finally {
      setIsUploadingCv(false);
    }
  };

  const handleCvDownload = async () => {
    if (!currentApplicant) return;
    setIsDownloadingCv(true);
    try {
      await api.downloadApplicantCv(
        currentApplicant.id,
        `${currentApplicant.firstName}_${currentApplicant.lastName}_CV.pdf`
      );
      toast.success("Özgeçmişiniz indirildi.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "CV dosyası indirilemedi.");
    } finally {
      setIsDownloadingCv(false);
    }
  };

  return (
    <div className="w-full px-4 pb-12">
      <main className="flex-1 flex flex-col items-center pt-10">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-center text-black">Aday Paneli</h1>
        <p className="text-base text-gray-800 mb-10 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>

        <div className="flex flex-wrap justify-center gap-6 w-full max-w-4xl">
          <HomepageCard
            icon="exam"
            count={myExams.length}
            label="Sınavlarım"
            description="Çözülmesi gereken sınavlar"
            statLabel="Toplam Sınav"
            href="/my-exams"
            actionLabel="İncele"
          />
          <HomepageCard
            icon="meeting"
            count={myInterviews.length}
            label="Toplantılarım"
            description="Toplantıya katılma"
            statLabel="Toplam Toplantı"
            href="/my-meetings"
            actionLabel="İncele"
          />
        </div>

        {/* Aday Özgeçmiş (CV) Yükleme Kartı */}
        {currentApplicant && (
          <div className="w-full max-w-2xl mt-8 bg-surface-card rounded-2xl border border-gray-200/90 p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-gray-900">Özgeçmiş (CV) Dosyam</h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    hasCv
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}
                >
                  {hasCv ? "✓ Yüklendi" : "Yüklenmedi"}
                </span>
              </div>
              <p className="text-xs text-gray-600">
                {uploadedFileName
                  ? `Son yüklenen dosya: ${uploadedFileName}`
                  : hasCv
                  ? "Özgeçmişiniz sistemde kayıtlı. Dilerseniz yeni bir PDF/görsel ile güncelleyebilirsiniz."
                  : "Değerlendirme süreciniz için güncel özgeçmişinizi PDF veya görsel formatında yükleyebilirsiniz."}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={(e) => void handleCvUpload(e)}
                className="hidden"
              />
              {hasCv && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloadingCv}
                  onClick={() => void handleCvDownload()}
                >
                  {isDownloadingCv ? "İndiriliyor..." : "İndir"}
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                disabled={isUploadingCv}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploadingCv ? "Yükleniyor..." : hasCv ? "CV Güncelle" : "CV Yükle"}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
