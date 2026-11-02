import React from 'react';
import Link from 'next/link';

interface SidebarLinkProps {
  href: string;
  title: string;
  isActive: boolean;
  badge?: string;
  icon: (active: boolean) => React.ReactNode;
}

export const SidebarLink: React.FC<SidebarLinkProps> = ({
  href,
  title,
  isActive,
  badge,
  icon,
}) => {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
        isActive
          ? 'bg-[#0d428c]/10 text-[#0d428c] font-semibold shadow-2xs'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
      }`}
    >
      <div className="flex items-center gap-3">
        {icon(isActive)}
        <span>{title}</span>
      </div>
      {badge && (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
            isActive ? 'bg-[#0d428c] text-white' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {badge}
        </span>
      )}
    </Link>
  );
};

