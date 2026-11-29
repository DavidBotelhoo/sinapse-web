import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { SilentRefresh } from "@/components/auth/SilentRefresh";
import { safeNext } from "@/components/auth/safeNext";

export const metadata = {
  title: "Entrar · Sinapse",
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const store = await cookies();
  const { next } = await searchParams;
  const destination = safeNext(typeof next === "string" ? next : null);
  if (store.has("sn_access")) redirect(destination);
  return (
    <>
      <SilentRefresh next={destination} />
      <AuthPanel initialMode="login" />
    </>
  );
}
