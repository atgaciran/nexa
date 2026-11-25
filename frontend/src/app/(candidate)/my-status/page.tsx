"use client";

import React from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { useAuth } from "@/context/AuthContext";

export default function CandidateDashboardPage() {
  const { currentApplicant, examAssignments, interviews } = useAuth();

  const myExams = examAssignments.filter(
    (e) => !currentApplicant || e.applicantId === currentApplicant.id
  );
  const myInterviews = interviews.filter(
    (i) => !currentApplicant || i.applicantId === currentApplicant.id
  );

  return (
    <div className="w-full px-4">
      <main className="flex-1 flex flex-col items-center pt-10">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-center text-black">Aday Paneli</h1>
        <p className="text-base text-gray-800 mb-10 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>

        <div className="flex flex-wrap justify-center gap-6 w-full max-w-4xl">
          <HomepageCard
            icon="exam"
            count={myExams.length}
            label="Sınavlarım"
            description="Çözülmesi gereken sınavlar"
            statLabel="Toplam Sınav"
            href="/my-exams"
            actionLabel="İncele"
          />
          <HomepageCard
            icon="meeting"
            count={myInterviews.length}
            label="Toplantılarım"
            description="Toplantıya katılma"
            statLabel="Toplam Toplantı"
            href="/my-meetings"
            actionLabel="İncele"
          />
        </div>
      </main>
    </div>
  );
}
