import { Suspense } from "react";
import Demo from "@/components/demo";

export default function HalamanDemoFernly() {
  return (
    <Suspense fallback={<div className="min-h-screen w-full bg-background" />}>
      <Demo />
    </Suspense>
  );
}
