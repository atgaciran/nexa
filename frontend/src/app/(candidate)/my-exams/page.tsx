"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { ExamAssignment } from "@/types";

type CandidateExamRow = {
  id: string;
  examId: string;
  examTitle: string;
  assignedAt: string;
  entryDateLabel: string;
  typeLabel: string;
  questionCountLabel: string;
  status: ExamAssignment["status"];
};

export default function CandidateExamsPage() {
  const router = useRouter();
  const { examAssignments, exams, currentApplicant } = useAuth();

  const myAssignments = examAssignments.filter(
    (ea) => !currentApplicant || ea.applicantId === currentApplicant.id
  );

  const rows: CandidateExamRow[] = myAssignments.map((a) => {
    const exam = exams.find((e) => e.id === a.examId);
    const typeLabel =
      a.examType === "INGILIZCE"
        ? "İngilizce"
        : a.examType === "TEKNIK"
        ? "Teknik"
        : "Karakter";
    const resolvedCount = a.questionCount ?? exam?.questions?.length ?? exam?.questionCount;
    return {
      id: a.id,
      examId: a.examId,
      examTitle: a.examTitle,
      assignedAt: a.assignedAt,
      entryDateLabel: a.completedAt || "-",
      typeLabel,
      questionCountLabel: resolvedCount !== undefined ? String(resolvedCount) : "-",
      status: a.status,
    };
  });

  const columns: Column<CandidateExamRow>[] = [
    { key: "assignedAt", label: "Oluşturulma Tarihi", className: "w-[150px]" },
    { key: "entryDateLabel", label: "Sınava Giriş Tarihi", className: "w-[150px]" },
    { key: "examTitle", label: "Sınav Adı" },
    {
      key: "typeLabel",
      label: "Tür",
      filterType: "select",
      filterOptions: [
        { label: "İngilizce", value: "İngilizce" },
        { label: "Teknik", value: "Teknik" },
        { label: "Karakter", value: "Karakter" },
      ],
    },
    {
      key: "questionCountLabel",
      label: "Soru Sayısı",
      className: "text-center",
      render: (item) => <div className="text-center font-semibold">{item.questionCountLabel}</div>,
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Sınav Yönetimi">
        <CrudHeaderActions>
          <Button
            variant="export"
            size="sm"
            onClick={() => exportToCsv("Sinavlarim_Listesi", rows)}
          >
            Dışa Aktar
          </Button>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        columns={columns}
        data={rows}
        hideExportBar
        striped
        actionsWidth="w-[125px]"
        renderActions={(row) => (
          <div className="flex justify-center">
            <button
              type="button"
              disabled={row.status === "TAMAMLANDI"}
              onClick={() => {
                if (row.status !== "TAMAMLANDI") {
                  router.push(`/my-exams/${row.id}/solve`);
                }
              }}
              className={`px-4 py-1 rounded border text-[11px] font-medium transition-colors ${
                row.status === "TAMAMLANDI"
                  ? "border-gray-300 bg-gray-100 text-gray-500 cursor-default"
                  : "border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 cursor-pointer"
              }`}
            >
              {row.status === "TAMAMLANDI" ? "Çözüldü" : "Çöz"}
            </button>
          </div>
        )}
      />
    </div>
  );
}
