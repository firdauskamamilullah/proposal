"use server";

import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth/sesi";
import {
  catatTahapFormWizard,
  simpanTahap1Wizard,
  simpanTahap2Wizard,
  simpanTahap3Wizard,
  simpanTahap4Wizard,
  simpanTahap5Wizard,
  type HasilSimpanWizard,
} from "@/lib/data/wizard";
import {
  simpanTahap6Wizard,
  simpanTahap7Wizard,
  submitProposalWizard,
  type HasilSubmitProposal,
} from "@/lib/data/wizard-m5";

export async function aksiSimpanTahap1(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap1Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap2(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap2Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap3(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap3Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap4(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap4Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap5(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap5Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap6(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap6Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiSimpanTahap7(
  kegiatanId: string,
  payload: unknown,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  const hasil = await simpanTahap7Wizard(sesi, kegiatanId, payload);
  if (hasil.sukses) revalidatePath("/dashboard");
  return hasil;
}

export async function aksiCatatTahapWizard(
  kegiatanId: string,
  tahap: number,
): Promise<HasilSimpanWizard> {
  const sesi = await wajibLogin();
  return catatTahapFormWizard(sesi, kegiatanId, tahap);
}

export async function aksiSubmitProposal(
  kegiatanId: string,
): Promise<HasilSubmitProposal> {
  const sesi = await wajibLogin();
  const hasil = await submitProposalWizard(sesi, kegiatanId);
  if (hasil.sukses) {
    revalidatePath("/dashboard");
    revalidatePath(`/proker/${kegiatanId}`);
    revalidatePath(`/proker/${kegiatanId}/wizard`);
  }
  return hasil;
}
