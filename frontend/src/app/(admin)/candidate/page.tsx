"use client";

import React, { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, type ApplicantCvFilters } from "@/lib/api";
import { exportToCsv } from "@/utils/export";
import { Applicant } from "@/types";

type CandidateRow = Applicant & {
  formStatusLabel: string;
};

const PAGE_SIZE = 25;
const EMPTY_CV_FILTERS: ApplicantCvFilters = {
  location: "", skills: "", min_experience: "", education: "", cv_text: "",
};
const CV_FILTER_FIELDS = [
  { key: "location", label: "CV Konumu", maxLength: 150 },
  { key: "skills", label: "Beceriler (virgülle ayırın)", maxLength: 300 },
  { key: "min_experience", label: "Minimum Deneyim" },
  { key: "education", label: "Eğitim", maxLength: 150 },
  { key: "cv_text", label: "CV Metninde Ara", maxLength: 150 },
] as const;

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
  const [showCvFilters, setShowCvFilters] = useState(false);
  const [cvFilters, setCvFilters] = useState(EMPTY_CV_FILTERS);
  const [experienceUnit, setExperienceUnit] = useState<"years" | "months">("years");
  const [cvQuery, setCvQuery] = useState<{ filters: ApplicantCvFilters; page: number } | null>(null);
  const [cvResult, setCvResult] = useState<{
    query: NonNullable<typeof cvQuery>; items: Applicant[]; error?: string;
  } | null>(null);
  const [tableVisit, setTableVisit] = useState(0);

  const clearCvFilters = useCallback(() => {
    setCvFilters(EMPTY_CV_FILTERS);
    setExperienceUnit("years");
    setCvQuery(null);
    setCvResult(null);
  }, []);

  useLayoutEffect(() => () => {
    clearCvFilters();
    setShowCvFilters(false);
    setTableVisit((visit) => visit + 1);
  }, [clearCvFilters]);

  // Yazdıkça otomatik CV filtreleme (300ms debounce)
  useEffect(() => {
    const hasFilter = Object.values(cvFilters).some((value) => value.trim() !== "");
    if (!hasFilter) {
      setCvQuery(null);
      setCvResult(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setCvQuery({
        filters: {
          ...cvFilters,
          min_experience:
            experienceUnit === "months" && cvFilters.min_experience !== ""
              ? String(Number(cvFilters.min_experience) / 12)
              : cvFilters.min_experience,
        },
        page: 0,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [cvFilters, experienceUnit]);

  useEffect(() => {
    if (!cvQuery) return;
    const controller = new AbortController();
    api.filterApplicantsByCv(cvQuery.filters, PAGE_SIZE + 1, cvQuery.page * PAGE_SIZE, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setCvResult({ query: cvQuery, items });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setCvResult({
          query: cvQuery,
          items: [],
          error: error instanceof Error ? error.message : "CV filtreleri uygulanamadı.",
        });
      });
    return () => controller.abort();
  }, [cvQuery]);

  const activeResult = cvResult?.query === cvQuery ? cvResult : null;
  const isFiltering = cvQuery !== null && activeResult === null;
  const activeFilterCount = cvQuery
    ? Object.values(cvQuery.filters).filter((v) => v.trim() !== "").length
    : 0;
  const visibleApplicants = cvQuery ? (activeResult?.items.slice(0, PAGE_SIZE) ?? []) : applicants;

  const rows: CandidateRow[] = visibleApplicants.map((a) => ({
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
      filterType: "dateRange",
      className: "w-[155px]",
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
              variant={showCvFilters || activeFilterCount > 0 ? "primary" : "outline"}
              size="sm"
              onClick={() => setShowCvFilters((prev) => !prev)}
            >
              {activeFilterCount > 0 ? `CV Filtrele (${activeFilterCount})` : "CV Filtrele"}
            </Button>
            <Button
              variant="export"
              size="sm"
              disabled={visibleApplicants.length === 0}
              onClick={() => exportToCsv("Nexa_Aday_Listesi", visibleApplicants)}
            >
              {cvQuery ? "Bu Sayfayı Dışa Aktar" : "Dışa Aktar"}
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

      {showCvFilters && (
        <form
          className="space-y-2.5 rounded-xl border border-gray-200 bg-white p-4 shadow-2xs"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900">CV Filtreleri</h2>
            <div className="flex items-center gap-2">
              {isFiltering && (
                <span role="status" className="text-xs text-gray-600">
                  CV sonuçları yükleniyor...
                </span>
              )}
              {activeResult?.error && (
                <span role="alert" className="text-xs text-red-700">
                  {activeResult.error}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col xl:flex-row xl:items-end gap-3">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {CV_FILTER_FIELDS.map(({ key, label, ...field }) => (
                <div key={key} className="flex flex-col gap-1 text-xs font-medium text-gray-700">
                  <label htmlFor={`cv-filter-${key}`}>{label}</label>
                  <span className="flex gap-1">
                    <input
                      id={`cv-filter-${key}`}
                      className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1.5"
                      value={cvFilters[key]}
                      {...(key === "min_experience"
                        ? {
                            type: "number",
                            min: 0,
                            max: experienceUnit === "months" ? 960 : 80,
                            step: experienceUnit === "months" ? 1 : "any",
                          }
                        : { type: "text", ...field })}
                      onChange={(event) => setCvFilters({ ...cvFilters, [key]: event.target.value })}
                    />
                    {key === "min_experience" && (
                      <select
                        aria-label="Deneyim Birimi"
                        value={experienceUnit}
                        className="rounded-md border border-gray-300 px-2"
                        onChange={(event) =>
                          setExperienceUnit(event.target.value === "months" ? "months" : "years")
                        }
                      >
                        <option value="years">Yıl</option>
                        <option value="months">Ay</option>
                      </select>
                    )}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={clearCvFilters}
              disabled={!Object.values(cvFilters).some((v) => v.trim() !== "")}
              title="Filtreleri Temizle"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-ui-outline-border bg-white text-ui-primary hover:bg-blue-50 disabled:opacity-45 disabled:cursor-default transition-colors cursor-pointer text-xs font-medium shrink-0 h-[34px]"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18l-7 8v6l-4 2v-8L3 4zm15 11l3 3m0-3l-3 3" />
              </svg>
              <span>Temizle</span>
            </button>
          </div>
        </form>
      )}

      <CrudList
        key={tableVisit}
        data={rows}
        serverPaginated={cvQuery !== null}
        isLoading={cvQuery ? isFiltering : undefined}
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

      {cvQuery && activeResult && !activeResult.error && (
        <nav aria-label="CV sonuç sayfaları" className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={cvQuery.page === 0}
            onClick={() => setCvQuery({ ...cvQuery, page: cvQuery.page - 1 })}
          >
            Önceki
          </Button>
          <span className="text-xs tabular-nums">{cvQuery.page + 1}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={activeResult.items.length <= PAGE_SIZE}
            onClick={() => setCvQuery({ ...cvQuery, page: cvQuery.page + 1 })}
          >
            Sonraki
          </Button>
        </nav>
      )}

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
