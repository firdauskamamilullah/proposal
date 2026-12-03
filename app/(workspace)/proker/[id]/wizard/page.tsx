import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { KerangkaWizard } from "@/components/wizard/kerangka-wizard";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { wajibLogin } from "@/lib/auth/sesi";
import { ambilDataWizardProposal } from "@/lib/data/wizard";

async function KontenWizard({ id }: { id: string }) {
  const sesi = await wajibLogin();
  const data = await ambilDataWizardProposal(sesi, id);

  if (!data) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle>Proposal Tidak Ditemukan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            Proposal tidak ditemukan atau Anda tidak memiliki izin akses untuk
            departemen tersebut.
          </p>
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", className: "min-h-11 gap-2" })}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <KerangkaWizard
      awal={data}
      bolehEditSteering={sesi.peran === "bph"}
    />
  );
}

export default async function HalamanWizardProker({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-24 animate-pulse rounded-xl bg-muted" />
          <div className="h-96 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <KontenWizard id={id} />
    </Suspense>
  );
}
