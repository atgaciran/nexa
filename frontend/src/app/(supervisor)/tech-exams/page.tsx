"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { ExamAssignment } from "@/types";

type TechExamRow = ExamAssignment & {
  typeLabel: string;
  statusLabel: string;
  scoreLabel: string;
};

const TYPE_LABELS: Record<string, string> = {
  TEKNIK: "Teknik",
  INGILIZCE: "İngilizce",
  KARAKTER: "Karakter Analizi",
};

const STATUS_LABELS: Record<string, string> = {
  BEKLIYOR: "Bekliyor",
  DEVAM_EDIYOR: "Devam Ediyor",
  TAMAMLANDI: "Tamamlandı",
};

export default function SupervisorExamsPage() {
  const router = useRouter();
  const { examAssignments } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const rows: TechExamRow[] = examAssignments.map((a) => ({
    ...a,
    typeLabel: TYPE_LABELS[a.examType] || a.examType,
    statusLabel: STATUS_LABELS[a.status] || a.status,
    scoreLabel: a.score !== undefined ? `%${a.score}` : "-",
  }));

  const handleExport = () => {
    exportToCsv("Teknik_Sinav_Sonuclari", examAssignments);
  };

  const columns: Column<TechExamRow>[] = [
    { key: "assignedAt", label: "Atanma Tarihi", filterType: "dateRange", className: "w-[155px]" },
    { key: "applicantName", label: "Aday" },
    { key: "examTitle", label: "Sınav Başlığı" },
    {
      key: "typeLabel",
      label: "Tür",
      filterType: "select",
      filterOptions: [
        { value: "Teknik", label: "Teknik" },
        { value: "İngilizce", label: "İngilizce" },
        { value: "Karakter Analizi", label: "Karakter Analizi" },
      ],
    },
    {
      key: "statusLabel",
      label: "Durum",
      filterType: "select",
      filterOptions: [
        { value: "Bekliyor", label: "Bekliyor" },
        { value: "Devam Ediyor", label: "Devam Ediyor" },
        { value: "Tamamlandı", label: "Tamamlandı" },
      ],
      render: (row) => (
        <span
          className={`text-xs font-medium ${
            row.status === "TAMAMLANDI"
              ? "text-emerald-700"
              : row.status === "DEVAM_EDIYOR"
              ? "text-amber-700"
              : "text-gray-700"
          }`}
        >
          {row.statusLabel}
        </span>
      ),
    },
    { key: "scoreLabel", label: "Puan" },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Teknik Sınavlar & Soru İnceleme">
        <CrudHeaderActions>
          <Button variant="export" size="sm" onClick={handleExport}>
            Dışa Aktar
          </Button>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        columns={columns}
        data={rows}
        filters={filters}
        setFilters={setFilters}
        hideExportBar
        striped
        actionsWidth="w-[130px]"
        renderActions={(row) => (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => router.push(`/tech-candidate/${row.applicantId}`)}
              className="px-3 py-1 rounded border border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Görüntüle
            </button>
          </div>
        )}
      />
    </div>
  );
}
