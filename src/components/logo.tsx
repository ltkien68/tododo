// cùng hình với public/logo-*.svg; thân chữ ăn theo màu chữ nên tự hợp nền sáng/tối
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="10 3 90 90" fill="currentColor" aria-hidden="true" className={className}>
      <path fill="#22a855" d="M20 26C21 22.5 25 22 28 24.5C32 28 35 32 37.5 34C45 21 62 8 90 6C91 6.5 90 8 88 8.5C70 15 55 28 45 41.5C43 44.5 39.5 44.5 37 42C32 36 27 32 21.5 30C19.5 29 19.3 27.5 20 26Z" />
      <path d="M35.5 47Q40 52 44.5 47.5V57H35.5Z" />
      <path fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" d="M40 56V86H56A20 20 0 0 0 56 46" />
      <circle cx="56" cy="46" r="4.5" />
    </svg>
  );
}
