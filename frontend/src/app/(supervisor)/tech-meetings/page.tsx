"use client";

import React, { useState } from "react";
import Link from "next/link";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function SupervisorMeetingsPage() {
  const { interviews, updateInterviewStatus } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleExport = () => {
    exportToCsv("Teknik_Mulakatlar", interviews);
  };

  const STATUS_META: Record<string, { label: string; color: string }> = {
    PLANLANDI: { label: "Planlandı", color: "text-sky-700" },
    TAMAMLANDI: { label: "Tamamlandı", color: "text-emerald-700" },
    IPTAL: { label: "İptal Edildi", color: "text-rose-700" },
  };

  const columns = [
    { key: "applicantName", label: "Aday Adı & Soyadı" },
    { key: "applicantEmail", label: "E-Posta" },
    { key: "scheduledDate", label: "Tarih" },
    { key: "scheduledTime", label: "Saat" },
    { key: "notes", label: "Görüşme Gündemi" },
    {
      key: "status",
      label: "Durum",
      render: (row: { status: string }) => {
        const meta = STATUS_META[row.status];
        return (
          <span className={`text-xs font-medium ${meta?.color || "text-gray-700"}`}>
            {meta?.label || row.status}
          </span>
        );
      },
    },
  ];

  const filterConfig = [
    { name: "applicantName", placeholder: "Aday Ara..." },
    {
      name: "status",
      placeholder: "Tümü",
      options: [
        { label: "Planlandı", value: "PLANLANDI" },
        { label: "Tamamlandı", value: "TAMAMLANDI" },
        { label: "İptal", value: "IPTAL" },
      ],
    },
  ];

  return (
    <div className="space-y-4">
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
        actionsWidth="w-[250px]"
        renderActions={(row) => {
          const isJoinable = row.status === "PLANLANDI";
          return (
            <div className="flex items-center justify-center gap-1.5">
              {isJoinable ? (
                <Link
                  href={`/room/${row.id}`}
                  className="flex-1 text-center py-1 px-2.5 bg-white hover:bg-blue-50 text-ui-primary border border-ui-outline-border rounded text-[11px] font-medium transition-colors whitespace-nowrap"
                >
                  Odaya Katıl
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title={
                    row.status === "TAMAMLANDI"
                      ? "Tamamlanan görüşmeye tekrar girilemez"
                      : "İptal edilen görüşmeye girilemez"
                  }
                  className="flex-1 text-center py-1 px-2.5 bg-gray-100 text-gray-400 border border-gray-200 rounded text-[11px] font-medium cursor-not-allowed whitespace-nowrap"
                >
                  Odaya Katıl
                </button>
              )}
              <Link
                href={`/tech-meetings/${row.id}`}
                title="Toplantı Detayları ve Notlar"
                className="py-1 px-2.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded text-[11px] font-medium transition-colors whitespace-nowrap"
              >
                Detay
              </Link>
              {isJoinable && (
                <>
                  <button
                    type="button"
                    onClick={() => updateInterviewStatus(row.id, "TAMAMLANDI")}
                    title="Görüşmeyi Tamamlandı Olarak İşaretle"
                    aria-label="Görüşmeyi Tamamla"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => updateInterviewStatus(row.id, "IPTAL")}
                    title="Görüşmeyi İptal Et"
                    aria-label="Görüşmeyi İptal Et"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
          );
        }}
      />
    </div>
  );
}
