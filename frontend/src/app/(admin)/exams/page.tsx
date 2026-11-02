"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function AdminExamsPage() {
  const router = useRouter();
  const { exams, examAssignments, applicants, assignExamToApplicant } = useAuth();

  const [activeTab, setActiveTab] = useState<"exams" | "assignments">("exams");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?.id || "");
  const [selectedApplicantId, setSelectedApplicantId] = useState(applicants[0]?.id || "");

  const handleExportExams = () => {
    exportToCsv("Sinavlar_Listesi", exams);
  };

  const handleExportAssignments = () => {
    exportToCsv("Sinav_Atamalari_Listesi", examAssignments);
  };

  const handleAssignExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !selectedApplicantId) return;
    assignExamToApplicant(selectedExamId, selectedApplicantId);
    setIsAssignModalOpen(false);
    alert("Sınav adaya başarıyla atandı!");
  };

  const examColumns = [
    { key: "id", label: "ID" },
    { key: "title", label: "Sınav Başlığı" },
    { key: "type", label: "Sınav Türü" },
    { key: "questionCount", label: "Soru Sayısı" },
    { key: "durationMinutes", label: "Süre (Dk)" },
    { key: "passingScore", label: "Baraj (%)" },
  ];

  const examFilterConfig = [
    { name: "title", placeholder: "Başlık Ara..." },
    {
      name: "type",
      placeholder: "Tümü",
      options: [
        { label: "Karakter Analizi", value: "KARAKTER" },
        { label: "Teknik Sınav", value: "TEKNIK" },
        { label: "İngilizce Testi", value: "INGILIZCE" },
      ],
    },
  ];

  const assignmentColumns = [
    { key: "applicantName", label: "Aday Adı & Soyadı" },
    { key: "examTitle", label: "Sınav Başlığı" },
    { key: "examType", label: "Tür" },
    { key: "status", label: "Durum" },
    { key: "score", label: "Puan" },
    { key: "assignedAt", label: "Atanma Tarihi" },
  ];

  const assignmentFilterConfig = [
    { name: "applicantName", placeholder: "Aday Ara..." },
    { name: "examTitle", placeholder: "Sınav Ara..." },
    {
      name: "status",
      placeholder: "Tümü",
      options: [
        { label: "Cevap Bekliyor", value: "BEKLIYOR" },
        { label: "Tamamlandı", value: "TAMAMLANDI" },
        { label: "Devam Ediyor", value: "DEVAM_EDIYOR" },
      ],
    },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Sınav Yönetimi">
            <CrudHeaderActions>
              <div className="flex items-center gap-2">
                <Button
                  variant="export"
                  size="sm"
                  onClick={activeTab === "exams" ? handleExportExams : handleExportAssignments}
                >
                  Dışa Aktar
                </Button>
                <Button
                  variant="details"
                  size="sm"
                  onClick={() => setIsAssignModalOpen(true)}
                >
                  🎯 Adaya Sınav Ata
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => router.push("/exams/new")}
                >
                  + Ekle
                </Button>
              </div>
            </CrudHeaderActions>
          </CrudHeader>

          {/* Tab Selector */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                setActiveTab("exams");
                setFilters({});
              }}
              className={`px-4 py-2 rounded text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "exams"
                  ? "bg-white text-black shadow-sm border border-gray-300"
                  : "bg-gray-200 text-gray-600 hover:text-black"
              }`}
            >
              Tanımlı Sınavlar ({exams.length})
            </button>
            <button
              onClick={() => {
                setActiveTab("assignments");
                setFilters({});
              }}
              className={`px-4 py-2 rounded text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "assignments"
                  ? "bg-white text-black shadow-sm border border-gray-300"
                  : "bg-gray-200 text-gray-600 hover:text-black"
              }`}
            >
              Aday Sınav Atamaları ({examAssignments.length})
            </button>
          </div>

          {activeTab === "exams" ? (
            <CrudList
              columns={examColumns}
              data={exams}
              filters={filters}
              setFilters={setFilters}
              filterConfig={examFilterConfig}
              renderActions={(row) => (
                <Button
                  variant="details"
                  size="sm"
                  onClick={() => {
                    setSelectedExamId(row.id);
                    setIsAssignModalOpen(true);
                  }}
                  fullWidth
                >
                  Adaya Ata
                </Button>
              )}
            />
          ) : (
            <CrudList
              columns={assignmentColumns}
              data={examAssignments.map((a) => ({
                ...a,
                score: a.score !== undefined ? `${a.score} / 100` : "Girilmedi",
              }))}
              filters={filters}
              setFilters={setFilters}
              filterConfig={assignmentFilterConfig}
              renderActions={(row) => (
                <span className="text-xs text-gray-500 font-medium">
                  {row.status}
                </span>
              )}
            />
          )}
        </div>
      </div>

      {/* Sınav Atama Modalı */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="text-lg font-bold text-black">Adaya Sınav Ata</h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="text-gray-400 hover:text-black text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignExam} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Adayı Seçin *</label>
                <select
                  value={selectedApplicantId}
                  onChange={(e) => setSelectedApplicantId(e.target.value)}
                  className="w-full p-2 text-sm bg-white border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                >
                  {applicants.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.firstName} {a.lastName} ({a.appliedPosition})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Sınavı Seçin *</label>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-full p-2 text-sm bg-white border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                >
                  {exams.map((e) => (
                    <option key={e.id} value={e.id}>
                      [{e.type}] {e.title} ({e.questionCount} Soru)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                <Button
                  type="button"
                  variant="cancel"
                  size="sm"
                  onClick={() => setIsAssignModalOpen(false)}
                >
                  İptal
                </Button>
                <Button type="submit" variant="save" size="sm">
                  Sınavı Ata
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
