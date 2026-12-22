"use client";

import React from "react";
import { useLanguage } from "@/context/LanguageContext";

export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      data-no-translate="true"
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-xl bg-gray-100 border border-gray-200 p-0.5 text-xs font-bold select-none ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang("tr")}
        aria-pressed={lang === "tr"}
        className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
          lang === "tr"
            ? "bg-[#0d428c] text-white shadow-2xs"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        TR
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        aria-pressed={lang === "en"}
        className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
          lang === "en"
            ? "bg-[#0d428c] text-white shadow-2xs"
            : "text-gray-600 hover:text-gray-900"
        }`}
      >
        EN
      </button>
    </div>
  );
}
