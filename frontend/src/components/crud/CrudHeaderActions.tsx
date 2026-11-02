import React from "react";

type CrudHeaderActionsProps = {
  children?: React.ReactNode;
};

export default function CrudHeaderActions({ children }: CrudHeaderActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {children}
    </div>
  );
}

