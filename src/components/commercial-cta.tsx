import Link from "next/link";
import { commercialInquiryHref } from "@/lib/commercial-licensing";

/**
 * Call-to-action for commercial-license products (BGM passes, bundles, custom
 * BGM, revenue-share license). No Polar product id exists for these yet, so
 * it never posts to /api/checkout — it links to the inquiry section on
 * /license, or to a mailto: address when NEXT_PUBLIC_CONTACT_EMAIL is set.
 */
export function CommercialCta({
  label = "오픈 준비중 · 사전 문의",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const href = commercialInquiryHref();
  const classes =
    "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber/30 bg-amber/[0.08] px-4 py-2.5 text-sm font-semibold text-amber transition-colors hover:bg-amber/[0.14]";

  if (href) {
    return (
      <a href={href} className={`${classes} ${className}`}>
        {label}
      </a>
    );
  }
  return (
    <Link href="/license#inquiry" className={`${classes} ${className}`}>
      {label}
    </Link>
  );
}
