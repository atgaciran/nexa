"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { Exam } from "@/types";

type ExamRow = Exam & {
  typeLabel: string;
  activeCount: number;
};

export default function AdminExamsPage() {
  const router = useRouter();
  const { exams, examAssignments } = useAuth();

  const rows: ExamRow[] = exams.map((e) => {
    const activeCount = examAssignments.filter((ea) => ea.examId === e.id).length;
    const typeLabel =
      e.type === "INGILIZCE"
        ? "İngilizce"
        : e.type === "TEKNIK"
        ? "Teknik"
        : "Karakter";
    return {
      ...e,
      typeLabel,
      activeCount,
    };
  });

  const columns: Column<ExamRow>[] = [
    {
      key: "createdAt",
      label: "Oluşturulma Tarihi",
      className: "w-[160px]",
    },
    {
      key: "typeLabel",
      label: "Tür",
      filterType: "select",
      filterOptions: [
        { value: "İngilizce", label: "İngilizce" },
        { value: "Teknik", label: "Teknik" },
        { value: "Karakter", label: "Karakter" },
      ],
    },
    {
      key: "questionCount",
      label: "Soru Sayısı",
      className: "text-center",
      render: (item) => <div className="text-center font-semibold">{item.questions?.length ?? item.questionCount}</div>,
    },
    {
      key: "activeCount",
      label: "Aktif Kişi Sayısı",
      className: "text-center",
      render: (item) => <div className="text-center font-semibold">{item.activeCount}</div>,
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Sınav Yönetimi">
        <CrudHeaderActions>
          <div className="flex items-center gap-2.5">
            <Button
              variant="export"
              size="sm"
              onClick={() => exportToCsv("Sinavlar_Listesi", rows)}
            >
              Dışa Aktar
            </Button>
            <Button
              variant="add"
              size="sm"
              onClick={() => router.push("/exams/new")}
            >
              Ekle
            </Button>
          </div>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        data={rows}
        columns={columns}
        hideExportBar
        striped
        actionsWidth="w-[125px]"
        exportFilename="Sinavlar_Listesi"
        renderActions={(row) => (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => router.push(`/exams/${row.id}`)}
              className="px-3.5 py-1 rounded border border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 text-[11px] font-medium transition-colors cursor-pointer"
            >
              Görüntüle
            </button>
          </div>
        )}
      />
    </div>
  );
}
