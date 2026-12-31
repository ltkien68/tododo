import { createHash } from "node:crypto";

// Chỉ chạy ở máy chủ: API secret không bao giờ rời khỏi đây
function credentials() {
  const url = process.env.CLOUDINARY_URL;
  if (!url) throw new Error("Chưa cấu hình CLOUDINARY_URL");
  const { username, password, hostname } = new URL(url);
  return { apiKey: username, apiSecret: password, cloudName: hostname };
}

/** Tham số đã ký để gọi Upload API của Cloudinary. */
function signed(params: Record<string, string>) {
  const { apiKey, apiSecret, cloudName } = credentials();
  const all: Record<string, string> = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = Object.keys(all).sort().map((key) => `${key}=${all[key]}`).join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");
  return { endpoint: `https://api.cloudinary.com/v1_1/${cloudName}/image`, fields: { ...all, api_key: apiKey, signature } };
}

/** Trình duyệt tải thẳng lên Cloudinary bằng chữ ký này, không đi qua máy chủ. */
export function signUpload(publicId: string) {
  const { endpoint, fields } = signed({ public_id: publicId });
  return { url: `${endpoint}/upload`, fields };
}

export async function destroyImage(publicId: string) {
  const { endpoint, fields } = signed({ invalidate: "true", public_id: publicId });
  const response = await fetch(`${endpoint}/destroy`, { method: "POST", body: new URLSearchParams(fields) });
  if (!response.ok) throw new Error(`Cloudinary trả về ${response.status}`);
}
