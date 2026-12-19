import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect("/hom-nay");
  return <main className="grid min-h-dvh place-items-center p-6">{children}</main>;
}
