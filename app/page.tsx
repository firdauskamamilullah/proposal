import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ambilSesiPengguna } from "@/lib/auth/sesi";

async function PengarahBeranda() {
  const sesi = await ambilSesiPengguna();
  if (sesi) {
    return redirect("/dashboard");
  }
  return redirect("/login");
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <PengarahBeranda />
    </Suspense>
  );
}
