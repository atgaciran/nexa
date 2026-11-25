"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { EvaluationCriteria } from "@/types";

type CriteriaRow = EvaluationCriteria & {
  categoryLabel: string;
};

export default function AdminEvaluationPage() {
  const router = useRouter();
  const { criteria, addCriteria } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"TEKNIK" | "GENEL" | "ILETISIM">("TEKNIK");
  const [maxScore, setMaxScore] = useState(25);
  const [description, setDescription] = useState("");

  const rows: CriteriaRow[] = criteria.map((c) => ({
    ...c,
    categoryLabel:
      c.category === "TEKNIK" ? "Teknik" : c.category === "GENEL" ? "Mülakat" : "İletişim",
  }));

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
  };

  const columns: Column<CriteriaRow>[] = [
    { key: "title", label: "Değerlendirme Başlığı" },
    {
      key: "categoryLabel",
      label: "Tür",
      filterType: "select",
      filterOptions: [
        { label: "Teknik", value: "Teknik" },
        { label: "Mülakat", value: "Mülakat" },
        { label: "İletişim", value: "İletişim" },
      ],
    },
    {
      key: "maxScore",
      label: "Max Puan",
      className: "text-center",
      render: (item) => <div className="text-center font-semibold">{item.maxScore}</div>,
    },
    { key: "description", label: "Açıklama" },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Değerlendirmeler Yönetimi">
        <CrudHeaderActions>
          <div className="flex items-center gap-2.5">
            <Button
              variant="export"
              size="sm"
              onClick={() => exportToCsv("Degerlendirme_Kriterleri", criteria)}
            >
              Dışa Aktar
            </Button>
            <Button variant="add" size="sm" onClick={() => setIsOpen(true)}>
              Ekle
            </Button>
          </div>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        columns={columns}
        data={rows}
        striped
        actionsWidth="w-[125px]"
        renderActions={(row) => (
          <div className="flex justify-center">
            <Button
              variant="details"
              size="sm"
              onClick={() => router.push(`/evaluation/${row.id}`)}
            >
              Görüntüle
            </Button>
          </div>
        )}
      />

      {/* Kriter Ekleme Modalı */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="text-base font-bold text-black">Yeni Değerlendirme Ekle</h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-black text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Başlık *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: SQL ve Veritabanı Mimarisi"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded outline-none focus:border-ui-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tür *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as "TEKNIK" | "GENEL" | "ILETISIM")}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded outline-none bg-white"
                  >
                    <option value="TEKNIK">Teknik</option>
                    <option value="GENEL">Mülakat</option>
                    <option value="ILETISIM">İletişim</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Max Puan *</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    required
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded outline-none focus:border-ui-primary"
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
                  placeholder="Değerlendirme açıklaması..."
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded outline-none focus:border-ui-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                <Button type="button" variant="danger" size="sm" onClick={() => setIsOpen(false)}>
                  İptal
                </Button>
                <Button type="submit" variant="save" size="sm">
                  Kaydet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
