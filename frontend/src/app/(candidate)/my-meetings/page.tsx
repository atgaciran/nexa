"use client";

import React, { useState } from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function CandidateMeetingsPage() {
  const { interviews, currentApplicant } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const myMeetings = interviews.filter(
    (i) => !currentApplicant || i.applicantId === currentApplicant.id
  );

  const handleExport = () => {
    exportToCsv("Mulakatlarim_Listesi", myMeetings);
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "interviewerName", label: "Görüşmeci" },
    { key: "interviewerRole", label: "Rolü" },
    { key: "scheduledDate", label: "Tarih" },
    { key: "scheduledTime", label: "Saat" },
    { key: "notes", label: "Görüşme Gündemi" },
    { key: "status", label: "Durum" },
  ];

  const filterConfig = [
    { name: "interviewerName", placeholder: "Görüşmeci Ara..." },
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
          <CrudHeader title="Toplantılarım">
            <CrudHeaderActions>
              <Button variant="export" size="sm" onClick={handleExport}>
                Dışa Aktar
              </Button>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={myMeetings}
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
                Görüşmeye Katıl ↗
              </a>
            )}
          />
        </div>
      </div>
    </div>
  );
}
