"use client";

import React, { useState } from "react";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { exportToCsv } from "@/utils/export";

export default function AdminMeetingsPage() {
  const { interviews, applicants, scheduleInterview, currentUser } = useAuth();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const [applicantId, setApplicantId] = useState(applicants[0]?.id || "");
  const [date, setDate] = useState("2026-03-10");
  const [time, setTime] = useState("14:00");
  const [notes, setNotes] = useState("Teknik mimari ve canlı mülakat görüşmesi.");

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
    alert("Toplantı başarıyla planlandı!");
  };

  const columns = [
    { key: "id", label: "ID" },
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
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-gray-100">
      <div className="flex-grow px-4 pt-6 flex justify-center">
        <div className="w-full">
          <CrudHeader title="Toplantı Yönetimi">
            <CrudHeaderActions>
              <div className="flex items-center gap-2">
                <Button variant="export" size="sm" onClick={handleExport}>
                  Dışa Aktar
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsScheduleOpen(true)}
                >
                  + Ekle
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
            renderActions={(row) => (
              <a
                href={row.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-center w-full py-1.5 px-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold"
              >
                Görüşmeye Katıl ↗
              </a>
            )}
          />
        </div>
      </div>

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
