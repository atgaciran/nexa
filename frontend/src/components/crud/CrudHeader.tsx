import React from "react";

type CrudHeaderProps = {
  title: string;
  children?: React.ReactNode;
  className?: string;
};

export default function CrudHeader({ title, children, className }: CrudHeaderProps) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 ${className ?? ""}`}>
      <h2 className="text-xl font-semibold text-black">{title}</h2>
      <div>{children}</div>
    </div>
  );
}

