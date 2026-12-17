"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import NexaBrand from "@/components/common/NexaBrand";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";

interface InviteInfo {
  applicantId: string;
  applicantName: string;
  email: string;
  appliedPosition: string;
  kvkkApproved: boolean;
}

function CandidateInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { acceptInviteSession } = useAuth();

  const token = searchParams.get("token") || "";
  const [inviteInfo, setInviteInfo] = useState<InviteInfo | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setVerifyError("Geçersiz davet bağlantısı. Lütfen size iletilen linkin tamamını açın.");
      setIsVerifying(false);
      return;
    }

    let cancelled = false;
    setIsVerifying(true);
    setVerifyError(null);

    void api
      .previewInvite(token)
      .then((info) => {
        if (!cancelled) setInviteInfo(info);
      })
      .catch((error) => {
        if (!cancelled) {
          setVerifyError(
            error instanceof Error
              ? error.message
              : "Davet bağlantısı geçersiz veya süresi dolmuş."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (password.length < 8) {
      setFormError("Şifreniz en az 8 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Şifreler birbiriyle eşleşmiyor.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await acceptInviteSession(token, password);
      if (result.success && result.targetPath) {
        toast.success("Hesabınız oluşturuldu. Hoş geldiniz!");
        router.push(result.targetPath);
      } else {
        setFormError(result.error || "Hesap oluşturulamadı.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-[#edf0f5]">
      <div className="w-full max-w-md">
        <div className="rounded-2xl bg-[#fafafa] border border-slate-200/90 p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <div className="flex justify-center mb-6">
            <NexaBrand iconSize={42} />
          </div>

          {isVerifying ? (
            <CardSkeleton lines={4} />
          ) : verifyError ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xl font-bold mx-auto">
                !
              </div>
              <h1 className="text-lg font-bold text-slate-900">Davet Bağlantısı Geçersiz</h1>
              <p className="text-xs text-slate-600 leading-relaxed">{verifyError}</p>
              <Link
                href="/"
                className="inline-block w-full rounded-xl bg-[#0d428c] hover:bg-[#0a3570] py-2.5 px-4 text-sm font-semibold text-white transition-colors"
              >
                Giriş Ekranına Git
              </Link>
            </div>
          ) : inviteInfo ? (
            <div className="space-y-5">
              <div className="text-center space-y-1">
                <h1 className="text-lg font-bold text-slate-900">Aday Hesabınızı Oluşturun</h1>
                <p className="text-xs text-slate-600">
                  Başvuru sürecinizi takip etmek için şifrenizi belirleyip giriş yapın.
                </p>
              </div>

              <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Ad Soyad:</span>
                  <span className="font-semibold text-slate-900">{inviteInfo.applicantName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">E-posta:</span>
                  <span className="font-semibold text-slate-900">{inviteInfo.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pozisyon:</span>
                  <span className="font-semibold text-slate-900">{inviteInfo.appliedPosition}</span>
                </div>
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Yeni Şifre (en az 8 karakter)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-white border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#0d428c] focus:ring-1 focus:ring-[#0d428c]/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Şifre Tekrar
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl bg-white border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-[#0d428c] focus:ring-1 focus:ring-[#0d428c]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#05023a] via-[#0d428c] to-[#0d7dcd] hover:from-[#081662] hover:via-[#0d76b6] hover:to-[#03f3e9] py-3 px-4 text-sm font-semibold text-white shadow-md transition-all disabled:opacity-70 cursor-pointer"
                >
                  {isSubmitting ? "Hesap Oluşturuluyor..." : "Şifreyi Belirle ve Devam Et"}
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export default function CandidateInvitePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-4 bg-[#edf0f5]">
          <div className="w-full max-w-md">
            <CardSkeleton lines={4} />
          </div>
        </main>
      }
    >
      <CandidateInviteContent />
    </Suspense>
  );
}
