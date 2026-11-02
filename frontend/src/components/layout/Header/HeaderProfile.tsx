"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Role } from "@/types";

export default function HeaderProfile() {
  const router = useRouter();
  const { currentUser, currentRole, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Dışarı tıklandığında menüyü kapat
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case "ADMIN":
        return {
          icon: "👑",
          label: "Admin",
          badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
        };
      case "TEKNIK_SORUMLU":
        return {
          icon: "💻",
          label: "Teknik Sorumlu",
          badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
        };
      case "ADAY":
        return {
          icon: "👤",
          label: "Aday",
          badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
        };
      default:
        return {
          icon: "👤",
          label: "Kullanıcı",
          badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        };
    }
  };

  const roleMeta = getRoleBadge(currentRole);

  return (
    <div className="relative flex items-center gap-3 select-none" ref={dropdownRef}>
      {/* Profil Butonu / Menü Tetikleyicisi */}
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="group flex items-center gap-2.5 p-1 rounded-2xl hover:bg-gray-100 transition-all cursor-pointer text-left"
        title="Hesap menüsü ve profilim"
        aria-expanded={isDropdownOpen}
      >
        {/* Kullanıcı Metin Bilgileri */}
        <div className="flex flex-col items-end hidden md:flex text-right">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-gray-900 group-hover:text-[#0d428c] transition-colors leading-tight">
              {currentUser.name}
            </span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${roleMeta.badgeClass}`}
            >
              {roleMeta.icon} {roleMeta.label}
            </span>
          </div>
          <span className="text-[11px] text-gray-400 group-hover:text-gray-600 transition-colors leading-tight mt-0.5">
            {currentUser.email}
          </span>
        </div>

        {/* Profil Avatar İkonu */}
        <div className="relative">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#0d428c] to-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs border-2 border-white ring-1 ring-gray-200 group-hover:ring-[#0d428c] group-hover:scale-105 transition-all">
            {currentUser.name.charAt(0).toUpperCase()}
          </div>
          {/* Çevrimiçi aktif gösterge */}
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
        </div>

        {/* Ok İkonu */}
        <svg
          className={`w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600 transition-transform hidden sm:block ${
            isDropdownOpen ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Profil Dropdown Menüsü */}
      {isDropdownOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-200/90 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Kullanıcı Başlık Kartı */}
          <div className="p-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#0d428c] to-blue-600 text-white flex items-center justify-center font-bold text-base shadow-xs">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-gray-900 truncate">{currentUser.name}</p>
                <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                <span
                  className={`inline-block mt-1 text-[10px] px-1.5 py-0.2 rounded border font-semibold ${roleMeta.badgeClass}`}
                >
                  {roleMeta.icon} {roleMeta.label}
                </span>
              </div>
            </div>
          </div>

          {/* Menü Seçenekleri */}
          <div className="py-1 space-y-0.5">
            <Link
              href="/profile"
              onClick={() => setIsDropdownOpen(false)}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-gray-700 hover:text-[#0d428c] hover:bg-blue-50/60 rounded-xl transition-all"
            >
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span>Profilim & Bilgilerimi Düzenle</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
            >
              <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              <span>Çıkış Yap</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
