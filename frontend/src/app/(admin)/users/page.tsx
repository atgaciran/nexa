"use client";

import React from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";
import { User } from "@/types";

type UserRow = User & {
  firstName: string;
  lastName: string;
  roleLabel: string;
};

export default function AdminUsersPage() {
  const router = useRouter();
  const { users } = useAuth();

  const rows: UserRow[] = users.map((u) => {
    const parts = u.name.trim().split(" ");
    const firstName = parts[0] || u.name;
    const lastName = parts.slice(1).join(" ") || "-";
    const roleLabel =
      u.role === "ADMIN"
        ? "Admin"
        : u.role === "TEKNIK_SORUMLU"
        ? "Teknik Sorumlu"
        : "Aday";
    return { ...u, firstName, lastName, roleLabel };
  });

  const columns: Column<UserRow>[] = [
    {
      key: "roleLabel",
      label: "Rol",
      filterType: "select",
      filterOptions: [
        { value: "Admin", label: "Admin" },
        { value: "Teknik Sorumlu", label: "Teknik Sorumlu" },
        { value: "Aday", label: "Aday" },
      ],
    },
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
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Kullanıcı Yönetimi">
        <CrudHeaderActions>
          <Button
            variant="export"
            size="sm"
            onClick={() => exportToCsv("Nexa_Kullanicilar_Listesi", users)}
          >
            Dışa Aktar
          </Button>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        data={rows}
        columns={columns}
        striped={false}
        actionsWidth="w-[120px]"
        exportFilename="Nexa_Kullanicilar_Listesi"
        renderActions={(row) => (
          <div className="flex justify-center">
            <Button
              variant="details"
              size="sm"
              onClick={() => router.push(`/users/${row.id}`)}
            >
              Görüntüle
            </Button>
          </div>
        )}
      />
    </div>
  );
}
