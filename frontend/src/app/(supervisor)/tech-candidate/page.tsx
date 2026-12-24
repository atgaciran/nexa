"use client";

import React, { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CrudHeader from "@/components/crud/CrudHeader";
import CrudHeaderActions from "@/components/crud/CrudHeaderActions";
import CrudList, { Column } from "@/components/crud/CrudList";
import { Button } from "@/components/ui/buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { api, type ApplicantCvFilters } from "@/lib/api";
import { exportToCsv } from "@/utils/export";
import { Applicant } from "@/types";

type SupervisorCandidateRow = Applicant & {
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

export default function SupervisorCandidatePage() {
  const router = useRouter();
  const { applicants } = useAuth();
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

  const rows: SupervisorCandidateRow[] = visibleApplicants.map((a) => ({
    ...a,
    formStatusLabel: a.kvkkApproved ? "Onaylandı" : "Bekliyor",
  }));

  const columns: Column<SupervisorCandidateRow>[] = [
    { key: "createdAt", label: "Eklenme Tarihi", filterType: "dateRange", className: "w-[155px]" },
    { key: "firstName", label: "İsim" },
    { key: "lastName", label: "Soyisim" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Telefon" },
    {
      key: "formStatusLabel",
      label: "Form Durumu",
      filterType: "select",
      filterOptions: [
        { value: "Bekliyor", label: "Bekliyor" },
        { value: "Onaylandı", label: "Onaylandı" },
      ],
      render: (item) => (
        <span className={`text-xs font-medium ${item.kvkkApproved ? "text-emerald-700" : "text-gray-700"}`}>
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
              onClick={() => exportToCsv("Adaylar_Teknik_Havuz", visibleApplicants)}
            >
              {cvQuery ? "Bu Sayfayı Dışa Aktar" : "Dışa Aktar"}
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
                  <label htmlFor={`tech-cv-filter-${key}`}>{label}</label>
                  <span className="flex gap-1">
                    <input
                      id={`tech-cv-filter-${key}`}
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
        columns={columns}
        data={rows}
        serverPaginated={cvQuery !== null}
        isLoading={cvQuery ? isFiltering : undefined}
        hideExportBar
        striped
        actionsWidth="w-[120px]"
        renderActions={(row) => (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => router.push(`/tech-candidate/${row.id}`)}
              className="px-3.5 py-1 rounded border border-[#8FA5BE] bg-white text-[#254e7a] hover:bg-blue-50 text-[11px] font-medium transition-colors cursor-pointer"
            >
              Görüntüle
            </button>
          </div>
        )}
      />
    </div>
  );
}
