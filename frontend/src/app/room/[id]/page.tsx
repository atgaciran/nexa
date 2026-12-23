"use client";

import React, { Suspense, use, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import "@livekit/components-styles";
import "./room-chat.css";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import ClientLayout from "@/components/layout/ClientLayout";
import { Button } from "@/components/ui/buttons/Button";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useToast } from "@/context/ToastContext";
import { api } from "@/lib/api";

interface RoomSession {
  token: string;
  serverUrl: string;
  roomName: string;
  participantName: string;
  isModerator: boolean;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function InterviewRoomContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { currentRole, interviews } = useAuth();
  const { lang } = useLanguage();
  const toast = useToast();

  const [session, setSession] = useState<RoomSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLeft, setHasLeft] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlBarHost, setControlBarHost] = useState<HTMLElement | null>(null);
  const roomContainerRef = useRef<HTMLDivElement | null>(null);

  // Video kayıt state & refs
  const [isRecording, setIsRecording] = useState(false);
  const [isUploadingRecording, setIsUploadingRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [savedRecordingsCount, setSavedRecordingsCount] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const activeStreamsRef = useRef<MediaStream[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recordStartTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - recordStartTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const cleanupRecordingStreams = useCallback(() => {
    activeStreamsRef.current.forEach((stream) => {
      stream.getTracks().forEach((track) => track.stop());
    });
    activeStreamsRef.current = [];
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    if (isRecording || isUploadingRecording) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      toast.error("Tarayıcınız ekran/toplantı video kaydını desteklemiyor.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 24, max: 30 } },
        audio: true,
        // @ts-expect-error Chromium-only hint to preselect current meeting tab
        preferCurrentTab: true,
      });

      const streamsToCleanup: MediaStream[] = [displayStream];
      const tracks: MediaStreamTrack[] = [...displayStream.getVideoTracks()];

      // Sekme sesi + mikrofon sesini mümkünse tek akışta birleştir
      let micStream: MediaStream | null = null;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamsToCleanup.push(micStream);
      } catch {
        // Mikrofon izni yoksa sadece sekme sesiyle devam et
      }

      const displayAudioTracks = displayStream.getAudioTracks();
      const micAudioTracks = micStream ? micStream.getAudioTracks() : [];

      if (displayAudioTracks.length > 0 && micAudioTracks.length > 0) {
        const audioCtx = new AudioContext();
        audioContextRef.current = audioCtx;
        const destination = audioCtx.createMediaStreamDestination();
        audioCtx.createMediaStreamSource(new MediaStream(displayAudioTracks)).connect(destination);
        audioCtx.createMediaStreamSource(new MediaStream(micAudioTracks)).connect(destination);
        tracks.push(...destination.stream.getAudioTracks());
      } else if (displayAudioTracks.length > 0) {
        tracks.push(...displayAudioTracks);
      } else if (micAudioTracks.length > 0) {
        tracks.push(...micAudioTracks);
      }

      activeStreamsRef.current = streamsToCleanup;
      const combinedStream = new MediaStream(tracks);

      const preferredMimeTypes = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ];
      const supportedMimeType = preferredMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = supportedMimeType
        ? new MediaRecorder(combinedStream, { mimeType: supportedMimeType })
        : new MediaRecorder(combinedStream);

      recordedChunksRef.current = [];
      recordStartTimeRef.current = Date.now();
      setRecordingSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const duration = Math.max(1, Math.round((Date.now() - recordStartTimeRef.current) / 1000));
        const chunks = recordedChunksRef.current;
        recordedChunksRef.current = [];
        mediaRecorderRef.current = null;
        setIsRecording(false);
        cleanupRecordingStreams();

        if (chunks.length === 0) return;

        const mimeType = recorder.mimeType || "video/webm";
        const blob = new Blob(chunks, { type: mimeType });
        const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        const fileName = `mulakat-kaydi-${stamp}.webm`;

        setIsUploadingRecording(true);
        try {
          await api.uploadInterviewRecording(resolvedParams.id, blob, fileName, duration);
          setSavedRecordingsCount((prev) => prev + 1);
          toast.success("Toplantı video kaydı sunucuya ve veritabanına kaydedildi.");
        } catch (uploadErr) {
          toast.error(
            uploadErr instanceof Error
              ? uploadErr.message
              : "Video kaydı yüklenirken hata oluştu."
          );
        } finally {
          setIsUploadingRecording(false);
        }
      };

      // Kullanıcı tarayıcı çubuğundan paylaşımı durdurursa kaydı da sonlandırıp yükle
      displayStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
      });

      mediaRecorderRef.current = recorder;
      recorder.start(1000);
      setIsRecording(true);
      toast.info("Toplantı video kaydı başlatıldı.");
    } catch (err) {
      cleanupRecordingStreams();
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        toast.info("Video kaydı iptal edildi.");
      } else {
        toast.error("Video kaydı başlatılamadı.");
      }
    }
  }, [cleanupRecordingStreams, isRecording, isUploadingRecording, resolvedParams.id, toast]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      cleanupRecordingStreams();
    };
  }, [cleanupRecordingStreams]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Alt kontrol çubuğu özel buton slotu ve sohbet genişlik tutamacını bir kez bağla (TR/EN değişince yeri oynamaz)
  useEffect(() => {
    if (!session || hasLeft || error || !roomContainerRef.current) {
      setControlBarHost(null);
      return;
    }

    const container = roomContainerRef.current;
    let hostEl: HTMLSpanElement | null = null;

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
      hostEl.style.gap = "0.4rem";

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

    const attachChatResizer = () => {
      const chatPanel = container.querySelector<HTMLElement>(".lk-chat");
      if (!chatPanel || chatPanel.querySelector("[data-nexa-chat-resizer]")) return;

      const handle = document.createElement("div");
      handle.setAttribute("data-nexa-chat-resizer", "true");
      handle.className = "nexa-chat-resizer";
      handle.title = "Sohbet genişliğini sürükleyerek ayarla";

      handle.addEventListener("pointerdown", (startEvent) => {
        startEvent.preventDefault();
        const startX = startEvent.clientX;
        const startWidth = chatPanel.getBoundingClientRect().width;
        const maxWidth = Math.max(360, Math.floor(container.getBoundingClientRect().width * 0.65));
        handle.setAttribute("data-dragging", "true");
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";

        const onMove = (moveEvent: PointerEvent) => {
          const delta = startX - moveEvent.clientX;
          const nextWidth = Math.min(maxWidth, Math.max(260, Math.round(startWidth + delta)));
          container.style.setProperty("--nexa-chat-width", `${nextWidth}px`);
        };

        const onUp = () => {
          handle.removeAttribute("data-dragging");
          document.body.style.cursor = "";
          document.body.style.userSelect = "";
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      chatPanel.appendChild(handle);
    };

    const syncSlots = () => {
      attachHost();
      attachChatResizer();
    };

    syncSlots();
    const observer = new MutationObserver(() => syncSlots());
    observer.observe(container, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      hostEl?.remove();
    };
  }, [session, hasLeft, error]);

  // LiveKit arayüz metinlerini seçili dile göre (TR / EN) senkronize et
  useEffect(() => {
    if (!session || hasLeft || error || !roomContainerRef.current) return;

    const container = roomContainerRef.current;

    const EN_TO_TR: Record<string, string> = {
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

    const TR_TO_EN_LK: Record<string, string> = {
      Mikrofon: "Microphone",
      Kamera: "Camera",
      "Ekran Paylaş": "Share screen",
      "Paylaşımı Durdur": "Stop screen share",
      Sohbet: "Chat",
      Ayrıl: "Leave",
      Mesajlar: "Messages",
      Gönder: "Send",
      Odakla: "Focus",
      "Odaktan Çık": "Unfocus",
      "Sesi Başlat": "Start Audio",
    };

    const labelMap = lang === "tr" ? EN_TO_TR : TR_TO_EN_LK;
    const targetPlaceholder = lang === "tr" ? "Mesaj yazın..." : "Write a message...";

    const localizeLiveKitUi = () => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const trimmed = node.nodeValue?.trim();
        if (trimmed && labelMap[trimmed]) {
          node.nodeValue = labelMap[trimmed];
        }
        node = walker.nextNode();
      }

      const chatInput = container.querySelector<HTMLInputElement>(".lk-chat-form-input");
      if (chatInput && chatInput.placeholder !== targetPlaceholder) {
        chatInput.placeholder = targetPlaceholder;
      }
    };

    localizeLiveKitUi();
    const observer = new MutationObserver(() => localizeLiveKitUi());
    observer.observe(container, { childList: true, subtree: true, characterData: true });

    return () => observer.disconnect();
  }, [session, hasLeft, error, lang]);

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

  const detailPath =
    currentRole === "ADMIN"
      ? `/meetings/${resolvedParams.id}`
      : currentRole === "TEKNIK_SORUMLU"
      ? `/tech-meetings/${resolvedParams.id}`
      : null;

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
              onClick={() => {
                if (isRecording) stopRecording();
                router.push(backPath);
              }}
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

          <div className="flex items-center gap-2">
            {isRecording && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                Kayıt Alınıyor • {formatDuration(recordingSeconds)}
              </span>
            )}
            {isUploadingRecording && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold">
                Video kaydı yükleniyor...
              </span>
            )}
            {!isRecording && !isUploadingRecording && savedRecordingsCount > 0 && detailPath && (
              <button
                type="button"
                onClick={() => router.push(detailPath)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                ✓ {savedRecordingsCount} Kayıt Kaydedildi
              </button>
            )}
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
              {isUploadingRecording
                ? "Video kaydınız sunucuya yükleniyor, lütfen bekleyin..."
                : "İsterseniz odaya tekrar katılabilir veya toplantı detaylarını inceleyebilirsiniz."}
            </p>
            <div className="flex items-center justify-center gap-2.5 pt-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => setHasLeft(false)}>
                Tekrar Katıl
              </Button>
              {detailPath && (
                <Button variant="outline" size="sm" onClick={() => router.push(detailPath)}>
                  Toplantı Detayları & Kayıtlar
                </Button>
              )}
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
              onDisconnected={() => {
                if (isRecording) stopRecording();
                setHasLeft(true);
              }}
              style={{ height: "100%" }}
            >
              <VideoConference />
            </LiveKitRoom>
            {controlBarHost &&
              createPortal(
                <>
                  {session.isModerator && (
                    <button
                      type="button"
                      disabled={isUploadingRecording}
                      onClick={() => {
                        if (isRecording) {
                          stopRecording();
                        } else {
                          void startRecording();
                        }
                      }}
                      title={
                        isUploadingRecording
                          ? "Video kaydı yükleniyor..."
                          : isRecording
                          ? "Video Kaydını Durdur ve Kaydet"
                          : "Toplantı Video Kaydını Başlat"
                      }
                      aria-label={isRecording ? "Kaydı Durdur" : "Kaydı Başlat"}
                      className="lk-button"
                      style={
                        isRecording
                          ? { backgroundColor: "#dc2626", color: "#ffffff" }
                          : undefined
                      }
                    >
                      {isRecording ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <rect x="6" y="6" width="12" height="12" rx="2" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="12" r="7" fill="#ef4444" />
                        </svg>
                      )}
                      <span>
                        {isUploadingRecording
                          ? "Kaydediliyor..."
                          : isRecording
                          ? `Durdur (${formatDuration(recordingSeconds)})`
                          : "Kaydı Başlat"}
                      </span>
                    </button>
                  )}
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
                  </button>
                </>,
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
