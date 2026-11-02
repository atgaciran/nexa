import React from "react";
import ClientLayout from "@/components/layout/ClientLayout";

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  return <ClientLayout role="ADAY">{children}</ClientLayout>;
}
