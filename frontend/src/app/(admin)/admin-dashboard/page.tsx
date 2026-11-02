"use client";

import React from "react";
import HomepageCard from "@/components/homepagecard/HomepageCard";
import { useAuth } from "@/context/AuthContext";

export default function AdminDashboardPage() {
  const { applicants, users, exams, interviews } = useAuth();

  return (
    <div className="w-full px-2">
      <main className="flex-1 flex flex-col items-center pt-8">
        <h1 className="text-4xl font-bold mb-2 text-center text-black">Admin Paneli</h1>
        <p className="text-lg text-gray-700 mb-6 text-center">
          Hoş geldiniz! Aşağıdaki modüllerden birini seçerek işleminizi gerçekleştirebilirsiniz.
        </p>
        <div className="flex flex-col md:flex-row gap-4 w-full max-w-7xl justify-center items-stretch">
          <HomepageCard
            icon="users"
            count={users.length}
            label="Personel Yönetimi"
            description="Personel ekleme, düzenleme ve yetkilendirme işlemleri"
            statLabel="Toplam Personel"
            href="/users"
          />
          <HomepageCard
            icon="candidates"
            count={applicants.length}
            label="Aday Yönetimi"
            description="Aday ekleme, düzenleme, silme ve not ekleme işlemleri"
            statLabel="Toplam Aday"
            href="/candidate"
          />
          <HomepageCard
            icon="exam"
            count={exams.length}
            label="Sınav Yönetimi"
            description="Sınav oluşturma, düzenleme ve adaya atama işlemleri"
            statLabel="Toplam Sınav"
            href="/exams"
          />
          <HomepageCard
            icon="meeting"
            count={interviews.length}
            label="Toplantı Yönetimi"
            description="Toplantı oluşturma, düzenleme ve katılımcı yönetimi"
            statLabel="Toplam Toplantı"
            href="/meetings"
          />
        </div>
      </main>
    </div>
  );
}
