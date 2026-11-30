"use client";

/**
 * A QR code drawn as vector SVG (after AgriHash's QrCodeSvg): every module is a
 * whole-number rect with crispEdges, so it stays sharp on a phone screen, when
 * zoomed and when printed, which is what a scanner at a roadblock needs.
 * Error correction M leaves room for a scratched or glare-covered screen.
 */
import { useMemo } from "react";
import QRCode from "qrcode";

export function QrCode({ value, label, className = "size-48" }: { value: string; label: string; className?: string }) {
  const qr = useMemo(() => {
    try {
      const code = QRCode.create(value, { errorCorrectionLevel: "M" });
      const n = code.modules.size;
      let d = "";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
      return { n, d };
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) return <div className={`grid place-items-center rounded-xl bg-page text-xs text-ink/50 ${className}`}>QR unavailable</div>;
  const pad = 2;
  return (
    <svg role="img" aria-label={label} viewBox={`${-pad} ${-pad} ${qr.n + pad * 2} ${qr.n + pad * 2}`} shapeRendering="crispEdges" className={`bg-white ${className}`}>
      <rect x={-pad} y={-pad} width={qr.n + pad * 2} height={qr.n + pad * 2} fill="#fff" />
      <path d={qr.d} fill="#111827" />
    </svg>
  );
}
