"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { exportToCSV } from "@/utils/export";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { TableSkeletonRows } from "@/components/ui/Skeleton";

export type Column<T> = {
  key: keyof T | string;
  label: string;
  className?: string;
  render?: (item: T) => React.ReactNode;
  filterType?: "text" | "select" | "dateRange";
  filterOptions?: { value: string; label: string }[];
};

function parseRowDateToYmd(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  const trMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (trMatch) return `${trMatch[3]}-${trMatch[2]}-${trMatch[1]}`;
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  return null;
}

export type FilterOption = { value: string; label: string };

export type FilterConfigItem = {
  name: string;
  label?: string;
  type?: "text" | "select";
  placeholder?: string;
  options?: FilterOption[];
};

export type CrudListProps<T extends Record<string, any>> = {
  data: T[];
  columns: Column<T>[];
  filters?: Record<string, string>;
  setFilters?: React.Dispatch<React.SetStateAction<Record<string, string>>> | ((filters: Record<string, string>) => void);
  filterConfig?: FilterConfigItem[];
  renderActions?: (item: T) => React.ReactNode;
  sortFunction?: (a: T, b: T) => number;
  exportFilename?: string;
  emptyMessage?: string;
  hideExportBar?: boolean;
  striped?: boolean;
  actionsWidth?: string;
  isLoading?: boolean;
  serverPaginated?: boolean;
};

export default function CrudList<T extends Record<string, any>>({
  data,
  columns,
  filters: controlledFilters,
  setFilters: controlledSetFilters,
  filterConfig,
  renderActions,
  sortFunction,
  exportFilename = "export",
  emptyMessage = "Kayıt bulunamadı.",
  hideExportBar = true,
  striped = true,
  actionsWidth = "w-[180px]",
  isLoading,
  serverPaginated = false,
}: CrudListProps<T>) {
  const { isHydrating } = useAuth();
  const { lang } = useLanguage();
  const loading = isLoading ?? isHydrating;
  const [internalFilters, setInternalFilters] = useState<Record<string, string>>({});
  const [openDateCol, setOpenDateCol] = useState<string | null>(null);
  const datePopoverRef = useRef<HTMLDivElement | null>(null);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  useEffect(() => {
    if (!openDateCol) return;
    const handleOutside = (e: MouseEvent) => {
      if (datePopoverRef.current && !datePopoverRef.current.contains(e.target as Node)) {
        setOpenDateCol(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openDateCol]);

  const filters = controlledFilters ?? internalFilters;
  const setFilters = controlledSetFilters ?? setInternalFilters;

  const hasActiveFilters = useMemo(
    () => Object.values(filters).some((v) => v && v !== "" && v !== "ALL") || sortKey !== null,
    [filters, sortKey]
  );

  const handleToggleSort = (colKey: string) => {
    if (sortKey !== colKey) {
      setSortKey(colKey);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else {
      setSortKey(null);
      setSortDir("asc");
    }
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      return Object.entries(filters).every(([key, filterVal]) => {
        if (!filterVal || filterVal === "" || filterVal === "ALL" || filterVal === "|") return true;
        const colDef = columns.find((c) => String(c.key) === key);
        const itemVal = item[key];
        if (itemVal === undefined || itemVal === null) return false;
        if (colDef?.filterType === "dateRange") {
          const [fromDate, toDate] = filterVal.split("|");
          if (!fromDate && !toDate) return true;
          const rowYmd = parseRowDateToYmd(itemVal);
          if (!rowYmd) return false;
          if (fromDate && rowYmd < fromDate) return false;
          if (toDate && rowYmd > toDate) return false;
          return true;
        }
        return String(itemVal).toLowerCase().includes(filterVal.toLowerCase());
      });
    });
  }, [data, filters, columns]);

  const sortedData = useMemo(() => {
    if (sortKey) {
      const toComparableDate = (val: unknown): number | null => {
        if (typeof val !== "string") return null;
        const trimmed = val.trim();
        // DD.MM.YYYY
        const trMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
        if (trMatch) {
          return Date.UTC(Number(trMatch[3]), Number(trMatch[2]) - 1, Number(trMatch[1]));
        }
        // YYYY-MM-DD
        const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
          const ts = Date.parse(trimmed);
          return Number.isNaN(ts) ? null : ts;
        }
        return null;
      };

      return [...filteredData].sort((a, b) => {
        const valA = a[sortKey];
        const valB = b[sortKey];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined || valA === "") return 1;
        if (valB === null || valB === undefined || valB === "") return -1;

        let cmp = 0;
        if (typeof valA === "number" && typeof valB === "number") {
          cmp = valA - valB;
        } else {
          const dateA = toComparableDate(valA);
          const dateB = toComparableDate(valB);
          if (dateA !== null && dateB !== null) {
            cmp = dateA - dateB;
          } else {
            cmp = String(valA).localeCompare(String(valB), "tr", {
              sensitivity: "base",
              numeric: true,
            });
          }
        }
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return sortFunction ? [...filteredData].sort(sortFunction) : filteredData;
  }, [filteredData, sortFunction, sortKey, sortDir]);

  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    if (serverPaginated) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize, serverPaginated]);

  const startIdx = sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(currentPage * pageSize, sortedData.length);

  const handleClearFilters = () => {
    if (filterConfig) {
      setFilters(Object.fromEntries(filterConfig.map((f) => [f.name, ""])));
    } else {
      setFilters({});
    }
    setSortKey(null);
    setSortDir("asc");
    setCurrentPage(1);
  };

  const handleExport = () => {
    exportToCSV(
      sortedData,
      columns.map((c) => ({ key: String(c.key), header: c.label })),
      exportFilename
    );
  };

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
        pages.push(i);
      }
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  }, [currentPage, totalPages]);

  return (
    <div className="w-full space-y-4">
      {!hideExportBar && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-ui-export hover:bg-ui-export-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            title="Verileri CSV formatında indir"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>Dışa Aktar</span>
          </button>
        </div>
      )}

      {/* Tablo */}
      <div className={`${openDateCol ? "overflow-visible" : "overflow-x-auto"} w-full bg-white`}>
        <table className="min-w-full w-full border-collapse">
          <thead>
            <tr className="bg-table-header text-black">
              {columns.map((col) => {
                const colKey = String(col.key);
                const configItem = filterConfig?.find((f) => f.name === colKey);
                const selectOptions = configItem?.options || col.filterOptions;

                return (
                  <th
                    key={colKey}
                    className={`px-3 py-2 text-left text-xs font-bold text-gray-900 align-top ${col.className ?? ""}`}
                  >
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleSort(colKey)}
                        className="flex items-center justify-between gap-1 text-left font-bold text-gray-900 hover:text-ui-primary transition-colors cursor-pointer select-none"
                        title="Sırala"
                      >
                        <span>{col.label}</span>
                        <span className={`text-[10px] ${sortKey === colKey ? "text-ui-primary" : "text-gray-400"}`}>
                          {sortKey === colKey ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
                        </span>
                      </button>
                      {col.filterType === "dateRange" ? (() => {
                        const rawRange = filters[colKey] || "";
                        const [fromVal = "", toVal = ""] = rawRange.split("|");
                        const hasRange = Boolean(fromVal || toVal);
                        const isOpen = openDateCol === colKey;
                        const labelText = hasRange
                          ? `${fromVal || "..."} – ${toVal || "..."}`
                          : "Tarih Aralığı";
                        return (
                          <div className="relative" ref={isOpen ? datePopoverRef : undefined}>
                            <button
                              type="button"
                              onClick={() => setOpenDateCol(isOpen ? null : colKey)}
                              className={`w-full flex items-center justify-between gap-1 border rounded-xs px-2 py-1 text-xs bg-white outline-none font-normal cursor-pointer transition-colors ${
                                hasRange
                                  ? "border-ui-primary text-ui-primary font-medium"
                                  : "border-gray-500/70 text-gray-500 hover:border-ui-primary"
                              }`}
                              title="Takvimden tarih aralığı seç"
                            >
                              <span className="truncate">{labelText}</span>
                              <svg className="w-3.5 h-3.5 shrink-0 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </button>
                            {isOpen && (
                              <div className="absolute left-0 top-full mt-1 z-40 w-56 rounded-xl border border-gray-200 bg-white p-3 shadow-lg space-y-2.5 font-normal">
                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-gray-700">Başlangıç Tarihi</label>
                                  <input
                                    type="date"
                                    value={fromVal}
                                    onChange={(e) => {
                                      const next = `${e.target.value}|${toVal}`;
                                      setFilters({ ...filters, [colKey]: next === "|" ? "" : next });
                                      setCurrentPage(1);
                                    }}
                                    className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-800 outline-none focus:border-ui-primary"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="block text-[11px] font-semibold text-gray-700">Bitiş Tarihi</label>
                                  <input
                                    type="date"
                                    value={toVal}
                                    onChange={(e) => {
                                      const next = `${fromVal}|${e.target.value}`;
                                      setFilters({ ...filters, [colKey]: next === "|" ? "" : next });
                                      setCurrentPage(1);
                                    }}
                                    className="w-full rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-800 outline-none focus:border-ui-primary"
                                  />
                                </div>
                                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFilters({ ...filters, [colKey]: "" });
                                      setCurrentPage(1);
                                    }}
                                    className="text-[11px] font-medium text-gray-500 hover:text-gray-800 cursor-pointer"
                                  >
                                    Temizle
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setOpenDateCol(null)}
                                    className="px-2.5 py-1 rounded bg-ui-primary text-white text-[11px] font-semibold hover:bg-ui-primary-hover cursor-pointer"
                                  >
                                    Tamam
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })() : selectOptions ? (
                        <select
                          className="w-full border border-gray-500/70 rounded-xs px-2 py-1 text-xs bg-white text-gray-800 outline-none focus:border-ui-primary font-normal"
                          value={filters[colKey] || ""}
                          onChange={(e) => {
                            setFilters({ ...filters, [colKey]: e.target.value });
                            setCurrentPage(1);
                          }}
                        >
                          <option value="">Tümü</option>
                          {selectOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          placeholder={configItem?.placeholder || ""}
                          className="w-full border border-gray-500/70 rounded-xs px-2 py-1 text-xs bg-white text-gray-800 placeholder-gray-400 outline-none focus:border-ui-primary font-normal"
                          value={filters[colKey] || ""}
                          onChange={(e) => {
                            setFilters({ ...filters, [colKey]: e.target.value });
                            setCurrentPage(1);
                          }}
                        />
                      )}
                    </div>
                  </th>
                );
              })}
              {renderActions && (
                <th className={`px-3 py-2 text-center text-xs font-bold text-gray-900 align-top ${actionsWidth}`}>
                  <div className="flex flex-col items-center gap-1">
                    <span>Eylemler</span>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      disabled={!hasActiveFilters}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-ui-outline-border bg-white text-ui-primary hover:bg-blue-50 disabled:opacity-45 disabled:cursor-default transition-colors cursor-pointer text-[11px] font-medium"
                      title="Filtreleri Temizle"
                    >
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18l-7 8v6l-4 2v-8L3 4zm15 11l3 3m0-3l-3 3" />
                      </svg>
                      <span>Temizle</span>
                    </button>
                  </div>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableSkeletonRows
                columns={columns.length + (renderActions ? 1 : 0)}
                rows={5}
              />
            ) : paginatedData.length > 0 ? (
              paginatedData.map((item, idx) => (
                <tr
                  key={(item as any).id || idx}
                  className={`border-b border-gray-200/80 transition-colors hover:bg-blue-50/40 ${
                    striped && idx % 2 === 1 ? "bg-table-stripe" : "bg-white"
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={`px-3 py-3 text-xs font-medium text-gray-900 align-middle ${col.className ?? ""}`}
                    >
                      {col.render
                        ? col.render(item)
                        : item[col.key as keyof T] !== undefined && item[col.key as keyof T] !== null
                        ? String(item[col.key as keyof T])
                        : "-"}
                    </td>
                  ))}
                  {renderActions && (
                    <td className={`px-3 py-2.5 text-xs align-middle ${actionsWidth}`}>
                      {renderActions(item)}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length + (renderActions ? 1 : 0)}
                  className="text-center py-10 text-gray-400 text-sm bg-white"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Alt Bilgi + Numaralı Sayfalama */}
      {!serverPaginated && <div className="space-y-4 pt-1">
        <div className="text-xs text-gray-600">
          {lang === "en"
            ? `Showing ${startIdx}-${endIdx} of ${sortedData.length} results.`
            : `${sortedData.length} sonuçtan ${startIdx}-${endIdx} arası gösteriliyor.`}
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 rounded bg-ui-cancel hover:bg-ui-cancel-hover text-gray-800 disabled:opacity-50 disabled:pointer-events-none cursor-pointer font-medium"
          >
            Önceki
          </button>

          {pageNumbers.map((page, i) =>
            page === "..." ? (
              <span
                key={`ellipsis-${i}`}
                className="w-8 h-8 flex items-center justify-center rounded border border-ui-outline-border text-gray-600"
              >
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded font-semibold transition-colors cursor-pointer ${
                  currentPage === page
                    ? "bg-ui-primary text-white"
                    : "border border-ui-outline-border bg-white text-ui-primary hover:bg-blue-50"
                }`}
              >
                {page}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-3 py-1.5 rounded text-gray-800 hover:bg-gray-200 disabled:opacity-40 disabled:pointer-events-none cursor-pointer font-medium"
          >
            Sonraki
          </button>
        </div>
      </div>}
    </div>
  );
}
