"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HasilSimpanWizard } from "@/lib/data/wizard";

export type StatusSimpan =
  | "siap"
  | "menunggu"
  | "menyimpan"
  | "tersimpan"
  | "gagal";

export function useAutosave(bisaEdit: boolean) {
  const [statusSimpan, setStatusSimpan] = useState<StatusSimpan>("siap");
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const aksiTerakhirRef = useRef<(() => Promise<HasilSimpanWizard>) | null>(
    null,
  );

  const batalkanTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => batalkanTimer(), [batalkanTimer]);

  const eksekusiSimpan = useCallback(
    async (fn: () => Promise<HasilSimpanWizard>): Promise<boolean> => {
      if (!bisaEdit) return true;
      aksiTerakhirRef.current = fn;
      setStatusSimpan("menyimpan");
      setPesanGalat(null);
      try {
        const res = await fn();
        if (res.sukses) {
          setStatusSimpan("tersimpan");
          return true;
        }
        setStatusSimpan("gagal");
        setPesanGalat(res.pesan);
        return false;
      } catch {
        setStatusSimpan("gagal");
        setPesanGalat("Koneksi terputus saat menyimpan. Coba simpan ulang.");
        return false;
      }
    },
    [bisaEdit],
  );

  const jadwalkanAutosave = useCallback(
    (fn: () => Promise<HasilSimpanWizard>) => {
      if (!bisaEdit) return;
      aksiTerakhirRef.current = fn;
      batalkanTimer();
      setStatusSimpan("menunggu");
      setPesanGalat(null);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void eksekusiSimpan(fn);
      }, 2000);
    },
    [bisaEdit, batalkanTimer, eksekusiSimpan],
  );

  const simpanSekarang = useCallback(
    async (fn?: () => Promise<HasilSimpanWizard>): Promise<boolean> => {
      batalkanTimer();
      const target = fn ?? aksiTerakhirRef.current;
      if (!target) return true;
      return eksekusiSimpan(target);
    },
    [batalkanTimer, eksekusiSimpan],
  );

  return {
    statusSimpan,
    pesanGalat,
    jadwalkanAutosave,
    simpanSekarang,
  };
}
