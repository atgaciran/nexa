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
      <main className="flex-1 flex flex-col items-center pt-8">
        <h1 className="text-4xl font-bold mb-2 text-center text-black">Aday Paneli</h1>
        <p className="text-lg text-gray-700 mb-6 text-center">
          Hoş geldiniz{currentApplicant ? `, ${currentApplicant.firstName} ${currentApplicant.lastName}` : ""}! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>

        <div className="flex flex-wrap justify-center gap-4 w-full max-w-5xl">
          <HomepageCard
            icon="exam"
            count={myExams.length}
            label="Sınavlarım"
            description="Size atanan sınavları görüntüleyebilir ve çözebilirsiniz."
            statLabel="Toplam Sınav"
            href="/my-exams"
          />
          <HomepageCard
            icon="meeting"
            count={myInterviews.length}
            label="Toplantılarım"
            description="Katılmanız gereken toplantıları ve detaylarını buradan takip edebilirsiniz."
            statLabel="Toplam Toplantı"
            href="/my-meetings"
          />
        </div>
      </main>
    </div>
  );
}
