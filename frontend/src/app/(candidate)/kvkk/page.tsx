"use client";

import React, { useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/buttons/Button";

export default function CandidateKVKKPage() {
  const { currentApplicant, approveKVKK } = useAuth();
  const [isChecked, setIsChecked] = useState(currentApplicant?.kvkkApproved || false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(currentApplicant?.kvkkApproved || false);
  const textRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = textRef.current;
    if (el) {
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5;
      if (atBottom) {
        setScrolledToEnd(true);
      }
    }
  };

  const handleApprove = () => {
    if (!currentApplicant || !isChecked) return;
    approveKVKK(currentApplicant.id);
    setIsSuccess(true);
  };

  const isApproved = currentApplicant?.kvkkApproved || isSuccess;

  return (
    <main className="flex-1 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">KVKK Aydınlatma & Açık Rıza Metni</h1>
          <p className="text-sm text-gray-600 mt-1">
            6698 Sayılı Kişisel Verilerin Korunması Kanunu uyarınca aday başvuru ve değerlendirme rıza beyanı.
          </p>
        </div>

        <div className="bg-white rounded shadow p-6 border border-gray-200 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-black">Onay Durumunuz:</span>
              {isApproved ? (
                <span className="px-2.5 py-1 rounded text-xs font-bold bg-green-100 text-green-800 border border-green-200">
                  ✓ Onaylandı
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  Onay Bekleniyor
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400">Belge: KVKK-2026-NX</span>
          </div>

          <div
            ref={textRef}
            onScroll={handleScroll}
            className="max-h-80 overflow-y-auto p-4 rounded bg-gray-50 border border-gray-200 text-sm text-gray-700 space-y-3 leading-relaxed"
          >
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında, kişisel verileriniz şirketimiz tarafından işlenmektedir. Kişisel verilerinizin işlenme amaçları, aktarılacağı kişiler, toplanma yöntemleri ve haklarınız hakkında detaylı bilgiye aşağıdaki metinden ulaşabilirsiniz.
            </p>
            <h4 className="font-bold text-black">1. Veri Sorumlusu</h4>
            <p>
              Şirketimiz, KVKK kapsamında veri sorumlusu sıfatıyla hareket etmektedir.
            </p>

            <h4 className="font-bold text-black">2. Kişisel Verilerin İşlenme Amaçları</h4>
            <p>
              Başvuru süreçlerinin yürütülmesi, yetkinlik sınavları, çevrimiçi mülakat kayıtları, iletişim faaliyetlerinin gerçekleştirilmesi ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenmektedir.
            </p>

            <h4 className="font-bold text-black">3. Kişisel Verilerin Aktarılması</h4>
            <p>
              Yasal zorunluluklar ve yetkili kamu kurumları ile sınırlı olmak üzere aktarılabilir. Üçüncü taraflarla ticari amaçla paylaşılmaz.
            </p>

            <h4 className="font-bold text-black">4. Toplama Yöntemi ve Hukuki Sebep</h4>
            <p>
              Başvuru formları, elektronik sınav ortamları ve mülakat platformları üzerinden toplanmaktadır.
            </p>

            <h4 className="font-bold text-black">5. KVKK'nın 11. Maddesi Kapsamındaki Haklarınız</h4>
            <p>
              Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, silinmesini veya düzeltilmesini talep etme gibi kanuni haklara sahipsiniz.
            </p>

            <p className="pt-2 font-semibold text-black">
              Metni onaylayabilmek için lütfen metnin sonuna kadar kaydırınız.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="kvkk-check"
                checked={isChecked || isApproved}
                disabled={isApproved || !scrolledToEnd}
                onChange={(e) => setIsChecked(e.target.checked)}
                className="w-4 h-4 accent-[#0d428c] cursor-pointer disabled:cursor-not-allowed"
              />
              <label htmlFor="kvkk-check" className="text-sm text-gray-800 cursor-pointer select-none">
                KVKK metnini okudum, anladım ve onaylıyorum.
              </label>
            </div>

            {!scrolledToEnd && !isApproved && (
              <p className="text-xs text-amber-600 italic">
                * Onay kutusunu etkinleştirmek için lütfen yukarıdaki metni sonuna kadar kaydırınız.
              </p>
            )}

            {isApproved ? (
              <div className="p-3 bg-green-50 border border-green-200 rounded text-sm font-semibold text-green-800 text-center">
                ✓ Açık rıza beyanınız sisteme kaydedilmiştir.
              </div>
            ) : (
              <div className="flex justify-end">
                <Button
                  variant="save"
                  size="sm"
                  disabled={!isChecked || !scrolledToEnd}
                  onClick={handleApprove}
                >
                  Onayla
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
