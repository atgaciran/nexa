import React from "react";
import ClientLayout from "@/components/layout/ClientLayout";

export default function SupervisorLayout({ children }: { children: React.ReactNode }) {
  return <ClientLayout role="TEKNIK_SORUMLU">{children}</ClientLayout>;
}
