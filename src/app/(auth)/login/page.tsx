import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-3xl text-white">Welcome back</h1>
      <p className="mt-1.5 mb-7 text-sm text-mist">Log in to your RealtyHQ workspace.</p>
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </>
  );
}
