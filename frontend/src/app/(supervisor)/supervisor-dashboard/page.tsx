"use client";

import React from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { useAuth } from "@/context/AuthContext";

export default function SupervisorDashboardPage() {
  const { applicants, interviews, criteria } = useAuth();

  return (
    <div className="w-full px-2">
      <main className="flex-1 flex flex-col items-center pt-8">
        <h1 className="text-4xl font-bold mb-2 text-center text-black">Supervisor Paneli</h1>
        <p className="text-lg text-gray-700 mb-6 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>
        <div className="flex flex-col md:flex-row gap-4 w-full max-w-6xl justify-center items-stretch">
          <HomepageCard
            icon="users"
            count={applicants.length}
            label="Adaylar"
            description="Sorumlu olduğunuz adayları görüntüleyin ve yönetin."
            statLabel="Toplam Aday"
            href="/tech-candidate"
          />
          <HomepageCard
            icon="meeting"
            count={interviews.length}
            label="Toplantılar"
            description="Katılmanız gereken toplantıları ve detaylarını buradan takip edin."
            statLabel="Toplam Toplantı"
            href="/tech-meetings"
          />
          <HomepageCard
            icon="exam"
            count={criteria.length}
            label="Değerlendirmeler"
            description="Aday değerlendirme ve puanlama işlemlerinizi buradan yapabilirsiniz."
            statLabel="Toplam Kriter"
            href="/tech-evaluation"
          />
        </div>
      </main>
    </div>
  );
}
