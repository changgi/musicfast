import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold">그 음원을 찾을 수 없어요</h1>
      <p className="mt-2 text-sm text-paper-muted">주소가 바뀌었거나 음원이 내려갔을 수 있어요.</p>
      <Link href="/" className="btn-gold mt-6">
        둘러보기로 돌아가기
      </Link>
    </div>
  );
}
