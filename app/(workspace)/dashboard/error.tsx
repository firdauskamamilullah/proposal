"use client";

import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ErrorDashboard({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto max-w-lg border-destructive/30">
      <CardHeader className="flex flex-row items-center gap-3">
        <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
        <CardTitle>Gagal Memuat Dashboard</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        <p>
          Terjadi kendala saat mengambil daftar program kerja. Silakan coba muat ulang.
        </p>
        <Button type="button" onClick={() => reset()} className="min-h-11 gap-2">
          <RotateCcw className="size-4" aria-hidden="true" />
          Coba Lagi
        </Button>
      </CardContent>
    </Card>
  );
}
