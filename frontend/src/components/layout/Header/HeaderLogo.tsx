import React from "react";
import Image from "next/image";
import Link from "next/link";

type Props = {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
};

export default function HeaderLogo({ collapsed, setCollapsed }: Props) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        className="cursor-pointer text-xl text-gray-700 hover:text-black p-1 rounded-lg hover:bg-gray-100 transition-colors focus:outline-none"
        onClick={() => setCollapsed(!collapsed)}
        aria-label={collapsed ? "Menüyü Aç" : "Menüyü Kapat"}
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <Link href="/admin-dashboard" className="flex items-center gap-2.5">
        <Image
          src="/logo-icon.svg"
          alt="Nexa"
          width={32}
          height={33}
          priority
          style={{ height: "32px", width: "auto" }}
        />
        <Image
          src="/logo-wordmark.svg"
          alt="Nexa"
          width={78}
          height={24}
          priority
          className="hidden sm:block"
          style={{ height: "24px", width: "auto" }}
        />
      </Link>
    </div>
  );
}
