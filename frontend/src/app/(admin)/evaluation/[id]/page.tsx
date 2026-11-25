"use client";

import React, { useState, use, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";
import { exportToCsv } from "@/utils/export";

function EvaluationDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { criteria, updateCriteria, deleteCriteria, currentRole } = useAuth();

  const listPath = currentRole === "TEKNIK_SORUMLU" ? "/tech-evaluation" : "/evaluation";
  const item = criteria.find((c) => c.id === resolvedParams.id);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(item?.title || "");
  const [category, setCategory] = useState<"TEKNIK" | "GENEL" | "ILETISIM">(item?.category || "TEKNIK");
  const [maxScore, setMaxScore] = useState(item?.maxScore || 25);
  const [description, setDescription] = useState(item?.description || "");

  if (!item) {
    return (
      <div className="p-8 text-center bg-surface-panel rounded-xl max-w-xl mx-auto mt-8 space-y-4">
        <h2 className="text-lg font-bold text-black">Değerlendirme kriteri bulunamadı</h2>
        <Button variant="primary" size="sm" onClick={() => router.push(listPath)}>
          ← Değerlendirmelere Dön
        </Button>
      </div>
    );
  }

  const categoryLabel =
    item.category === "TEKNIK" ? "Teknik" : item.category === "GENEL" ? "Mülakat" : "İletişim";

  const handleStartEdit = () => {
    setTitle(item.title);
    setCategory(item.category);
    setMaxScore(item.maxScore);
    setDescription(item.description);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    updateCriteria(item.id, {
      title: title.trim(),
      category,
      maxScore: Number(maxScore),
      description: description.trim(),
    });
    setIsEditing(false);
  };

  const handleDelete = () => {
    if (confirm(`"${item.title}" değerlendirme kriterini silmek istediğinize emin misiniz?`)) {
      deleteCriteria(item.id);
      router.push(listPath);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pt-2 pb-12 space-y-6">
      {/* Üst Başlık ve Aksiyonlar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(listPath)}
            className="p-1.5 text-black hover:bg-gray-100 rounded transition-colors cursor-pointer"
            aria-label="Geri Dön"
          >
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-black">Değerlendirme Detayları</h1>
        </div>

        {!isEditing && (
          <div className="flex items-center gap-2.5">
            <Button variant="save" size="sm" onClick={handleStartEdit}>
              Düzenle
            </Button>
            <Button
              variant="export"
              size="sm"
              onClick={() => exportToCsv(`Degerlendirme_${item.id}`, [item])}
            >
              Dışa Aktar
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              Sil
            </Button>
          </div>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="bg-surface-panel rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-black mb-1">Değerlendirme Başlığı *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-ui-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-black mb-1">Tür *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as "TEKNIK" | "GENEL" | "ILETISIM")}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-ui-primary"
              >
                <option value="TEKNIK">Teknik</option>
                <option value="GENEL">Mülakat</option>
                <option value="ILETISIM">İletişim</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-1">Maksimum Puan *</label>
              <input
                type="number"
                min={5}
                max={100}
                required
                value={maxScore}
                onChange={(e) => setMaxScore(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-ui-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-black mb-1">Açıklama</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded outline-none focus:border-ui-primary"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-300">
            <Button type="button" variant="danger" size="sm" onClick={() => setIsEditing(false)}>
              İptal
            </Button>
            <Button type="submit" variant="save" size="sm">
              Kaydet
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          {/* Başlık ve Açıklama Kartı (Mockup: evaluation_details.jpg) */}
          <div className="bg-surface-card rounded-md overflow-hidden border border-gray-200/80">
            <div className="py-3 px-4 border-b border-gray-200 text-center text-sm font-bold text-black">
              {item.title}
            </div>
            <div className="p-4 text-xs text-gray-800 space-y-3">
              <p>{item.description}</p>
              <div className="flex flex-wrap gap-4 pt-2 border-t border-gray-200 text-gray-600">
                <span>
                  Tür: <b className="text-black">{categoryLabel}</b>
                </span>
                <span>
                  Maksimum Puan: <b className="text-ui-primary">{item.maxScore} Puan</b>
                </span>
                <span>
                  Kriter ID: <b className="text-black">{item.id}</b>
                </span>
              </div>
            </div>
          </div>

          {/* Değerlendirme Ölçeği Önizleme Kartı */}
          <div className="bg-surface-card rounded-sm overflow-hidden border border-gray-200/80">
            <div className="bg-[#E5E5E5] px-4 py-2.5 text-xs font-bold text-black">
              Puanlama Ölçeği ({item.title})
            </div>
            <div className="px-6 py-5 flex items-center justify-between gap-4 text-xs font-bold text-black">
              <span>En Az</span>
              <div className="flex items-center gap-6 sm:gap-10">
                {[1, 2, 3, 4, 5].map((num) => (
                  <div key={num} className="flex flex-col items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full border border-gray-300 bg-white inline-block" />
                    <span>{num}</span>
                  </div>
                ))}
              </div>
              <span>En Çok</span>
            </div>
          </div>

          <div className="bg-surface-card rounded-sm overflow-hidden border border-gray-200/80">
            <div className="bg-[#E5E5E5] px-4 py-2.5 text-xs font-bold text-black">
              Değerlendirici Yorum Alanı
            </div>
            <div className="px-4 py-4 text-xs font-semibold text-gray-500">
              Cevap Kutusu (Aday detay ekranından değerlendirme eklerken doldurulur)
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EvaluationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-gray-500 min-h-[300px] flex items-center justify-center">
          Yükleniyor...
        </div>
      }
    >
      <EvaluationDetailContent params={params} />
    </Suspense>
  );
}
