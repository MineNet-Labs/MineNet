"use client";

import { useEffect, useRef, useState } from "react";
import { IconCamera, IconCameraOff, IconKeyboard, IconScan } from "@tabler/icons-react";
import { inputClass } from "@/components/ui";

// The browser's native barcode reader (Chrome and Edge on Android, Safari 17+).
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;
const nativeDetector = (): DetectorCtor | null => (typeof window !== "undefined" && "BarcodeDetector" in window ? (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector : null);

/**
 * Reads a QR code or a tag barcode with the phone camera when the browser
 * supports it; otherwise (or by choice) the driver types the number printed
 * under the code. `demoValue` adds a button that simulates a successful scan.
 */
export function Scanner({ onResult, placeholder, demoValue, demoLabel = "Demo: simulate scan" }: { onResult: (text: string, via: "camera" | "manual" | "demo") => void; placeholder: string; demoValue?: string; demoLabel?: string }) {
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const supported = !!nativeDetector();
  // Latest callback without restarting the camera when the parent re-renders.
  const cb = useRef(onResult);
  useEffect(() => {
    cb.current = onResult;
  }, [onResult]);

  useEffect(() => {
    if (!camera) return;
    const Ctor = nativeDetector();
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let stop = false;
    const detector = new Ctor({ formats: ["qr_code", "code_128", "code_39", "ean_13"] });
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then(async (s) => {
        stream = s;
        if (!video.current) return;
        video.current.srcObject = s;
        await video.current.play();
        const tick = async () => {
          if (stop || !video.current) return;
          try {
            const [hit] = await detector.detect(video.current);
            if (hit?.rawValue) {
              cb.current(hit.rawValue, "camera");
              setCamera(false);
              return;
            }
          } catch {
            /* frame not ready */
          }
          setTimeout(tick, 300);
        };
        tick();
      })
      .catch(() => {
        setError("Camera permission was refused. Type the number under the code instead.");
        setCamera(false);
      });
    return () => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera]);

  return (
    <div className="space-y-3">
      {camera ? (
        <div className="relative overflow-hidden rounded-2xl bg-ink">
          <video ref={video} muted playsInline className="aspect-[4/3] w-full object-cover" />
          <span className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-white/80" />
          <button type="button" onClick={() => setCamera(false)} className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium">
            <IconCameraOff className="size-4" /> Stop camera
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!supported} onClick={() => (setError(null), setCamera(true))} className="inline-flex items-center gap-2 rounded-full bg-[#1F5B3A] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-primary disabled:opacity-40" title={supported ? undefined : "This browser cannot read codes with the camera"}>
            <IconCamera className="size-4" /> Scan with camera
          </button>
          {demoValue && (
            <button type="button" onClick={() => onResult(demoValue, "demo")} className="inline-flex items-center gap-2 rounded-full border border-dashed border-gray-300 px-5 py-2.5 text-[15px] text-ink/70 hover:bg-page">
              <IconScan className="size-4" /> {demoLabel}
            </button>
          )}
        </div>
      )}
      {!supported && <p className="text-xs text-ink/55">This browser has no built-in code reader; type the number printed under the code.</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (typed.trim()) onResult(typed.trim(), "manual");
          setTyped("");
        }}
      >
        <label className="relative min-w-0 flex-1">
          <IconKeyboard className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink/40" />
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${inputClass} pl-9 font-mono`} />
        </label>
        <button type="submit" className="rounded-full border border-gray-200 px-5 text-sm font-medium hover:bg-page">Enter</button>
      </form>
    </div>
  );
}
