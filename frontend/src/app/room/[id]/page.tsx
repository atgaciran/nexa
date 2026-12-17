"use client";

import React, { Suspense, use, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import "@livekit/components-styles";
import "./room-chat.css";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import ClientLayout from "@/components/layout/ClientLayout";
import { Button } from "@/components/ui/buttons/Button";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

interface RoomSession {
  token: string;
  serverUrl: string;
  roomName: string;
  participantName: string;
  isModerator: boolean;
}

function InterviewRoomContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { currentRole, interviews } = useAuth();

  const [session, setSession] = useState<RoomSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLeft, setHasLeft] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlBarHost, setControlBarHost] = useState<HTMLElement | null>(null);
  const roomContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // LiveKit arayüz metinlerini Türkçeleştir ve alt kontrol çubuğuna Tam Ekran slotunu ekle
  useEffect(() => {
    if (!session || hasLeft || error || !roomContainerRef.current) {
      setControlBarHost(null);
      return;
    }

    const container = roomContainerRef.current;
    let hostEl: HTMLSpanElement | null = null;

    const TR_LABELS: Record<string, string> = {
      Microphone: "Mikrofon",
      Camera: "Kamera",
      "Share screen": "Ekran Paylaş",
      "Stop screen share": "Paylaşımı Durdur",
      Chat: "Sohbet",
      Leave: "Ayrıl",
      Messages: "Mesajlar",
      Send: "Gönder",
      Focus: "Odakla",
      Unfocus: "Odaktan Çık",
      "Start Audio": "Sesi Başlat",
      "Start audio": "Sesi Başlat",
    };

    const localizeLiveKitUi = () => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const trimmed = node.nodeValue?.trim();
        if (trimmed && TR_LABELS[trimmed]) {
          node.nodeValue = TR_LABELS[trimmed];
        }
        node = walker.nextNode();
      }

      const chatInput = container.querySelector<HTMLInputElement>(".lk-chat-form-input");
      if (chatInput && chatInput.placeholder !== "Mesaj yazın...") {
        chatInput.placeholder = "Mesaj yazın...";
      }
    };

    const attachHost = () => {
      const controlBar = container.querySelector(".lk-control-bar");
      if (!controlBar) return;
      const existing = controlBar.querySelector<HTMLSpanElement>("[data-nexa-fullscreen-slot]");
      if (existing) {
        setControlBarHost(existing);
        return;
      }

      hostEl = document.createElement("span");
      hostEl.setAttribute("data-nexa-fullscreen-slot", "true");
      hostEl.style.display = "inline-flex";

      const chatToggle = controlBar.querySelector(".lk-chat-toggle");
      const disconnectBtn = controlBar.querySelector(".lk-disconnect-button");
      const insertBeforeNode = chatToggle || disconnectBtn;

      if (insertBeforeNode) {
        controlBar.insertBefore(hostEl, insertBeforeNode);
      } else {
        controlBar.appendChild(hostEl);
      }
      setControlBarHost(hostEl);
    };

    const syncAll = () => {
      attachHost();
      localizeLiveKitUi();
    };

    syncAll();

    const observer = new MutationObserver(() => {
      syncAll();
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true });

    return () => {
      observer.disconnect();
      hostEl?.remove();
    };
  }, [session, hasLeft, error]);

  const toggleFullscreen = async () => {
    if (!roomContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await roomContainerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  };

  const backPath =
    currentRole === "ADMIN"
      ? "/meetings"
      : currentRole === "TEKNIK_SORUMLU"
      ? "/tech-meetings"
      : "/my-meetings";

  const interview = interviews.find((item) => item.id === resolvedParams.id);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    void api
      .getInterviewToken(resolvedParams.id)
      .then((res) => {
        if (!cancelled) setSession(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Görüşme odasına bağlanılamadı."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [resolvedParams.id]);

  return (
    <ClientLayout>
      <div className="space-y-4 max-w-6xl mx-auto pb-8">
        {/* Üst Görüşme Barı */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-gray-200 px-5 py-3.5 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(backPath)}
              className="p-1.5 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Toplantılara Dön"
            >
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <div>
              <h1 className="text-base font-bold text-gray-900">
                {interview
                  ? `${interview.applicantName} — Online Mülakat`
                  : "Online Mülakat Odası"}
              </h1>
              <p className="text-xs text-gray-500">
                {interview
                  ? `${interview.scheduledDate} • ${interview.scheduledTime}${interview.notes ? ` • ${interview.notes}` : ""}`
                  : "LiveKit Görüntülü Görüşme Odası"}
              </p>
            </div>
          </div>
        </div>

        {/* Oda İçeriği */}
        {isLoading ? (
          <div className="space-y-4">
            <CardSkeleton lines={5} />
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center max-w-xl mx-auto space-y-4 shadow-2xs">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold mx-auto">
              !
            </div>
            <h2 className="text-base font-bold text-gray-900">Görüşme Odası Başlatılamadı</h2>
            <p className="text-xs text-gray-600 leading-relaxed">{error}</p>
            <div className="pt-2">
              <Button variant="primary" size="sm" onClick={() => router.push(backPath)}>
                ← Toplantı Listesine Dön
              </Button>
            </div>
          </div>
        ) : hasLeft ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center max-w-xl mx-auto space-y-4 shadow-2xs">
            <h2 className="text-base font-bold text-gray-900">Görüşmeden Ayrıldınız</h2>
            <p className="text-xs text-gray-600">
              İsterseniz odaya tekrar katılabilir veya toplantı listenize dönebilirsiniz.
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <Button variant="outline" size="sm" onClick={() => setHasLeft(false)}>
                Tekrar Katıl
              </Button>
              <Button variant="primary" size="sm" onClick={() => router.push(backPath)}>
                Toplantılara Dön
              </Button>
            </div>
          </div>
        ) : session ? (
          <div
            ref={roomContainerRef}
            data-lk-theme="default"
            className={`nexa-livekit-room overflow-hidden border border-gray-200 shadow-sm bg-slate-950 ${
              isFullscreen ? "rounded-none border-0 w-screen h-screen" : "rounded-2xl"
            }`}
            style={isFullscreen ? { height: "100vh", width: "100vw" } : { height: "75vh", minHeight: "520px" }}
          >
            <LiveKitRoom
              token={session.token}
              serverUrl={session.serverUrl}
              connect={true}
              video={true}
              audio={true}
              onDisconnected={() => setHasLeft(true)}
              style={{ height: "100%" }}
            >
              <VideoConference />
            </LiveKitRoom>
            {controlBarHost &&
              createPortal(
                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  title={isFullscreen ? "Tam Ekrandan Çık (ESC)" : "Tam Ekran"}
                  aria-label={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
                  className="lk-button"
                >
                  {isFullscreen ? (
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                    </svg>
                  )}
                  <span>{isFullscreen ? "Küçült" : "Tam Ekran"}</span>
                </button>,
                controlBarHost
              )}
          </div>
        ) : null}
      </div>
    </ClientLayout>
  );
}

export default function InterviewRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <ClientLayout>
          <div className="max-w-5xl mx-auto py-8">
            <CardSkeleton lines={5} />
          </div>
        </ClientLayout>
      }
    >
      <InterviewRoomContent params={params} />
    </Suspense>
  );
}
