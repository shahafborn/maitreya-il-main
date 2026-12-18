/**
 * Personal payment pages in US dollars (Shahaf, 2026-12-18)
 * ========================================================
 *
 * One hidden page per person who owes a fixed sum: /en/pay/<slug>. noindex, out of
 * the sitemap, linked from nowhere - the link is sent to that person directly.
 *
 * Payment: POST -> n8n `Personal_Pay_USD` (holds the real amount per item code and
 * re-checks it) -> Cardcom page in US dollars shown in place -> `Personal_Pay_USD_Paid`
 * -> row on the `personal_usd` tab of the visit support spreadsheet + an email to the
 * Sangha inbox. Cardcom emails the receipt (in English).
 *
 * Add a person: one entry in PERSONAL_PAYMENTS here, the same code + amount in the
 * n8n flow's ITEMS, and the slug in scripts/site-routes.mjs. Remove all three once paid.
 * Test: ?test=k3v9 swaps the item for the hidden 1 USD `PP_TEST`.
 * Spec (vault): W-work/ventures/maitreya-sangha/projects/teachers-visit-nov-dec-2026/personal-pay/
 */
import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { SiteLayout } from "@/site/SiteLayout";
import { usePaymentReturn } from "@/components/retreat/hooks/usePaymentReturn";
import logo from "@/assets/maitreya-logo.png";

const WEBHOOK_URL = "https://tknstk.app.n8n.cloud/webhook/Personal_Pay_USD";
const TEST_KEY = "k3v9";

export interface PersonalPayment {
  slug: string;
  /** Item code in the n8n flow, which holds the amount that is actually charged. */
  code: string;
  /** Shown on the page; must equal the flow's amount. */
  amountUsd: number;
  title: string;
  lines: string[];
  name?: string;
  email?: string;
}

export const PERSONAL_PAYMENTS: PersonalPayment[] = [
  // 18.12.2026 (Shahaf): Andrea Wassmer's room at Ein Gedi - 4,623 NIS on the field school's bill, $1,400.
  {
    slug: "andrea-ein-gedi-x4p9",
    code: "PP_ANDREA_EGN_ROOM",
    amountUsd: 1400,
    title: "Accommodation at Ein Gedi",
    lines: [
      "Ein Gedi Field School · room 21",
      "December 6-12, 2026 · The Six Yogas of Niguma retreat",
    ],
    name: "Andrea Wassmer",
    email: "wassmera@icloud.com",
  },
];

export const personalPayPath = (slug: string) => `/en/pay/${slug}`;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Shown whole: with the other pages' 205px top crop, Cardcom's dollar page overlapped its own header. */
const FRAME_HEIGHT = 1150;
const FRAME_CROP_TOP = 0;

const field =
  "w-full rounded-lg border border-border bg-white px-4 py-3 font-body text-base text-foreground focus:outline-none focus:ring-2 focus:ring-accent";

const PersonalPayForm = ({ item }: { item: PersonalPayment }) => {
  const test = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("test") === TEST_KEY;
  const amount = test ? 1 : item.amountUsd;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentUrl, setPaymentUrl] = useState("");
  const { paymentStatus, closePaymentStatus } = usePaymentReturn();

  if (paymentStatus === "success") {
    return (
      <div className="rounded-2xl p-8 text-center" style={{ background: "#EAF4EA" }}>
        <CheckCircle2 className="mx-auto mb-3 h-14 w-14" style={{ color: "#2f7d32" }} aria-hidden />
        <h2 className="font-heading text-2xl mb-2">Thank you! Payment received</h2>
        <p className="font-body text-base leading-relaxed">The receipt is on its way to your email.</p>
      </div>
    );
  }

  if (paymentUrl) {
    return (
      <div className="rounded-2xl overflow-hidden border border-border bg-white">
        <p className="px-5 pt-4 font-body text-lg font-bold text-center">Payment: {usd(amount)}</p>
        <div className="overflow-hidden" style={{ height: FRAME_HEIGHT }}>
          <iframe
            src={paymentUrl}
            title="Payment"
            className="w-full border-0 block"
            style={{ height: FRAME_HEIGHT + FRAME_CROP_TOP, marginTop: -FRAME_CROP_TOP }}
            allow="payment"
          />
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if (data.website) return; // honeypot
    setBusy(true);
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reg_token: crypto.randomUUID(),
          field_event: test ? "PP_TEST" : item.code,
          slug: item.slug,
          full_name: data.full_name,
          email: data.email,
          phone: data.phone,
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.cardcom_url) throw new Error(out.error || String(res.status));
      setPaymentUrl(out.cardcom_url);
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    } catch {
      setError("Something went wrong. Please try again, or reply to the message with this link.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl p-6 md:p-8" style={{ background: "#FBF3E2" }}>
      {paymentStatus === "failed" && (
        <div className="mb-5 rounded-lg p-4 text-center" style={{ background: "#fdecea" }}>
          <p className="font-body font-bold">The payment did not go through</p>
          <p className="font-body text-sm">You were not charged. Please try again.</p>
          <button type="button" onClick={closePaymentStatus} className="mt-2 underline font-body text-sm">
            Try again
          </button>
        </div>
      )}
      {test && <p className="mb-4 rounded-lg bg-yellow-100 p-3 text-center font-body font-bold">Test mode: $1 charge</p>}

      <div className="grid gap-4">
        <label className="block">
          <span className="mb-1 block font-body text-sm">Full name</span>
          <input name="full_name" required defaultValue={item.name} className={field} autoComplete="name" />
        </label>
        <label className="block">
          <span className="mb-1 block font-body text-sm">Email (for the receipt)</span>
          <input name="email" type="email" required defaultValue={item.email} className={field} autoComplete="email" dir="ltr" />
        </label>
        <label className="block">
          <span className="mb-1 block font-body text-sm">Phone</span>
          <input name="phone" required className={field} inputMode="tel" autoComplete="tel" dir="ltr" />
        </label>
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="mt-5 flex justify-between font-body text-xl font-bold">
        <span>Total</span>
        <span dir="ltr" data-testid="total">{usd(amount)}</span>
      </div>

      {error && (
        <p className="mt-4 flex items-center gap-2 font-body text-sm" style={{ color: "#b51a00" }}>
          <XCircle className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-7 py-4 font-body text-lg font-bold text-white disabled:opacity-70"
        style={{ background: "#ff385c" }}
      >
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {busy ? "One moment..." : "Continue to payment"}
      </button>
      <p className="mt-3 text-center font-body text-sm opacity-70">
        By card, on Cardcom&apos;s secure payment page. Charged in US dollars. Receipt by email.
      </p>
    </form>
  );
};

const PersonalPay = ({ slug }: { slug: string }) => {
  const item = PERSONAL_PAYMENTS.find((i) => i.slug === slug) as PersonalPayment;
  const name = "Maitreya Sangha Israel";
  return (
    <SiteLayout
      lang="en"
      title={`${item.title} | ${name}`}
      description={item.lines.join(" · ")}
      path={personalPayPath(slug)}
      noindex
      bare
    >
      <article className="container max-w-lg pt-5 pb-10 md:py-10">
        <img src={logo} alt={name} className="mx-auto mb-6 h-8 w-auto" />
        <header className="mb-6 text-center">
          <p className="font-body text-sm font-bold tracking-wide" style={{ color: "#a8782a" }}>
            Payment
          </p>
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-primary mt-1 mb-2">{item.title}</h1>
          {item.lines.map((l, i) => (
            <p key={i} className={`font-body ${i === 0 ? "text-lg font-medium" : "text-base opacity-80"}`}>
              {l}
            </p>
          ))}
          <p className="font-body text-2xl font-bold mt-3 text-primary" dir="ltr">
            {usd(item.amountUsd)}
          </p>
        </header>
        <PersonalPayForm item={item} />
      </article>
    </SiteLayout>
  );
};

export default PersonalPay;
