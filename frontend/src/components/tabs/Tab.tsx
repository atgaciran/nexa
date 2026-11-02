import React, { useState, ReactNode } from "react";

export function Panel({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="p-4 bg-white rounded-lg shadow">
      {title && <h2 className="text-lg font-bold mb-2 text-black">{title}</h2>}
      {children}
    </div>
  );
}

export type TabItem = {
  label: string;
  key: string;
  content: ReactNode;
};

export type TabsProps = {
  tabs: TabItem[];
  initialKey?: string;
};

export default function Tabs({ tabs, initialKey }: TabsProps) {
  const [activeKey, setActiveKey] = useState(initialKey || tabs[0]?.key);
  return (
    <div>
      <div className="flex gap-0 mb-0 flex-wrap">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`px-6 py-2 rounded-t-md border border-b-0 cursor-pointer transition-colors text-sm ${
              activeKey === tab.key
                ? "bg-white font-bold text-black border-gray-300"
                : "bg-gray-100 text-gray-500 hover:text-black border-gray-200"
            }`}
            onClick={() => setActiveKey(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="border border-gray-300 rounded-b-md bg-[#F5F6FA] p-6 sm:p-8 min-h-[400px]">
        {tabs.find((tab) => tab.key === activeKey)?.content}
      </div>
    </div>
  );
}

