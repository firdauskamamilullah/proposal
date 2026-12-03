import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DetailProker } from "@/components/proker/detail-proker";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { wajibLogin } from "@/lib/auth/sesi";
import { ambilDetailProker } from "@/lib/data/detail";

async function KontenDetail({ id }: { id: string }) {
  const sesi = await wajibLogin();
  const detail = await ambilDetailProker(sesi, id);

  if (!detail) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle>Proker Tidak Ditemukan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Proker tidak ditemukan atau tidak termasuk dalam departemen Anda.
          </p>
          <Link
            href="/dashboard"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 gap-2",
            })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <DetailProker detail={detail} />;
}

export default async function HalamanDetailProker({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 w-72 animate-pulse rounded-lg bg-muted" />
          <div className="h-28 animate-pulse rounded-xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <KontenDetail id={id} />
    </Suspense>
  );
}
