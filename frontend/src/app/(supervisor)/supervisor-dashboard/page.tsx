"use client";

import React from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { useAuth } from "@/context/AuthContext";

export default function SupervisorDashboardPage() {
  const { applicants, interviews, criteria } = useAuth();

  return (
    <div className="w-full px-2">
      <main className="flex-1 flex flex-col items-center pt-10">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-center text-black">Teknik Sorumlu Paneli</h1>
        <p className="text-base text-gray-800 mb-10 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>
        <div className="flex flex-wrap gap-6 w-full max-w-5xl justify-center items-stretch">
          <HomepageCard
            icon="candidates"
            count={applicants.length}
            label="Aday Yönetimi"
            description="Aday görüntüleme, yorum ekleme"
            statLabel="Toplam Aday"
            href="/tech-candidate"
            actionLabel="Yönet"
          />
          <HomepageCard
            icon="exam"
            count={criteria.length}
            label="Değerlendirmeler"
            description="Adayın katıldığı değerlendirmeleri görüntüleme"
            statLabel="Toplam Değerlendirme"
            href="/tech-evaluation"
            actionLabel="Yönet"
          />
          <HomepageCard
            icon="meeting"
            count={interviews.length}
            label="Toplantı Yönetimi"
            description="Toplantıya katılma"
            statLabel="Toplam Toplantı"
            href="/tech-meetings"
            actionLabel="Yönet"
          />
        </div>
      </main>
    </div>
  );
}
