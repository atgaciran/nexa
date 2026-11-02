"use client";

import React, { useState } from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function SupervisorMeetingsPage() {
  const { interviews } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleExport = () => {
    exportToCsv("Teknik_Mulakatlar", interviews);
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "applicantName", label: "Aday Adı & Soyadı" },
    { key: "applicantEmail", label: "E-Posta" },
    { key: "scheduledDate", label: "Tarih" },
    { key: "scheduledTime", label: "Saat" },
    { key: "notes", label: "Görüşme Gündemi" },
    { key: "status", label: "Durum" },
  ];

  const filterConfig = [
    { name: "applicantName", placeholder: "Aday Ara..." },
    {
      name: "status",
      placeholder: "Tümü",
      options: [
        { label: "Planlandı", value: "PLANLANDI" },
        { label: "Tamamlandı", value: "TAMAMLANDI" },
      ],
    },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Teknik Canlı Mülakatlar">
            <CrudHeaderActions>
              <Button variant="export" size="sm" onClick={handleExport}>
                Dışa Aktar
              </Button>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={interviews}
            filters={filters}
            setFilters={setFilters}
            filterConfig={filterConfig}
            renderActions={(row) => (
              <a
                href={row.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-center w-full py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold"
              >
                Odaya Katıl ↗
              </a>
            )}
          />
        </div>
      </div>
    </div>
  );
}
