import React from "react";
import Link from "next/link";

interface HomepageCardProps {
  icon: "users" | "exam" | "meeting" | "candidates";
  count: number;
  label: string;
  description: string;
  statLabel: string;
  href: string;
  actionLabel?: string;
}

const iconMap: Record<string, React.ReactNode> = {
  users: (
    <svg width="40" height="40" fill="currentColor" viewBox="0 0 24 24" className="text-black">
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
    </svg>
  ),
  exam: (
    <svg width="38" height="38" fill="currentColor" viewBox="0 0 24 24" className="text-black">
      <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-3 15l-3.5-3.5 1.41-1.41L11 14.17l4.59-4.59L17 11l-6 6zm2-8V3.5L18.5 9H13z" />
    </svg>
  ),
  meeting: (
    <svg width="40" height="40" fill="currentColor" viewBox="0 0 24 24" className="text-black">
      <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
    </svg>
  ),
  candidates: (
    <svg width="40" height="40" fill="currentColor" viewBox="0 0 24 24" className="text-black">
      <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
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
  actionLabel = "Yönet",
}) => {
  return (
    <Link
      href={href}
      className="w-full max-w-[300px] bg-[#F7F7F8] hover:bg-[#F1F2F4] rounded-xl transition-all p-6 flex flex-col gap-5 cursor-pointer group border border-gray-200/80"
    >
      <div className="flex items-center gap-4">
        <div className="flex items-center justify-center shrink-0">
          {iconMap[icon]}
        </div>
        <div>
          <div className="text-3xl font-extrabold text-black leading-none">{count}</div>
          <div className="text-gray-500 text-xs mt-1">{statLabel}</div>
        </div>
      </div>

      <div className="mt-1">
        <div className="text-lg font-medium text-black mb-1">{label}</div>
        <div className="text-gray-500 text-xs leading-relaxed">{description}</div>
      </div>

      <div className="flex justify-end mt-auto pt-2">
        <span className="px-5 py-1.5 rounded bg-[#D9D9D9] group-hover:bg-[#254e7a] group-hover:text-white text-black text-xs font-medium transition-colors">
          {actionLabel}
        </span>
      </div>
    </Link>
  );
};

export default HomepageCard;
