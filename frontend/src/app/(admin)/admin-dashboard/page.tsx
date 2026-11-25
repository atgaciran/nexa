"use client";

import React from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { useAuth } from "@/context/AuthContext";

export default function AdminDashboardPage() {
  const { applicants, exams, interviews } = useAuth();

  return (
    <div className="w-full px-2">
      <main className="flex-1 flex flex-col items-center pt-10">
        <h1 className="text-3xl sm:text-4xl font-bold mb-3 text-center text-black">Admin Paneli</h1>
        <p className="text-base text-gray-800 mb-10 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>
        <div className="flex flex-wrap gap-6 w-full max-w-5xl justify-center items-stretch">
          <HomepageCard
            icon="candidates"
            count={applicants.length}
            label="Aday Yönetimi"
            description="Aday ekleme, düzenleme, silme ve not ekleme işlemleri"
            statLabel="Toplam Aday"
            href="/candidate"
            actionLabel="Yönet"
          />
          <HomepageCard
            icon="exam"
            count={exams.length}
            label="Sınav Yönetimi"
            description="Sınav oluşturma, düzenleme ve aday atama işlemleri"
            statLabel="Toplam Sınav"
            href="/exams"
            actionLabel="Yönet"
          />
          <HomepageCard
            icon="meeting"
            count={interviews.length}
            label="Toplantı Yönetimi"
            description="Toplantı oluşturma, düzenleme ve katılımcı yönetimi"
            statLabel="Toplam Toplantı"
            href="/meetings"
            actionLabel="Yönet"
          />
        </div>
      </main>
    </div>
  );
}
