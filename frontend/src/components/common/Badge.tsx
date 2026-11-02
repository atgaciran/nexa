import React from 'react';
import { ApplicantStatus, Role, ExamType } from '@/types';

export function StatusBadge({ status }: { status: ApplicantStatus }) {
  const configs: Record<ApplicantStatus, { label: string; bg: string; text: string; dot: string }> = {
    YENI_BASVURU: {
      label: 'Yeni Başvuru',
      bg: 'bg-blue-50 border-blue-200',
      text: 'text-blue-700',
      dot: 'bg-blue-500',
    },
    ON_GORUSME: {
      label: 'Ön Görüşme',
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-700',
      dot: 'bg-amber-500',
    },
    SINAV_ASAMASINDA: {
      label: 'Sınav Aşamasında',
      bg: 'bg-purple-50 border-purple-200',
      text: 'text-purple-700',
      dot: 'bg-purple-500',
    },
    MULAKAT_ASAMASINDA: {
      label: 'Mülakat Aşamasında',
      bg: 'bg-indigo-50 border-indigo-200',
      text: 'text-indigo-700',
      dot: 'bg-indigo-500',
    },
    KABUL_EDILDI: {
      label: 'Kabul Edildi',
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
      dot: 'bg-emerald-500',
    },
    REDDEDILDI: {
      label: 'Reddedildi',
      bg: 'bg-rose-50 border-rose-200',
      text: 'text-rose-700',
      dot: 'bg-rose-500',
    },
  };

  const conf = configs[status] || configs.YENI_BASVURU;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${conf.bg} ${conf.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${conf.dot}`} />
      {conf.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const configs: Record<Role, { label: string; bg: string; text: string }> = {
    ADMIN: {
      label: 'Yönetici (Admin)',
      bg: 'bg-slate-900 text-white',
      text: '',
    },
    TEKNIK_SORUMLU: {
      label: 'Teknik Sorumlu',
      bg: 'bg-[#0d428c] text-white',
      text: '',
    },
    ADAY: {
      label: 'Aday',
      bg: 'bg-emerald-600 text-white',
      text: '',
    },
  };

  const conf = configs[role] || configs.ADAY;

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium shadow-2xs ${conf.bg}`}>
      {conf.label}
    </span>
  );
}

export function ExamTypeBadge({ type }: { type: ExamType }) {
  const configs: Record<ExamType, { label: string; bg: string; text: string }> = {
    KARAKTER: {
      label: 'Karakter Analizi',
      bg: 'bg-purple-100 text-purple-800',
      text: '',
    },
    TEKNIK: {
      label: 'Teknik Değerlendirme',
      bg: 'bg-sky-100 text-sky-800',
      text: '',
    },
    INGILIZCE: {
      label: 'İngilizce Sınavı',
      bg: 'bg-amber-100 text-amber-800',
      text: '',
    },
  };

  const conf = configs[type];

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${conf.bg}`}>
      {conf.label}
    </span>
  );
}

