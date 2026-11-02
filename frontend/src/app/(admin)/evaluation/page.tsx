"use client";

import React, { useState } from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function AdminEvaluationPage() {
  const { criteria, addCriteria } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isOpen, setIsOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"TEKNIK" | "GENEL" | "ILETISIM">("TEKNIK");
  const [maxScore, setMaxScore] = useState(25);
  const [description, setDescription] = useState("");

  const handleExport = () => {
    exportToCsv("Degerlendirme_Kriterleri", criteria);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addCriteria({
      title,
      category,
      maxScore: Number(maxScore),
      description,
    });
    setIsOpen(false);
    setTitle("");
    setDescription("");
    alert("Değerlendirme kriteri başarıyla eklendi!");
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "title", label: "Kriter Başlığı" },
    { key: "category", label: "Kategori" },
    { key: "maxScore", label: "Max Puan" },
    { key: "description", label: "Açıklama" },
  ];

  const filterConfig = [
    { name: "title", placeholder: "Başlık Ara..." },
    {
      name: "category",
      placeholder: "Tümü",
      options: [
        { label: "Teknik", value: "TEKNIK" },
        { label: "Genel", value: "GENEL" },
        { label: "İletişim", value: "ILETISIM" },
      ],
    },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Değerlendirme Kriterleri & Puan Skalası">
            <CrudHeaderActions>
              <div className="flex items-center gap-2">
                <Button variant="export" size="sm" onClick={handleExport}>
                  Dışa Aktar
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsOpen(true)}
                >
                  + Ekle
                </Button>
              </div>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={criteria}
            filters={filters}
            setFilters={setFilters}
            filterConfig={filterConfig}
            renderActions={(row) => (
              <span className="text-xs font-bold text-[#0d428c] bg-blue-50 px-2 py-1 rounded border border-blue-200">
                Max {row.maxScore} Puan
              </span>
            )}
          />
        </div>
      </div>

      {/* Kriter Ekleme Modalı */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="text-lg font-bold text-black">Yeni Değerlendirme Kriteri Ekle</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-black text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Kriter Başlığı *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: SQL ve Veritabanı Mimarisi"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Kategori *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c] bg-white"
                  >
                    <option value="TEKNIK">Teknik</option>
                    <option value="GENEL">Genel</option>
                    <option value="ILETISIM">İletişim</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Maksimum Puan (0-100) *</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    required
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Açıklama</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Adayın bu başlık altında değerlendirileceği yetkinlikler..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                <Button
                  type="button"
                  variant="cancel"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  İptal
                </Button>
                <Button type="submit" variant="save" size="sm">
                  Kriteri Kaydet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
