"use client";

import { useEffect } from "react";
import { runAutoPayroll } from "@/lib/wallet";

/** Pays salaries from the payroll wallet when pay day comes (checks every minute). */
export function AutoPayroll() {
  useEffect(() => {
    runAutoPayroll();
    const t = setInterval(runAutoPayroll, 60_000);
    return () => clearInterval(t);
  }, []);
  return null;
}
