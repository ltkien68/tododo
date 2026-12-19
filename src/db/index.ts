import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// The placeholder only lets `next build` import this file without env vars; real queries need DATABASE_URL.
export const db = drizzle(neon(process.env.DATABASE_URL ?? "postgresql://u:p@localhost/db"), { schema });
