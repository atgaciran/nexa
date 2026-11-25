"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { Applicant } from "@/types";

type CandidateRow = Applicant & {
  formStatusLabel: string;
};

export default function AdminCandidatesPage() {
  const router = useRouter();
  const { applicants } = useAuth();
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});

  const rows: CandidateRow[] = applicants.map((a) => ({
    ...a,
    formStatusLabel: a.kvkkApproved ? "Onaylandı" : "Bekliyor",
  }));

  const handleSendForm = (item: CandidateRow) => {
    setSentIds((prev) => ({ ...prev, [item.id]: true }));
    alert(`${item.firstName} ${item.lastName} (${item.email}) adresine KVKK ve İş Başvuru Formu gönderildi.`);
  };

  const columns: Column<CandidateRow>[] = [
    {
      key: "createdAt",
      label: "Eklenme Tarihi",
      className: "w-[125px]",
    },
    {
      key: "firstName",
      label: "İsim",
    },
    {
      key: "lastName",
      label: "Soyisim",
    },
    {
      key: "email",
      label: "Email",
    },
    {
      key: "phone",
      label: "Telefon",
    },
    {
      key: "formStatusLabel",
      label: "Form Durumu",
      filterType: "select",
      filterOptions: [
        { value: "Bekliyor", label: "Bekliyor" },
        { value: "Onaylandı", label: "Onaylandı" },
      ],
      render: (item) => (
        <span
          className={`text-xs font-medium ${
            item.kvkkApproved ? "text-emerald-700" : "text-gray-700"
          }`}
        >
          {item.formStatusLabel}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Aday Yönetimi">
        <CrudHeaderActions>
          <div className="flex items-center gap-2">
            <Button
              variant="export"
              size="sm"
              onClick={() => exportToCsv("Nexa_Aday_Listesi", applicants)}
            >
              Dışa Aktar
            </Button>
            <Button
              variant="add"
              size="sm"
              onClick={() => router.push("/candidate/new")}
            >
              Ekle
            </Button>
          </div>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        data={rows}
        columns={columns}
        hideExportBar
        striped={false}
        actionsWidth="w-[205px]"
        exportFilename="Nexa_Aday_Listesi"
        renderActions={(item) => (
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSendForm(item)}
              className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sentIds[item.id]
                  ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                  : "border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50"
              }`}
            >
              {sentIds[item.id] ? "Gönderildi" : "Form Gönder"}
            </button>
            <button
              type="button"
              onClick={() => router.push(`/candidate/${item.id}`)}
              className="px-2.5 py-1 rounded border border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Görüntüle
            </button>
          </div>
        )}
      />
    </div>
  );
}
