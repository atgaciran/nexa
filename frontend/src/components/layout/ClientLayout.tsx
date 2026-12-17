"use client";

import React, { useState, Suspense } from "react";
import Header from "./Header/Header";
import Sidebar from "./Sidebar/Sidebar";
import { KvkkConsentGate } from "@/components/candidate/KvkkModal";
import { Role } from "@/types";

type Props = {
  children: React.ReactNode;
  role?: Role;
};

export default function ClientLayout({ children, role }: Props) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-gray-100">
      <Header collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className="flex flex-1 overflow-hidden">
        <Suspense fallback={<aside className={`h-full bg-gray-50 border-r border-gray-200 ${collapsed ? "w-20" : "w-64"}`} />}>
          <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} role={role} />
        </Suspense>
        <main className="flex-1 overflow-y-auto bg-white p-6">
          <div className="max-w-7xl mx-auto">
            <Suspense fallback={<div className="p-8 text-center text-gray-500">Yükleniyor...</div>}>
              {children}
            </Suspense>
          </div>
        </main>
      </div>
      <KvkkConsentGate />
    </div>
  );
}

