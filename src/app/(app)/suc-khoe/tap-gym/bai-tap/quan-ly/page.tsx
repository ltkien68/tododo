import { AdminGate } from "@/components/gym/admin-gate";
import { isGymAdmin } from "@/lib/gym-admin";

export default async function Page() {
  return <AdminGate unlocked={await isGymAdmin()} />;
}
