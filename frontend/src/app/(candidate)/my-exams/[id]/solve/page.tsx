"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";
import { api, isRemoteApiEnabled } from "@/lib/api";

const sampleQuestions = [
  {
    id: "1",
    text: "İlişkisel veritabanlarında (RDBMS) birincil anahtar (Primary Key) ile ilgili hangisi doğrudur?",
    options: [
      "Tekil (unique) olmalıdır ve NULL değer alamaz.",
      "Tabloda birden çok birincil anahtar bulunabilir.",
      "Sadece metin (VARCHAR) tipinde sütunlara uygulanabilir.",
      "Foreign Key kısıtlaması olan tablolarda kullanılamaz.",
    ],
    correctOption: 0,
  },
  {
    id: "2",
    text: "Next.js Route Group yapısında klasör isimleri parantez içine yazıldığında (ör: (admin)) ne olur?",
    options: [
      "URL linkine klasör adı dahil edilmez, rota yolunu temiz tutar.",
      "Sayfa derlenmez ve hata verir.",
      "Sadece sunucu tarafında çalışır.",
      "Klasör içindeki tüm dosyalar public klasörüne kopyalanır.",
    ],
    correctOption: 0,
  },
  {
    id: "3",
    text: "Büyük veri setlerinde sorgu performansını artırmak için öncelikle hangisi yapılmalıdır?",
    options: [
      "Sık filtrelenen ve JOIN yapılan sütunlara indeks (Index) eklenmeli.",
      "Tüm veritabanı logları silinmeli.",
      "Foreign key kontrolleri tamamen kapatılmalı.",
      "Tablo sütunları silinmeli.",
    ],
    correctOption: 0,
  },
  {
    id: "4",
    text: "Bir yazılım geliştirme sürecinde ekip içi iletişim ve kod kalitesi için hangisi en uygundur?",
    options: [
      "Kod gözden geçirme (Code Review) ve açık teknik iletişim süreçlerini benimsemek.",
      "Hataları gizlemek ve dokümantasyon tutmamak.",
      "Herhangi bir sürüm kontrol sistemi (Git) kullanmamak.",
      "Sadece tek başına çalışmak.",
    ],
    correctOption: 0,
  },
];

function CandidateSolveExamContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { examAssignments, completeExam } = useAuth();

  const assignment = examAssignments.find((a) => a.id === resolvedParams.id);

  const [currentPage, setCurrentPage] = useState(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isSaved, setIsSaved] = useState(false);
  const [remoteQuestions, setRemoteQuestions] = useState<typeof sampleQuestions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isRemoteApiEnabled || !assignment) return;
    let cancelled = false;
    setLoadError(null);
    void api.getExamForSolving(assignment.id)
      .then((result) => {
        if (cancelled) return;
        setRemoteQuestions(result.questions.map((question) => ({
          id: question.id,
          text: question.questionText,
          options: question.options,
          correctOption: -1,
        })));
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error instanceof Error ? error.message : "Sınav soruları yüklenemedi.");
      });
    return () => {
      cancelled = true;
    };
  }, [assignment]);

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

  if (isRemoteApiEnabled && loadError) {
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

  if (isRemoteApiEnabled && remoteQuestions === null) {
    return (
      <div className="p-8 text-center bg-white rounded shadow max-w-xl mx-auto mt-8 text-sm text-gray-600">
        Sınav soruları yükleniyor...
      </div>
    );
  }

  const questions = isRemoteApiEnabled ? (remoteQuestions ?? []) : sampleQuestions;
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

  const handleSelectOption = (optIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [String(currentQ.id)]: optIndex,
    }));
  };

  const handleSave = async () => {
    if (isRemoteApiEnabled) {
      try {
        const result = await api.submitExam(assignment.id, answers);
        completeExam(assignment.id, result.score ?? 0);
        setIsSaved(true);
      } catch (error) {
        console.error(error);
      }
      return;
    }
    let correctCount = 0;
    questions.forEach((q) => {
      if (answers[String(q.id)] === q.correctOption) {
        correctCount++;
      }
    });

    const score = Math.round((correctCount / totalQuestions) * 100);
    completeExam(assignment.id, score);
    setIsSaved(true);
  };

  return (
    <main className="flex-1 p-6">
      {/* Geri Butonu ve Başlık */}
      <div className="w-full max-w-3xl mx-auto mb-6">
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
      </div>

      <div className="max-w-3xl mx-auto">
        {/* Sınav Bilgi Kartı */}
        <div className="bg-white rounded shadow p-6 mb-6 border border-gray-200">
          <div className="text-center text-xl font-semibold mb-2 text-black">
            {assignment.examTitle}
          </div>
          <div className="text-center text-gray-600 text-sm">
            {assignment.examType} Değerlendirmesi • Toplam {totalQuestions} Soru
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
          <div className="bg-white rounded shadow p-6 mb-6 border border-gray-200">
            <div className="mb-4 font-semibold text-black">
              {currentPage}. Soru:
            </div>

            <div className="mb-6">
              <p className="text-sm text-gray-800 font-medium mb-4">{currentQ.text}</p>

              <div className="space-y-2">
                {currentQ.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className={`flex items-center gap-3 p-3 rounded border text-sm cursor-pointer transition-colors ${
                      answers[String(currentQ.id)] === optIdx
                        ? "bg-blue-50 border-blue-500 font-semibold text-blue-900"
                        : "bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-800"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQ.id}`}
                      checked={answers[String(currentQ.id)] === optIdx}
                      onChange={() => handleSelectOption(optIdx)}
                      className="accent-[#0d428c] cursor-pointer"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Pagination & Nav Butonları */}
            <div className="flex justify-between items-center pt-4 border-t border-gray-200">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                Önceki
              </Button>

              <div className="flex gap-2">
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

              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage === totalQuestions}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                Sonraki
              </Button>
            </div>

            <div className="flex justify-end mt-6">
              <Button
                variant="save"
                size="sm"
                onClick={handleSave}
                disabled={Object.keys(answers).length < totalQuestions}
              >
                Sınavı Tamamla & Kaydet
              </Button>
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

