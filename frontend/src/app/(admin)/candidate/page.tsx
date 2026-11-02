"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { StatusBadge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { Applicant } from "@/types";

export default function AdminCandidatesPage() {
  const router = useRouter();
  const { applicants } = useAuth();

  const columns: Column<Applicant>[] = [
    {
      key: "firstName",
      label: "Ad Soyad",
      render: (item) => (
        <div>
          <div className="font-semibold text-gray-900">{item.firstName} {item.lastName}</div>
          <div className="text-xs text-gray-400">{item.email}</div>
        </div>
      ),
    },
    {
      key: "appliedPosition",
      label: "Pozisyon",
    },
    {
      key: "phone",
      label: "Telefon",
    },
    {
      key: "status",
      label: "Durum",
      filterType: "select",
      filterOptions: [
        { value: "YENI_BASVURU", label: "Yeni Başvuru" },
        { value: "ON_GORUSME", label: "Ön Görüşme" },
        { value: "SINAV_ASAMASINDA", label: "Sınav Aşamasında" },
        { value: "MULAKAT_ASAMASINDA", label: "Mülakat Aşamasında" },
        { value: "KABUL_EDILDI", label: "Kabul Edildi" },
        { value: "REDDEDILDI", label: "Reddedildi" },
      ],
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "overallScore",
      label: "Puan",
      render: (item) =>
        item.overallScore ? (
          <span className="font-bold text-gray-800">{item.overallScore} / 100</span>
        ) : (
          <span className="text-xs text-gray-400 italic">Puanlanmadı</span>
        ),
    },
    {
      key: "kvkkApproved",
      label: "KVKK",
      render: (item) =>
        item.kvkkApproved ? (
          <span className="text-xs font-semibold text-emerald-600">✓ Onaylı</span>
        ) : (
          <span className="text-xs font-medium text-amber-600">Bekliyor</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Aday Listesi">
        <CrudHeaderActions>
          <Button
            variant="primary"
            onClick={() => router.push("/candidate/new")}
            className="flex items-center gap-1.5"
          >
            <span className="text-base leading-none">+</span>
            <span>Yeni Aday Ekle</span>
          </Button>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        data={applicants}
        columns={columns}
        exportFilename="Nexa_Aday_Listesi"
        renderActions={(item) => (
          <button
            onClick={() => router.push(`/candidate/read/${item.id}`)}
            className="px-3 py-1.5 rounded border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-[#0d428c] transition-colors w-full"
          >
            İncele
          </button>
        )}
      />
    </div>
  );
}
