import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk Admin" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin/dashboard");
  return (
    <main className="paper flex min-h-svh items-center justify-center p-5">
      <div className="card-frame w-full max-w-md bg-white p-9">
        <h1 className="font-heading text-4xl font-semibold">Masuk Admin</h1>
        <p className="mt-2 text-muted-foreground">Kelola tamu dan konfirmasi kehadiran.</p>
        <LoginForm />
      </div>
    </main>
  );
}
