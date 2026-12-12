/**
 * Join the ongoing practice group - for the Tel Aviv retreat participants
 * (Healing Kundalini, Antakarana, 2-4.12.2026). Hebrew + English twin.
 * =====================================================================
 *
 * A hidden page (Shahaf, 2026-12-04): not linked from the site, robots noindex,
 * out of the sitemap. The link goes to the retreat participants only. Text =
 * `whatsapp-group-form/draft.md` in the vault (Shahaf edited it), layout =
 * option A of the mockups (full text, all six fields).
 *
 * `?m=hall` or `?m=zoom` in the link pre-selects how the person took part.
 *
 * Submission: POST JSON to the existing n8n webhook `Practice_Join` (the same
 * flow as the /weekly-practice join form): a row in the "Practice join
 * requests" sheet, Mailchimp (tag Weekly-Practice-Interest + Hebrew/English)
 * and an email to the Sangha inbox. `source` carries
 * "tlv-retreat-2026-12|<hall|zoom>|<he|en>" so the team can tell these rows
 * apart; the n8n flow reads the language from it.
 * Shahaf or Reut then add the person to the Maitreya Sangha Israel WhatsApp
 * community by hand.
 *
 * Ein Gedi (Shahaf, 2026-12-12): the same page for the Six Yogas of Niguma retreat in
 * Ein Gedi (6-12.12.2026), at PRACTICE_JOIN_EGN_PATH, via `retreat="egn"`. Only the
 * in-person option, the meta description and the `source` code ("egn-retreat-2026-12|...")
 * differ; the QR sign on the last day points here.
 *
 * Retire when no longer needed: remove the routes here, in App.tsx and in
 * scripts/site-routes.mjs.
 */
import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send, XCircle } from "lucide-react";
import { SiteLayout } from "@/site/SiteLayout";

export const PRACTICE_JOIN_TLV_PATH = "/join-practice-tlv-m4w8";
export const PRACTICE_JOIN_EGN_PATH = "/join-practice-egn-r6k2";
const WEBHOOK_URL = "https://tknstk.app.n8n.cloud/webhook/Practice_Join";

type Lang = "he" | "en";
type Retreat = "tlv" | "egn";

// What changes for the Ein Gedi retreat (everything else is the shared text below).
const EGN = {
  he: {
    metaDesc: "למשתתפי הריטריט בעין גדי: הצטרפות לקבוצת התרגול השוטפת של מאיטרייה סנגהה ישראל.",
    hall: "הייתי במקום, בעין גדי",
  },
  en: {
    metaDesc: "For the Ein Gedi retreat participants: join the ongoing practice group of Maitreya Sangha Israel.",
    hall: "In person, in Ein Gedi",
  },
} as const;
type Status = "idle" | "loading" | "success" | "error";

const T = {
  he: {
    metaTitle: "הצטרפות לקבוצת התרגול השוטפת | מאיטרייה סנגהה ישראל",
    metaDesc: "למשתתפי הריטריט בתל אביב: הצטרפות לקבוצת התרגול השוטפת של מאיטרייה סנגהה ישראל.",
    title: "הצטרפות לקבוצת התרגול השוטפת",
    intro: [
      "רוצים להמשיך לתרגל אחרי הריטריט? מוזמנים להצטרף לקבוצת התרגול השוטפת של מאיטרייה סנגהה ישראל.",
      "בקבוצה מתרגלים יחד את התרגולים שלמדנו עם לאמה גלן ודרופון צ׳ונגוואל-לה - טומו (יוגת האש הפנימית), תרגולי ריפוי ועוד. יש גם מפגשים עם דרופון צ׳ונגוואל-לה, שבהם אפשר לקבל הדרכה בתרגול. אפשר להצטרף לכל התרגולים או רק לחלק מהם, לפי מה שמתאים לכם.",
      "השאירו פרטים ונוסיף אתכם לקהילת הוואטסאפ של מאיטרייה סנגהה ישראל. שם מפרסמים את מועדי התרגולים, שואלים שאלות ומוצאים חומרי עזר לתרגול. נוסיף אתכם גם לרשימת התפוצה במייל.",
    ],
    name: "שם מלא",
    phone: "טלפון",
    phoneHint: "- המספר שאיתו אתם בוואטסאפ",
    email: "אימייל",
    mode: "איך השתתפתם בריטריט?",
    modes: [
      ["hall", "הייתי במקום, בתל אביב"],
      ["zoom", "השתתפתי בזום"],
    ],
    exp: "מה הניסיון שלכם בתרגול בודהיסטי?",
    exps: ["זו הפעם הראשונה שלי", "יש לי קצת ניסיון", "יש לי ניסיון רב"],
    notes: "הערות",
    optional: "(לא חובה)",
    consent: "אני רוצה להצטרף לקהילת הוואטסאפ ולרשימת התפוצה במייל. אפשר לצאת מהן בכל רגע.",
    consentNudge: "כדי שנוכל להוסיף אתכם, צריך לסמן את התיבה.",
    rules:
      "בקהילה שומרים על פרטיות הלימוד ועל פרטיות המשתתפים, ומדברים בצורה מכבדת. מי שלא שומר על הכללים יוסר מהקהילה.",
    send: "שלחו",
    error: "משהו השתבש בשליחה. אפשר לנסות שוב, או לכתוב לנו ל-maitreyasanghaisrael@gmail.com",
    thanks: "תודה!",
    thanksText: "קיבלנו את הפרטים ונוסיף אתכם לקהילה בימים הקרובים.",
  },
  en: {
    metaTitle: "Join our ongoing practice group | Maitreya Sangha Israel",
    metaDesc: "For the Tel Aviv retreat participants: join the ongoing practice group of Maitreya Sangha Israel.",
    title: "Join our ongoing practice group",
    intro: [
      "Want to keep practicing after the retreat? You're welcome to join the ongoing practice group of Maitreya Sangha Israel.",
      "Together we practice what we learned with Lama Glenn and Drupon Chongwol-la - Tummo (inner fire yoga), healing practices and more. There are also sessions with Drupon Chongwol-la where you can get guidance on your practice. Join all of the practices or just some of them, whatever suits you.",
      "Leave your details and we'll add you to the Maitreya Sangha Israel WhatsApp community. That's where practice times are posted, questions get answered and practice materials are shared. We'll also add you to our email list.",
    ],
    name: "Full name",
    phone: "Phone",
    phoneHint: "- the number you use on WhatsApp",
    email: "Email",
    mode: "How did you take part in the retreat?",
    modes: [
      ["hall", "In person, in Tel Aviv"],
      ["zoom", "On Zoom"],
    ],
    exp: "Your experience with Buddhist practice",
    exps: ["This is my first time", "Some experience", "A lot of experience"],
    notes: "Notes",
    optional: "(optional)",
    consent: "I'd like to join the WhatsApp community and the email list. I can leave either one at any time.",
    consentNudge: "Please tick the box so we can add you.",
    rules:
      "In the community we keep the teachings and the members' details private, and we speak respectfully. Anyone who doesn't keep these guidelines will be removed.",
    send: "Send",
    error: "Something went wrong. Please try again, or write to us at maitreyasanghaisrael@gmail.com",
    thanks: "Thank you!",
    thanksText: "We got your details and will add you to the community in the next few days.",
  },
} as const;

const field =
  "w-full rounded-lg border border-border bg-white px-4 py-3 font-body text-base text-foreground focus:outline-none focus:ring-2 focus:ring-accent";
const chip =
  "flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-white px-4 py-2.5 font-body text-base has-[:checked]:border-[#7a2e2e] has-[:checked]:ring-1 has-[:checked]:ring-[#7a2e2e]";

const initialMode = () => {
  if (typeof window === "undefined") return "";
  const m = new URLSearchParams(window.location.search).get("m");
  return m === "hall" || m === "zoom" ? m : "";
};

const JoinForm = ({ lang, retreat }: { lang: Lang; retreat: Retreat }) => {
  const t = T[lang];
  const modes = retreat === "egn" ? t.modes.map(([v, l]) => [v, v === "hall" ? EGN[lang].hall : l] as const) : t.modes;
  const [status, setStatus] = useState<Status>("idle");
  const [mode, setMode] = useState<string>(initialMode);
  const [consent, setConsent] = useState(false);
  const [nudge, setNudge] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!consent) {
      setNudge(true);
      return;
    }
    const data = new FormData(e.currentTarget);
    if (String(data.get("website") ?? "").trim()) {
      setStatus("success");
      return;
    }
    const s = (k: string) => String(data.get(k) ?? "").trim();
    setStatus("loading");
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: s("full_name"),
          phone: s("phone"),
          email: s("email"),
          city: "",
          experience: s("experience"),
          message: s("message"),
          consent: true,
          source: `${retreat}-retreat-2026-12|${mode}|${lang}`,
          page: window.location.href,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="rounded-2xl p-6 md:p-10 text-center" style={{ background: "#FBF3E2" }}>
        <CheckCircle2 className="mx-auto mb-3 h-10 w-10" style={{ color: "#2f7d32" }} aria-hidden />
        <h2 className="font-heading text-2xl mb-2">{t.thanks}</h2>
        <p className="font-body text-base leading-relaxed">{t.thanksText}</p>
      </div>
    );
  }

  const ltrInput = { dir: "ltr" as const, style: { textAlign: lang === "he" ? ("right" as const) : ("left" as const) } };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl p-6 md:p-10" style={{ background: "#FBF3E2" }}>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block md:col-span-2">
          <span className="mb-1 block font-body text-sm font-medium">{t.name}</span>
          <input name="full_name" required className={field} autoComplete="name" />
        </label>
        <label className="block">
          <span className="mb-1 block font-body text-sm font-medium">
            {t.phone} <span className="font-normal opacity-60">{t.phoneHint}</span>
          </span>
          <input name="phone" type="tel" required className={field} inputMode="tel" autoComplete="tel" placeholder="050-1234567" {...ltrInput} />
        </label>
        <label className="block">
          <span className="mb-1 block font-body text-sm font-medium">{t.email}</span>
          <input name="email" type="email" required className={field} autoComplete="email" {...ltrInput} />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 font-body text-sm font-medium">{t.mode}</legend>
        <div className="flex flex-wrap gap-3">
          {modes.map(([value, label]) => (
            <label key={value} className={chip}>
              <input type="radio" name="mode" value={value} required checked={mode === value} onChange={() => setMode(value)} className="accent-[#7a2e2e]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="mb-2 font-body text-sm font-medium">{t.exp}</legend>
        <div className="flex flex-wrap gap-3">
          {t.exps.map((label) => (
            <label key={label} className={chip}>
              <input type="radio" name="experience" value={label} className="accent-[#7a2e2e]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-5 block">
        <span className="mb-1 block font-body text-sm font-medium">
          {t.notes} <span className="font-normal opacity-60">{t.optional}</span>
        </span>
        <textarea name="message" rows={3} className={field} />
      </label>

      {/* Honeypot - hidden from people, filled only by bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <label className={`mt-5 flex cursor-pointer items-start gap-3 rounded-lg p-2 -mx-2 ${nudge && !consent ? "ring-1 ring-red-400" : ""}`}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setNudge(false);
          }}
          className="mt-1 h-4 w-4 accent-[#7a2e2e]"
        />
        <span className="font-body text-base leading-relaxed">{t.consent}</span>
      </label>
      <p className="mt-1 ps-7 font-body text-sm leading-relaxed" style={{ color: "#6B635A" }}>
        {t.rules}
      </p>
      {nudge && !consent && <p className="mt-2 font-body text-sm text-red-700">{t.consentNudge}</p>}

      {status === "error" && (
        <p className="mt-4 flex items-center gap-2 font-body text-sm" style={{ color: "#b51a00" }}>
          <XCircle className="h-4 w-4" aria-hidden />
          {t.error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="mt-6 inline-flex items-center gap-2 rounded-lg px-8 py-3 font-body text-base text-white disabled:opacity-70"
        style={{ background: "#b51a00" }}
      >
        {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        {t.send}
      </button>
    </form>
  );
};

const PracticeJoinTelAviv = ({ lang = "he", retreat = "tlv" }: { lang?: Lang; retreat?: Retreat }) => {
  const t = T[lang];
  const base = retreat === "egn" ? PRACTICE_JOIN_EGN_PATH : PRACTICE_JOIN_TLV_PATH;
  return (
    <SiteLayout
      lang={lang}
      title={t.metaTitle}
      description={retreat === "egn" ? EGN[lang].metaDesc : t.metaDesc}
      path={lang === "he" ? base : `/en${base}`}
      noindex
    >
      <article className="container max-w-3xl py-16">
        <h1 className="font-heading text-4xl font-bold text-primary mb-6">{t.title}</h1>
        {t.intro.map((p) => (
          <p key={p} className="font-body text-lg leading-relaxed mb-4">
            {p}
          </p>
        ))}
        <div className="mt-8">
          <JoinForm lang={lang} retreat={retreat} />
        </div>
      </article>
    </SiteLayout>
  );
};

export default PracticeJoinTelAviv;
