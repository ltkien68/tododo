import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";

// Chỉ chạy ở máy chủ. Muốn vào trang quản lý phải đăng nhập app và biết GYM_ADMIN_PASSWORD.
const COOKIE = "gym_admin";
const SESSION_SECONDS = 60 * 60 * 8;

const digest = (value: string) => createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(value).digest();
const equals = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

// Đổi mật khẩu là mọi phiên quản lý cũ hết hiệu lực
const tokenFor = (userId: string, password: string) => digest(`${userId}:${password}`).toString("hex");

export async function isGymAdmin() {
  const password = process.env.GYM_ADMIN_PASSWORD;
  const session = await getSession();
  const token = (await cookies()).get(COOKIE)?.value;
  return Boolean(password && session && token && equals(token, tokenFor(session.user.id, password)));
}

export async function openAdminSession(input: string) {
  const password = process.env.GYM_ADMIN_PASSWORD;
  const session = await getSession();
  if (!password || !session || !equals(input, password)) return false;
  (await cookies()).set(COOKIE, tokenFor(session.user.id, password), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: SESSION_SECONDS, path: "/" });
  return true;
}
