"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function SupervisorCandidatePage() {
  const router = useRouter();
  const { applicants } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});

  const handleExport = () => {
    exportToCsv("Adaylar_Teknik_Havuz", applicants);
  };

  const columns = [
    { key: "id", label: "ID" },
    { key: "firstName", label: "Adı" },
    { key: "lastName", label: "Soyadı" },
    { key: "email", label: "E-Posta" },
    { key: "appliedPosition", label: "Pozisyon" },
    { key: "status", label: "Aşama" },
    { key: "overallScore", label: "Teknik Skor" },
  ];

  const filterConfig = [
    { name: "firstName", placeholder: "Adı Ara..." },
    { name: "lastName", placeholder: "Soyadı Ara..." },
    { name: "email", placeholder: "E-posta Ara..." },
    { name: "appliedPosition", placeholder: "Pozisyon Ara..." },
    {
      name: "status",
      placeholder: "Tümü",
      options: [
        { label: "Yeni Başvuru", value: "YENI_BASVURU" },
        { label: "Ön Eleme Geçti", value: "ON_ELEME_GECTI" },
        { label: "Sınav Aşamasında", value: "SINAV_ASAMASINDA" },
        { label: "Mülakat Aşamasında", value: "MULAKAT_ASAMASINDA" },
        { label: "Kabul Edildi", value: "KABUL_EDILDI" },
        { label: "Reddedildi", value: "REDDEDILDI" },
      ],
    },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Aday Listesi (Teknik İnceleme)">
            <CrudHeaderActions>
              <Button variant="export" size="sm" onClick={handleExport}>
                Dışa Aktar
              </Button>
            </CrudHeaderActions>
          </CrudHeader>

          <CrudList
            columns={columns}
            data={applicants.map((a) => ({
              ...a,
              overallScore: a.overallScore ? `${a.overallScore}/100` : "-",
            }))}
            filters={filters}
            setFilters={setFilters}
            filterConfig={filterConfig}
            renderActions={(row) => (
              <Button
                variant="details"
                size="sm"
                onClick={() => router.push(`/candidate/read/${row.id}`)}
                fullWidth
              >
                Görüntüle
              </Button>
            )}
          />
        </div>
      </div>
    </div>
  );
}
