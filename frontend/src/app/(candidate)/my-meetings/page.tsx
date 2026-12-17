"use client";

import React, { useState } from "react";
import Link from "next/link";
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
    <div className="space-y-4">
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
        renderActions={(row) => {
          const isJoinable = row.status === "PLANLANDI";
          if (!isJoinable) {
            return (
              <button
                type="button"
                disabled
                title={
                  row.status === "TAMAMLANDI"
                    ? "Bu görüşme tamamlanmıştır"
                    : "Bu görüşme iptal edilmiştir"
                }
                className="w-full py-1 px-2.5 bg-gray-100 text-gray-400 border border-gray-200 rounded text-[11px] font-medium cursor-not-allowed"
              >
                Görüşmeye Katıl
              </button>
            );
          }
          return (
            <Link
              href={`/room/${row.id}`}
              className="inline-block text-center w-full py-1 px-2.5 bg-white hover:bg-blue-50 text-ui-primary border border-ui-outline-border rounded text-[11px] font-medium transition-colors"
            >
              Görüşmeye Katıl
            </Link>
          );
        }}
      />
    </div>
  );
}
