"use client";

import React, { useState, useMemo } from "react";
import { exportToCSV } from "@/utils/export";

export type Column<T> = {
  key: keyof T | string;
  label: string;
  className?: string;
  render?: (item: T) => React.ReactNode;
  filterType?: "text" | "select";
  filterOptions?: { value: string; label: string }[];
};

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
}: CrudListProps<T>) {
  const [internalFilters, setInternalFilters] = useState<Record<string, string>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filters = controlledFilters ?? internalFilters;
  const setFilters = controlledSetFilters ?? setInternalFilters;

  // Filtreleme
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      return Object.entries(filters).every(([key, filterVal]) => {
        if (!filterVal || filterVal === "" || filterVal === "ALL") return true;
        const itemVal = item[key];
        if (itemVal === undefined || itemVal === null) return false;
        return String(itemVal).toLowerCase().includes(filterVal.toLowerCase());
      });
    });
  }, [data, filters]);

  // Sıralama
  const sortedData = useMemo(() => {
    return sortFunction ? [...filteredData].sort(sortFunction) : filteredData;
  }, [filteredData, sortFunction]);

  // Sayfalama
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const handleClearFilters = () => {
    if (filterConfig) {
      setFilters(Object.fromEntries(filterConfig.map((f) => [f.name, ""])));
    } else {
      setFilters({});
    }
    setCurrentPage(1);
  };

  const handleExport = () => {
    exportToCSV(
      sortedData,
      columns.map((c) => ({ key: String(c.key), header: c.label })),
      exportFilename
    );
  };

  return (
    <div className="w-full space-y-2">
      {/* Üst Export Barı */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs cursor-pointer"
          title="Verileri CSV formatında indir"
        >
          <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>Dışa Aktar (CSV)</span>
        </button>
      </div>

      {/* Tablo Kartı */}
      <div className="overflow-x-auto w-full bg-white rounded shadow-sm border border-gray-200 mb-1">
        <table className="min-w-full w-full table-fixed">
          <thead>
            <tr>
              {columns.map((col) => {
                const colKey = String(col.key);
                const configItem = filterConfig?.find((f) => f.name === colKey);
                const selectOptions = configItem?.options || col.filterOptions;

                return (
                  <th
                    key={colKey}
                    className={`px-4 py-2.5 text-left border-b border-gray-200 bg-gray-100 text-sm text-black align-top ${col.className ?? ""}`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="font-semibold">{col.label}</span>
                      {selectOptions ? (
                        <select
                          className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 outline-none focus:border-[#0d428c]"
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
                          placeholder={configItem?.placeholder || "Filtrele..."}
                          className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-800 placeholder-gray-400 outline-none focus:border-[#0d428c]"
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
                <th className="px-4 py-2.5 border-b border-gray-200 text-sm text-black align-top bg-gray-100 w-[140px]">
                  <div className="flex flex-col gap-1.5">
                    <span className="font-semibold text-xs">İşlemler</span>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="border border-gray-300 rounded px-2 py-1 text-xs bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                      title="Tüm filtreleri sıfırla"
                    >
                      Temizle
                    </button>
                  </div>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item, idx) => (
                <tr key={(item as any).id || idx} className="hover:bg-gray-50 border-b border-gray-200 transition-colors">
                  {columns.map((col) => (
                    <td
                      key={String(col.key)}
                      className={`px-4 py-3 text-sm text-gray-800 align-middle ${col.className ?? ""}`}
                    >
                      {col.render ? col.render(item) : (item[col.key as keyof T] !== undefined ? String(item[col.key as keyof T]) : "-")}
                    </td>
                  ))}
                  {renderActions && (
                    <td className="px-4 py-3 text-sm align-middle w-[140px]">
                      {renderActions(item)}
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length + (renderActions ? 1 : 0)}
                  className="text-center py-10 text-gray-400 text-sm"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sayfalama Barı */}
      <div className="p-3 bg-white border border-gray-200 rounded shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <span>Toplam <b>{sortedData.length}</b> kayıt</span>
          <span>•</span>
          <label className="flex items-center gap-1">
            <span>Sayfa başı:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white border border-gray-300 rounded px-2 py-1 text-gray-700 outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            Önceki
          </button>
          <span className="px-2 font-medium">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            Sonraki
          </button>
        </div>
      </div>
    </div>
  );
}
