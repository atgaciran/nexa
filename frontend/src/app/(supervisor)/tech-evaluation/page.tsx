"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function SupervisorEvaluationPage() {
  const router = useRouter();
  const { criteria, addCriteria } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isOpen, setIsOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"TEKNIK" | "GENEL" | "ILETISIM">("TEKNIK");
  const [description, setDescription] = useState("");

  const handleExport = () => {
    exportToCsv("Teknik_Kriterler", criteria);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addCriteria({
      title,
      category,
      maxScore: 5,
      description,
    });
    setIsOpen(false);
    setTitle("");
    setDescription("");
  };

  const CATEGORY_LABELS: Record<string, string> = {
    TEKNIK: "Teknik",
    GENEL: "Genel",
    ILETISIM: "İletişim",
  };

  const columns = [
    { key: "title", label: "Kriter Başlığı" },
    {
      key: "category",
      label: "Kategori",
      render: (row: { category: string }) => (
        <span className="text-xs font-medium text-gray-800">
          {CATEGORY_LABELS[row.category] || row.category}
        </span>
      ),
    },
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
    <div className="space-y-4">
      <CrudHeader title="Teknik Değerlendirme Kriterleri">
        <CrudHeaderActions>
          <div className="flex items-center gap-2.5">
            <Button variant="export" size="sm" onClick={handleExport}>
              Dışa Aktar
            </Button>
            <Button
              variant="add"
              size="sm"
              onClick={() => setIsOpen(true)}
            >
              Ekle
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
          <div className="flex justify-center">
            <Button
              variant="details"
              size="sm"
              onClick={() => router.push(`/tech-evaluation/${row.id}`)}
            >
              Görüntüle
            </Button>
          </div>
        )}
      />

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="text-lg font-bold text-black">Yeni Teknik Kriter Ekle</h3>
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
                  placeholder="Örn: Asenkron Programlama & asyncpg"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as "TEKNIK" | "GENEL" | "ILETISIM")}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c] bg-white"
                >
                  <option value="TEKNIK">Teknik</option>
                  <option value="GENEL">Genel</option>
                  <option value="ILETISIM">İletişim</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Açıklama</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Hangi yetenekler incelenecek..."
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
