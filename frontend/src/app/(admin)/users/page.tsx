"use client";

import React from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudList, { Column } from "@/components/crud/CrudList";
import { RoleBadge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { User } from "@/types";

export default function AdminUsersPage() {
  const { users } = useAuth();

  const columns: Column<User>[] = [
    {
      key: "name",
      label: "Kullanıcı Adı & Soyadı",
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center font-bold text-xs text-gray-700">
            {u.name.charAt(0)}
          </div>
          <div>
            <div className="font-semibold text-gray-900">{u.name}</div>
            <div className="text-xs text-gray-400">{u.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      label: "Rol",
      filterType: "select",
      filterOptions: [
        { value: "ADMIN", label: "Admin" },
        { value: "TEKNIK_SORUMLU", label: "Teknik Sorumlu" },
        { value: "ADAY", label: "Kabul Edilen Aday" },
      ],
      render: (u) => <RoleBadge role={u.role} />,
    },
    {
      key: "title",
      label: "Ünvan / Durum",
    },
    {
      key: "phone",
      label: "Telefon",
    },
    {
      key: "createdAt",
      label: "Kayıt Tarihi",
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Sistem Kullanıcıları" />

      <CrudList
        data={users}
        columns={columns}
        exportFilename="Nexa_Kullanicilar_Listesi"
      />
    </div>
  );
}
