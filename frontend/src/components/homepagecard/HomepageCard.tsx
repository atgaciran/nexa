import React from "react";
import Link from "next/link";

interface HomepageCardProps {
  icon: "users" | "exam" | "meeting" | "candidates";
  count: number;
  label: string;
  description: string;
  statLabel: string;
  href: string;
}

const iconMap: Record<string, React.ReactNode> = {
  users: (
    <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-black">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-5.13a4 4 0 11-8 0 4 4 0 018 0zm6 8v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a6 6 0 0112 0z"
      />
    </svg>
  ),
  exam: (
    <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-black">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 17v-2a2 2 0 012-2h2a2 2 0 012 2v2m-6 4h6a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  ),
  meeting: (
    <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-black">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M4 6h16M4 10h16M4 14h16M4 18h16"
      />
    </svg>
  ),
  candidates: (
    <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-black">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  ),
};

const HomepageCard: React.FC<HomepageCardProps> = ({
  icon,
  count,
  label,
  description,
  statLabel,
  href,
}) => {
  return (
    <Link
      href={href}
      className="w-full max-w-sm bg-white rounded-xl shadow hover:shadow-lg transition-shadow p-5 sm:p-6 flex flex-col gap-4 cursor-pointer group border border-gray-100 hover:border-gray-300"
    >
      <div className="flex items-center gap-3">
        <div className="bg-gray-100 rounded-full p-2 flex items-center justify-center">
          {iconMap[icon]}
        </div>
        <div>
          <div className="text-2xl font-bold text-black">{count}</div>
          <div className="text-gray-500 text-sm">{statLabel}</div>
        </div>
      </div>

      <div className="mt-2">
        <div className="text-lg font-semibold text-black mb-1">{label}</div>
        <div className="text-gray-600 text-sm">{description}</div>
      </div>

      <div className="flex justify-end mt-auto">
        <span className="text-black group-hover:translate-x-1 transition-transform">
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </Link>
  );
};

export default HomepageCard;

