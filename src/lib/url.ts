// Only http(s) links are accepted, so a stored link can never be a javascript: URL.
export function normalizeUrl(input: string) {
  let s = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
  const u = new URL(s); // throws on garbage
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Chỉ nhận link http hoặc https");
  return { url: u.toString(), title: u.hostname.replace(/^www\./, "") };
}
