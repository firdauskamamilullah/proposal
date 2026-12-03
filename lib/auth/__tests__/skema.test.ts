import { describe, expect, it } from "vitest";
import {
  cariAkunDemoDenganEmail,
  labelPeran,
  loginSkema,
  lupaPasswordSkema,
  ruteBerandaUntukPeran,
} from "../skema";

describe("Validasi & helper autentikasi (M2)", () => {
  it("memvalidasi formulir login dengan pesan Bahasa Indonesia", () => {
    const kosong = loginSkema.safeParse({ email: "", kataSandi: "" });
    expect(kosong.success).toBe(false);

    const sandiPendek = loginSkema.safeParse({
      email: "ristek@himtekbi.contoh",
      kataSandi: "123",
    });
    expect(sandiPendek.success).toBe(false);

    const valid = loginSkema.safeParse({
      email: "ristek@himtekbi.contoh",
      kataSandi: "demo1234",
    });
    expect(valid.success).toBe(true);
  });

  it("memvalidasi formulir lupa kata sandi", () => {
    expect(lupaPasswordSkema.safeParse({ email: "bukan-email" }).success).toBe(false);
    expect(
      lupaPasswordSkema.safeParse({ email: "ristek@himtekbi.contoh" }).success,
    ).toBe(true);
  });

  it("memetakan label peran dan rute beranda dengan benar", () => {
    expect(labelPeran("koordinator_departemen")).toBe("Koordinator Departemen");
    expect(labelPeran("bph")).toBe("BPH");
    expect(ruteBerandaUntukPeran("koordinator_departemen")).toBe("/dashboard");
  });

  it("menemukan akun demo contoh secara case-insensitive", () => {
    const akun = cariAkunDemoDenganEmail("  RISTEK@HIMTEKBI.CONTOH ");
    expect(akun?.departemenNama).toBe("Riset dan Teknologi (Ristek)");
    expect(cariAkunDemoDenganEmail("tidak-ada@himtekbi.contoh")).toBeNull();
  });
});
