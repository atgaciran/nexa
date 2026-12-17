"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";
import { exportToCsv } from "@/utils/export";
import { Applicant } from "@/types";

type CandidateRow = Applicant & {
  formStatusLabel: string;
};

type InviteModalState = {
  applicantName: string;
  email: string;
  inviteUrl: string;
  expiresInDays: number;
  alreadyRegistered: boolean;
} | null;

export default function AdminCandidatesPage() {
  const router = useRouter();
  const toast = useToast();
  const { applicants } = useAuth();
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [loadingInviteId, setLoadingInviteId] = useState<string | null>(null);
  const [inviteModal, setInviteModal] = useState<InviteModalState>(null);

  const rows: CandidateRow[] = applicants.map((a) => ({
    ...a,
    formStatusLabel: a.kvkkApproved ? "Onaylandı" : "Bekliyor",
  }));

  const handleSendForm = async (item: CandidateRow) => {
    setLoadingInviteId(item.id);
    try {
      const res = await api.createApplicantInvite(item.id);
      const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      const inviteUrl = `${origin}${res.invitePath}`;
      setSentIds((prev) => ({ ...prev, [item.id]: true }));
      setInviteModal({
        applicantName: res.applicantName,
        email: res.email,
        inviteUrl,
        expiresInDays: res.expiresInDays,
        alreadyRegistered: res.alreadyRegistered,
      });
      toast.success(`${res.applicantName} için giriş davet bağlantısı oluşturuldu.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Davet bağlantısı oluşturulamadı.");
    } finally {
      setLoadingInviteId(null);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!inviteModal) return;
    try {
      await navigator.clipboard.writeText(inviteModal.inviteUrl);
      toast.success("Davet bağlantısı panoya kopyalandı.");
    } catch {
      toast.info("Bağlantıyı manuel olarak kopyalayabilirsiniz.");
    }
  };

  const columns: Column<CandidateRow>[] = [
    {
      key: "createdAt",
      label: "Eklenme Tarihi",
      className: "w-[125px]",
    },
    {
      key: "firstName",
      label: "İsim",
    },
    {
      key: "lastName",
      label: "Soyisim",
    },
    {
      key: "email",
      label: "Email",
    },
    {
      key: "phone",
      label: "Telefon",
    },
    {
      key: "formStatusLabel",
      label: "Form Durumu",
      filterType: "select",
      filterOptions: [
        { value: "Bekliyor", label: "Bekliyor" },
        { value: "Onaylandı", label: "Onaylandı" },
      ],
      render: (item) => (
        <span
          className={`text-xs font-medium ${
            item.kvkkApproved ? "text-emerald-700" : "text-gray-700"
          }`}
        >
          {item.formStatusLabel}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <CrudHeader title="Aday Yönetimi">
        <CrudHeaderActions>
          <div className="flex items-center gap-2">
            <Button
              variant="export"
              size="sm"
              onClick={() => exportToCsv("Nexa_Aday_Listesi", applicants)}
            >
              Dışa Aktar
            </Button>
            <Button
              variant="add"
              size="sm"
              onClick={() => router.push("/candidate/new")}
            >
              Ekle
            </Button>
          </div>
        </CrudHeaderActions>
      </CrudHeader>

      <CrudList
        data={rows}
        columns={columns}
        hideExportBar
        striped
        actionsWidth="w-[205px]"
        exportFilename="Nexa_Aday_Listesi"
        renderActions={(item) => (
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={loadingInviteId === item.id}
              onClick={() => void handleSendForm(item)}
              className={`w-[92px] text-center px-2.5 py-1 rounded border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                sentIds[item.id]
                  ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                  : "border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50"
              }`}
            >
              {loadingInviteId === item.id
                ? "Üretiliyor..."
                : sentIds[item.id]
                ? "Gönderildi"
                : "Form Gönder"}
            </button>
            <button
              type="button"
              onClick={() => router.push(`/candidate/${item.id}`)}
              className="px-2.5 py-1 rounded border border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Görüntüle
            </button>
          </div>
        )}
      />

      {/* Davet Linki Modalı */}
      {inviteModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-200">
              <div>
                <h3 className="text-base font-bold text-gray-900">Aday Giriş & KVKK Davet Bağlantısı</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {inviteModal.applicantName} ({inviteModal.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteModal(null)}
                className="text-gray-400 hover:text-gray-700 text-lg font-bold px-1 cursor-pointer"
                aria-label="Kapat"
              >
                ✕
              </button>
            </div>

            {inviteModal.alreadyRegistered ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Bu aday için sistemde zaten aktif bir kullanıcı hesabı bulunuyor. Aday doğrudan giriş ekranından
                oturum açabilir; KVKK onayı henüz verilmediyse ilk girişte pop-up otomatik açılır.
              </div>
            ) : (
              <p className="text-xs text-gray-600 leading-relaxed">
                Bu tek kullanımlık bağlantı <strong>{inviteModal.expiresInDays} gün</strong> geçerlidir. Aday linki
                açtığında kendi şifresini belirler ve panele ilk girişinde zorunlu KVKK onay ekranını görür.
              </p>
            )}

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-gray-700">Davet Bağlantısı</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteModal.inviteUrl}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 px-3 py-2 text-xs bg-gray-50 border border-gray-300 rounded-xl text-gray-800 font-mono"
                />
                <Button variant="primary" size="sm" onClick={() => void handleCopyInviteLink()}>
                  Kopyala
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setInviteModal(null)}>
                Kapat
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
