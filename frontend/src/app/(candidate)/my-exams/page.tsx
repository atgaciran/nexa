"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function CandidateExamsPage() {
  const router = useRouter();
  const { examAssignments, currentApplicant } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const myAssignments = examAssignments.filter(
    (ea) => !currentApplicant || ea.applicantId === currentApplicant.id
  );

  const handleExport = () => {
    exportToCsv("Sinavlarim_Listesi", myAssignments);
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "examTitle", label: "Sınav Başlığı" },
    { key: "examType", label: "Sınav Türü" },
    { key: "status", label: "Durum" },
    { key: "score", label: "Puan" },
    { key: "assignedAt", label: "Atanma Tarihi" },
  ];

  const filterConfig = [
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

  const handleSolve = (row: any) => {
    if (row.status !== "TAMAMLANDI") {
      router.push(`/my-exams/${row.id}/solve`);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Sınavlarım">
            <CrudHeaderActions>
              <Button variant="export" size="sm" onClick={handleExport}>
                Dışa Aktar
              </Button>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={myAssignments.map((a) => ({
              ...a,
              score: a.score !== undefined ? `${a.score} / 100` : "-",
            }))}
            filters={filters}
            setFilters={setFilters}
            filterConfig={filterConfig}
            renderActions={(row) => (
              <Button
                variant={row.status === "TAMAMLANDI" ? "ghost" : "secondary"}
                size="sm"
                disabled={row.status === "TAMAMLANDI"}
                onClick={() => handleSolve(row)}
                fullWidth
              >
                {row.status === "TAMAMLANDI" ? "Çözüldü" : "Çöz"}
              </Button>
            )}
          />
        </div>
      </div>
    </div>
  );
}
