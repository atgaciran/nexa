"use client";

import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-slate-200/80 ${className}`}
    />
  );
}

export function TableSkeletonRows({
  columns,
  rows = 5,
}: {
  columns: number;
  rows?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx} className="border-b border-gray-200/80 bg-white">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <td key={colIdx} className="px-3 py-3.5">
              <Skeleton
                className={`h-3.5 ${
                  colIdx === 0 ? "w-20" : colIdx === columns - 1 ? "w-24 mx-auto" : "w-3/4"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function DetailSkeleton() {
  return (
    <div className="max-w-5xl mx-auto pt-2 pb-10 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <Skeleton className="w-48 h-7" />
          <Skeleton className="w-24 h-6 rounded-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="w-24 h-8 rounded-lg" />
          <Skeleton className="w-24 h-8 rounded-lg" />
        </div>
      </div>

      <div className="bg-surface-panel rounded-xl p-6 space-y-5">
        <div className="flex justify-between items-center">
          <Skeleton className="w-36 h-5" />
          <Skeleton className="w-28 h-8 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <Skeleton className="w-24 h-4 shrink-0" />
              <Skeleton className="flex-1 h-8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
      <Skeleton className="w-1/3 h-4" />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton key={idx} className={`h-3.5 ${idx === lines - 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}
