"use client";

import React, { useState } from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function SupervisorExamsPage() {
  const { examAssignments } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleExport = () => {
    exportToCsv("Teknik_Sinav_Sonuclari", examAssignments);
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "applicantName", label: "Aday" },
    { key: "examTitle", label: "Sınav Başlığı" },
    { key: "examType", label: "Tür" },
    { key: "status", label: "Durum" },
    { key: "score", label: "Puan" },
    { key: "assignedAt", label: "Atanma Tarihi" },
  ];

  const filterConfig = [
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
          <CrudHeader title="Teknik Sınavlar & Soru İnceleme">
            <CrudHeaderActions>
              <Button variant="export" size="sm" onClick={handleExport}>
                Dışa Aktar
              </Button>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={examAssignments.map((a) => ({
              ...a,
              score: a.score !== undefined ? `${a.score} / 100` : "-",
            }))}
            filters={filters}
            setFilters={setFilters}
            filterConfig={filterConfig}
            renderActions={(row) => (
              <span className="text-xs font-semibold text-gray-700">
                {row.status}
              </span>
            )}
          />
        </div>
      </div>
    </div>
  );
}
