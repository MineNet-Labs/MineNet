"use client";

import { SupportView } from "@/components/SupportView";

const faqs = [
  { q: "Why can't I start a pickup?", a: "Two confirmations must be in first: HQ releases the movement (Confirmation 1) and the site or warehouse releases the cargo at the gate (Confirmation 2). The trip must also be locked to your driver ID; only the driver and plate registered at dispatch can sign the pickup." },
  { q: "Can I create a trip or add bags?", a: "No. Trips, waybills and bag lists come only from the site manager or HQ logistics. If the cargo at the gate does not match the waybill, do not accept it; tell the site and report it." },
  { q: "What happens when I lose signal?", a: "Check-ins and incident reports are saved on your phone and sent automatically when you are back in coverage. Your transit pass is drawn from data on the phone, so you can show it at a roadblock without signal." },
  { q: "Why does HQ see my trip as stopped?", a: `If there is no position for 45 minutes while you are in transit, HQ sees an unexplained stop. Check in, or report a delay, so a long stop is never mistaken for theft.` },
  { q: "When am I released from liability?", a: "Only when the receiving officer scans your handover QR, verifies the count and weight, and confirms receipt. Your screen then shows Delivered · Custody released and the signed proof of delivery is in your history." },
  { q: "Why can't I see the price of the cargo?", a: "Transport never sees buyer contract prices, values or royalties. You see what you need to carry it safely: weight, bag count, seals and route." },
];

export default function TransporterSupportPage() {
  return <SupportView faqs={faqs} subtitle="Answers for drivers, or reach the MineNet team." />;
}
