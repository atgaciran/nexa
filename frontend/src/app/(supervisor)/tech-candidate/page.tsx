"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { Applicant } from "@/types";

type SupervisorCandidateRow = Applicant & {
  formStatusLabel: string;
};

export default function SupervisorCandidatePage() {
  const router = useRouter();
  const { applicants } = useAuth();

  const rows: SupervisorCandidateRow[] = applicants.map((a) => ({
    ...a,
    formStatusLabel: a.kvkkApproved ? "Onaylandı" : "Bekliyor",
  }));

  const columns: Column<SupervisorCandidateRow>[] = [
    { key: "createdAt", label: "Eklenme Tarihi", className: "w-[125px]" },
    { key: "firstName", label: "İsim" },
    { key: "lastName", label: "Soyisim" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Telefon" },
    {
      key: "formStatusLabel",
      label: "Form Durumu",
      filterType: "select",
      filterOptions: [
        { value: "Bekliyor", label: "Bekliyor" },
        { value: "Onaylandı", label: "Onaylandı" },
      ],
      render: (item) => (
        <span className={`text-xs font-medium ${item.kvkkApproved ? "text-emerald-700" : "text-gray-700"}`}>
          {item.formStatusLabel}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Aday Yönetimi">
        <CrudHeaderActions>
          <Button
            variant="export"
            size="sm"
            onClick={() => exportToCsv("Adaylar_Teknik_Havuz", applicants)}
          >
            Dışa Aktar
          </Button>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        columns={columns}
        data={rows}
        hideExportBar
        striped={false}
        actionsWidth="w-[120px]"
        renderActions={(row) => (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => router.push(`/tech-candidate/${row.id}`)}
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
