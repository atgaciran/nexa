import React from "react";
import ClientLayout from "@/components/layout/ClientLayout";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <ClientLayout role="ADMIN">{children}</ClientLayout>;
}
