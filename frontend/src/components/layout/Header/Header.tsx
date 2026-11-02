"use client";

import React from "react";
import HeaderLogo from "./HeaderLogo";
import HeaderProfile from "./HeaderProfile";

type HeaderProps = {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
};

export default function Header({ collapsed, setCollapsed }: HeaderProps) {
  return (
    <header className="h-16 flex items-center justify-between px-5 py-4 border-b border-b-gray-200 bg-white z-20 shrink-0">
      <HeaderLogo collapsed={collapsed} setCollapsed={setCollapsed} />
      <HeaderProfile />
    </header>
  );
}
