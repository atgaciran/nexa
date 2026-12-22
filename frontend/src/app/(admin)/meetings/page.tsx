"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

function getCurrentDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentTimeString() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export default function AdminMeetingsPage() {
  const { interviews, applicants, scheduleInterview, updateInterviewStatus, currentUser } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const [applicantId, setApplicantId] = useState(applicants[0]?.id || "");
  const [date, setDate] = useState(getCurrentDateString);
  const [time, setTime] = useState(getCurrentTimeString);
  const [notes, setNotes] = useState("Teknik mimari ve canlı mülakat görüşmesi.");

  const handleOpenScheduleModal = () => {
    setDate(getCurrentDateString());
    setTime(getCurrentTimeString());
    setIsScheduleOpen(true);
  };

  useEffect(() => {
    if (!applicantId && applicants.length > 0) {
      setApplicantId(applicants[0].id);
    }
  }, [applicants, applicantId]);

  const handleExport = () => {
    exportToCsv("Toplantilar_Listesi", interviews);
  };

  const handleCreateInterview = (e: React.FormEvent) => {
    e.preventDefault();
    const app = applicants.find((a) => a.id === applicantId);
    if (!app) return;

    const roomId = `meet-${Math.random().toString(36).substring(2, 9)}`;

    scheduleInterview({
      applicantId: app.id,
      applicantName: `${app.firstName} ${app.lastName}`,
      applicantEmail: app.email,
      interviewerName: currentUser.name,
      interviewerRole: "ADMIN",
      scheduledDate: date,
      scheduledTime: time,
      meetingLink: `https://meet.nexa.com/room/${roomId}`,
      status: "PLANLANDI",
      notes,
    });

    setIsScheduleOpen(false);
  };

  const columns = [
    { key: "applicantName", label: "Aday Adı & Soyadı" },
    { key: "applicantEmail", label: "E-Posta" },
    { key: "interviewerName", label: "Mülakatçı" },
    { key: "scheduledDate", label: "Tarih" },
    { key: "scheduledTime", label: "Saat" },
    { key: "status", label: "Durum" },
  ];

  const filterConfig = [
    { name: "applicantName", placeholder: "Aday Ara..." },
    { name: "interviewerName", placeholder: "Mülakatçı Ara..." },
    {
      name: "status",
      placeholder: "Tümü",
      options: [
        { label: "Planlandı", value: "PLANLANDI" },
        { label: "Tamamlandı", value: "TAMAMLANDI" },
        { label: "İptal", value: "IPTAL" },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Toplantı Yönetimi">
        <CrudHeaderActions>
          <div className="flex items-center gap-2.5">
            <Button variant="export" size="sm" onClick={handleExport}>
              Dışa Aktar
            </Button>
            <Button
              variant="add"
              size="sm"
              onClick={handleOpenScheduleModal}
            >
              Ekle
            </Button>
          </div>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        columns={columns}
        data={interviews}
        filters={filters}
        setFilters={setFilters}
        filterConfig={filterConfig}
        actionsWidth="w-[260px]"
        renderActions={(row) => {
          const isJoinable = row.status === "PLANLANDI";
          return (
            <div className="flex items-center justify-center gap-1.5">
              {isJoinable ? (
                <Link
                  href={`/room/${row.id}`}
                  className="flex-1 text-center py-1 px-2.5 bg-white hover:bg-blue-50 text-ui-primary border border-ui-outline-border rounded text-[11px] font-medium transition-colors whitespace-nowrap"
                >
                  Görüşmeye Katıl
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  title={
                    row.status === "TAMAMLANDI"
                      ? "Tamamlanan görüşmeye tekrar girilemez"
                      : "İptal edilen görüşmeye girilemez"
                  }
                  className="flex-1 text-center py-1 px-2.5 bg-gray-100 text-gray-400 border border-gray-200 rounded text-[11px] font-medium cursor-not-allowed whitespace-nowrap"
                >
                  Görüşmeye Katıl
                </button>
              )}
              <Link
                href={`/meetings/${row.id}`}
                title="Toplantı Detayları ve Notlar"
                className="py-1 px-2.5 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded text-[11px] font-medium transition-colors whitespace-nowrap"
              >
                Detay
              </Link>
              {isJoinable && (
                <>
                  <button
                    type="button"
                    onClick={() => updateInterviewStatus(row.id, "TAMAMLANDI")}
                    title="Görüşmeyi Tamamlandı Olarak İşaretle"
                    aria-label="Görüşmeyi Tamamla"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => updateInterviewStatus(row.id, "IPTAL")}
                    title="Görüşmeyi İptal Et"
                    aria-label="Görüşmeyi İptal Et"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
          );
        }}
      />

      {/* Planlama Modalı */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl border border-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <h3 className="text-lg font-bold text-black">Yeni Toplantı Planla</h3>
              <button
                onClick={() => setIsScheduleOpen(false)}
                className="text-gray-400 hover:text-black text-xl font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateInterview} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Aday Seçin *</label>
                <select
                  value={applicantId}
                  onChange={(e) => setApplicantId(e.target.value)}
                  className="w-full p-2 text-sm bg-white border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                >
                  {applicants.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.firstName} {a.lastName} ({a.appliedPosition})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tarih *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Saat *</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Görüşme Konusu</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Görüşme gündemi..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#0d428c]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                <Button
                  type="button"
                  variant="cancel"
                  size="sm"
                  onClick={() => setIsScheduleOpen(false)}
                >
                  İptal
                </Button>
                <Button type="submit" variant="save" size="sm">
                  Kaydet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
