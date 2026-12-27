import { Suspense } from "react";
import ResetPasswordClient from "./_components/ResetPasswordClient";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="apple-ui min-h-svh bg-background" aria-busy="true" />}>
      <ResetPasswordClient />
    </Suspense>
  );
}
