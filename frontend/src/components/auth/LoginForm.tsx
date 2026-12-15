"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import NexaBrand from "@/components/common/NexaBrand";
import { useAuth } from "@/context/AuthContext";
import { isRemoteApiEnabled } from "@/lib/api";

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identifierFocused, setIdentifierFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isIdentifierActive = identifierFocused || identifier.length > 0;
  const isPasswordActive = passwordFocused || password.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    const result = await login(identifier, password);

    if (result.success && result.targetPath) {
      router.push(result.targetPath);
    } else {
      setIsLoading(false);
      setErrorMessage(
        result.error ||
          (isRemoteApiEnabled
            ? "E-posta veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin."
            : "Kullanıcı adı veya şifre hatalı. Lütfen geçerli bir hesap giriniz (Örn: tolga@nexa.com, yakup@nexa.com, zeynep.kaya@example.com).")
      );
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto">
      {/* Off-white (Kırık Beyaz) Card */}
      <div className="rounded-2xl bg-[#fafafa] border border-slate-200/90 p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-all">
        {/* Brand: Icon & Wordmark */}
        <div className="flex justify-center mb-8">
          <NexaBrand iconSize={44} />
        </div>

        {/* Hata Bildirimi */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 leading-relaxed animate-in fade-in">
            {errorMessage}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Identifier Input */}
          <div className="relative">
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              onFocus={() => setIdentifierFocused(true)}
              onBlur={() => setIdentifierFocused(false)}
              className="peer w-full rounded-xl bg-white border border-slate-300 px-4 pt-5 pb-1.5 text-sm text-slate-800 outline-none transition-colors duration-200 focus:border-[#0d428c] focus:ring-1 focus:ring-[#0d428c]/20"
            />
            <label
              htmlFor="identifier"
              className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
                isIdentifierActive
                  ? "top-1.5 text-[11px] font-medium text-[#0d428c]"
                  : "top-3.5 text-sm text-slate-400"
              }`}
            >
              Kullanıcı adı veya e-posta
            </label>
          </div>

          {/* Password Input */}
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              className="peer w-full rounded-xl bg-white border border-slate-300 pl-4 pr-11 pt-5 pb-1.5 text-sm text-slate-800 outline-none transition-colors duration-200 focus:border-[#0d428c] focus:ring-1 focus:ring-[#0d428c]/20"
            />
            <label
              htmlFor="password"
              className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
                isPasswordActive
                  ? "top-1.5 text-[11px] font-medium text-[#0d428c]"
                  : "top-3.5 text-sm text-slate-400"
              }`}
            >
              Şifre
            </label>

            {/* Toggle Password Visibility */}
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none cursor-pointer"
              tabIndex={-1}
              aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
            >
              {showPassword ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.75}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                  />
                </svg>
              )}
            </button>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-gradient-to-r from-[#05023a] via-[#0d428c] to-[#0d7dcd] hover:from-[#081662] hover:via-[#0d76b6] hover:to-[#03f3e9] py-3 px-4 text-sm font-semibold text-white shadow-md shadow-[#0d7dcd]/20 transition-all duration-300 hover:shadow-lg hover:shadow-[#03f3e9]/25 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 disabled:pointer-events-none cursor-pointer"
            >
              {isLoading ? "Giriş Yapılıyor..." : "Giriş Yap"}
            </button>
          </div>
        </form>

        {/* Bilgilendirme Notu (Yalnızca Mock Modda Gösterilir) */}
        {!isRemoteApiEnabled && (
          <div className="mt-6 pt-5 border-t border-slate-200/80 text-center">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Rol bazlı giriş için e-posta veya rol adı kullanabilirsiniz:
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[10px] text-slate-600 font-medium">
              <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-md">
                👑 Admin: tolga@nexa.com
              </span>
              <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md">
                💻 Teknik: yakup@nexa.com
              </span>
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md">
                👤 Aday: zeynep.kaya@example.com
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
