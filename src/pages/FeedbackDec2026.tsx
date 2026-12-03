/**
 * Feedback form for the December 2026 retreats - Hebrew (RTL) and English
 * =======================================================================
 *
 * A hidden page (Shahaf, 2026-12-04): not linked from the site, robots noindex,
 * out of the sitemap. The link goes to the participants after each retreat:
 *   Tel Aviv - Tantric Meditations and Kundalini for Healing (2-4.12.2026)
 *   Ein Gedi - The Six Yogas of Niguma (6-12.12.2026)
 *
 * The link carries the retreat and the mode, so people never answer them:
 *   ?r=tlv|egn  &  m=hall|zoom      (without them, the two questions show)
 * Questions follow the approved draft (vault: teachers-visit-nov-dec-2026/
 * feedback-form/draft.md); look A of the mockups (one page, four cards).
 *
 * Submission: POST JSON to the n8n webhook `Visit_Feedback`, which appends a
 * row to the retreat's tab in the sheet "משוב ריטריטים דצמבר 2026 (תגובות)"
 * (Sangha Drive, LG&C Visit - December 2026). Same architecture as RideOfferTelAviv.
 *
 * Retire when the feedback is in (route here, in App.tsx and in
 * scripts/site-routes.mjs; deactivate the n8n flow).
 */
import { useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { SiteLayout } from "@/site/SiteLayout";
import { RETREAT_THEME, RETREAT_FONTS } from "@/components/retreat/theme";

export const FEEDBACK_PATH = "/feedback-dec26-m4t7";
export const FEEDBACK_PATH_EN = "/en/feedback-dec26-m4t7";
const WEBHOOK_URL = "https://tknstk.app.n8n.cloud/webhook/Visit_Feedback";

type Lang = "he" | "en";
type Retreat = "tlv" | "egn";
type Mode = "hall" | "zoom";
type Status = "idle" | "loading" | "success" | "error";
type RateKey = "r_teach" | "r_prac" | "r_pace" | "r_trans" | "r_org" | "r_place" | "r_av" | "r_group";

const T = {
  he: {
    pageTitle: "משוב על הריטריט | מאיטרייה סנגהה ישראל",
    title: "איך היה לכם בריטריט?",
    retreat: {
      tlv: <>תרגולי מדיטציה וקונדליני לריפוי | תל אביב | <span dir="ltr">2-4</span> בדצמבר 2026</>,
      egn: <>שש היוגות של ניגומה | עין גדי | <span dir="ltr">6-12</span> בדצמבר 2026</>,
    },
    retreatOpt: {
      tlv: <>תרגולי מדיטציה וקונדליני לריפוי - תל אביב, <span dir="ltr">2-4</span> בדצמבר</>,
      egn: <>שש היוגות של ניגומה - עין גדי, <span dir="ltr">6-12</span> בדצמבר</>,
    },
    mode: { hall: "השתתפות במקום", zoom: "השתתפות בזום" },
    intro:
      "תודה שהייתם איתנו בריטריט עם לאמה גלן. נשמח לשמוע איך היה לכם - מה עבד, מה פחות, ומה הייתם רוצים ללמוד בהמשך. זה לוקח כחמש דקות, ואפשר לענות רק על מה שמתאים לכם.",
    secs: ["החוויה שלכם", "דרגו מ-1 עד 5", "קצת עליכם", "לסיום"],
    rateHint: "אפשר לדלג על כל שורה",
    whichRetreat: "באיזה ריטריט השתתפתם?",
    howJoined: "איך השתתפתם?",
    modeOpt: { hall: "הייתי במקום", zoom: "השתתפתי בזום" },
    name: "שם",
    optional: "(לא חובה)",
    overall: "בסך הכול, איך היה לכם?",
    lo: "לא טוב",
    hi: "מצוין",
    experience: "נשמח לשמוע על החוויה שלכם בריטריט",
    loved: "מה הכי אהבתם? מה היה לכם הכי משמעותי?",
    change: "מה הייתם משנים?",
    rates: {
      r_teach: "הלימוד וההסברים של לאמה גלן",
      r_prac: "התרגולים והמדיטציות",
      r_pace: "הקצב - כמה תרגול וכמה הפסקות",
      r_trans: "התרגום לעברית",
      r_org: "הארגון והמידע שקיבלתם לפני הריטריט",
      r_place_tlv: "האולם והאווירה במקום",
      r_place_egn: "הלינה והאוכל",
      r_av: "איכות הקול והתמונה",
      r_group: "עד כמה הרגשתם חלק מהקבוצה",
    },
    background: "מה הניסיון שלכם בתרגולים כאלה?",
    backgroundOpt: ["זו הפעם הראשונה שלי", "יש לי קצת ניסיון", "יש לי ניסיון רב"],
    heard: "איך שמעתם עלינו?",
    heardHint: "אפשר לסמן כמה",
    heardOpt: ["מחבר או מחברה", "פייסבוק או אינסטגרם", "קבוצת וואטסאפ", "הניוזלטר של הסנגהה", "חיפוש בגוגל", "אני כבר חלק מהסנגהה"],
    other: "אחר",
    otherPh: "איפה?",
    next: "מה הייתם רוצים ללמוד ולתרגל בהמשך?",
    more: "עוד משהו שתרצו לספר לנו?",
    send: "שליחה",
    privacy: "התשובות מגיעות רק לצוות הסנגהה.",
    needRetreat: "בחרו באיזה ריטריט השתתפתם ואיך.",
    needAnswer: "כתבו או סמנו לפחות תשובה אחת.",
    error: "משהו השתבש בשליחה. אפשר לנסות שוב, או לכתוב לנו ל-maitreyasanghaisrael@gmail.com",
    thanks: "תודה רבה!",
    thanksText: "כל תשובה עוזרת לנו להכין את הריטריט הבא טוב יותר.",
  },
  en: {
    pageTitle: "Retreat feedback | Maitreya Sangha Israel",
    title: "How was the retreat for you?",
    retreat: {
      tlv: <>Tantric Meditations and Kundalini Practices for Healing | December 2-4, 2026</>,
      egn: <>The Six Yogas of Niguma | Dead Sea | December 6-12, 2026</>,
    },
    retreatOpt: {
      tlv: <>Tantric Meditations and Kundalini Practices for Healing - Tel Aviv, December 2-4</>,
      egn: <>The Six Yogas of Niguma - Dead Sea, December 6-12</>,
    },
    mode: { hall: "In person", zoom: "On Zoom" },
    intro:
      "Thank you for joining the retreat with Lama Glenn. We'd love to hear how it went for you - what worked, what didn't, and what you'd like to learn next. It takes about five minutes, and you can answer only what feels right.",
    secs: ["Your experience", "Rate from 1 to 5", "A little about you", "Last few"],
    rateHint: "Skip any line you like",
    whichRetreat: "Which retreat did you join?",
    howJoined: "How did you take part?",
    modeOpt: { hall: "In person", zoom: "On Zoom" },
    name: "Name",
    optional: "(optional)",
    overall: "Overall, how was it for you?",
    lo: "Poor",
    hi: "Excellent",
    experience: "Tell us about your experience of the retreat",
    loved: "What did you love most? What was most meaningful to you?",
    change: "What would you change?",
    rates: {
      r_teach: "Lama Glenn's teaching and explanations",
      r_prac: "The practices and meditations",
      r_pace: "The pace - how much practice, how many breaks",
      r_trans: "",
      r_org: "The organization and the information you got before the retreat",
      r_place_tlv: "The hall and the atmosphere",
      r_place_egn: "Lodging and food",
      r_av: "Sound and picture quality",
      r_group: "How much you felt part of the group",
    },
    background: "How much experience do you have with practices like these?",
    backgroundOpt: ["This was my first time", "Some experience", "A lot of experience"],
    heard: "How did you hear about us?",
    heardHint: "Pick any that apply",
    heardOpt: ["From a friend", "Facebook or Instagram", "A WhatsApp group", "The Sangha newsletter", "A Google search", "I'm already part of the Sangha"],
    other: "Other",
    otherPh: "Where?",
    next: "What would you like to learn and practice next?",
    more: "Anything else you'd like to tell us?",
    send: "Send",
    privacy: "Your answers go only to the Sangha team.",
    needRetreat: "Please choose which retreat you joined and how.",
    needAnswer: "Please write or pick at least one answer.",
    error: "Something went wrong. Please try again, or write to us at maitreyasanghaisrael@gmail.com",
    thanks: "Thank you!",
    thanksText: "Every answer helps us make the next retreat better.",
  },
} as const;

const field =
  "w-full rounded-[10px] border border-stone-300 bg-white px-3.5 py-3 text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C9A961] focus:border-transparent";

const Card = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="mb-[18px] rounded-[18px] border p-5 md:p-6" style={{ background: "#FBF6EA", borderColor: "#EFE2C2" }}>
    <h2 className="mb-4 text-xl font-bold" style={{ fontFamily: RETREAT_FONTS.serif, color: RETREAT_THEME.DARK }}>
      {title}
      {hint && <span className="ms-2 text-sm font-normal" style={{ fontFamily: RETREAT_FONTS.sans, color: RETREAT_THEME.WARM_GRAY }}>- {hint}</span>}
    </h2>
    <div className="space-y-6">{children}</div>
  </section>
);

const Label = ({ children }: { children: ReactNode }) => (
  <span className="mb-2 block text-base font-semibold" style={{ color: "#3a352f" }}>{children}</span>
);

const Scale = ({ value, onChange, small, lo, hi, label }: { value: number; onChange: (n: number) => void; small?: boolean; lo?: string; hi?: string; label: string }) => (
  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" role="radiogroup" aria-label={label}>
    {lo && <span className="text-[13px]" style={{ color: RETREAT_THEME.WARM_GRAY }}>{lo}</span>}
    {[1, 2, 3, 4, 5].map((n) => {
      const on = value === n;
      return (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={on}
          aria-label={String(n)}
          onClick={() => onChange(on ? 0 : n)}
          className={`${small ? "h-[34px] w-[34px] text-sm" : "h-[38px] w-[38px] text-base sm:h-[42px] sm:w-[42px]"} rounded-full border-[1.5px] font-bold transition-colors`}
          style={{
            fontFamily: "'Open Sans', sans-serif",
            background: on ? RETREAT_THEME.GOLD : "#fff",
            borderColor: on ? RETREAT_THEME.GOLD : "#EFE2C2",
            color: on ? "#fff" : RETREAT_THEME.DARK,
          }}
        >
          {n}
        </button>
      );
    })}
    {hi && <span className="text-[13px]" style={{ color: RETREAT_THEME.WARM_GRAY }}>{hi}</span>}
  </div>
);

const Option = ({ type, name, checked, onChange, children }: { type: "radio" | "checkbox"; name: string; checked: boolean; onChange: () => void; children: ReactNode }) => (
  <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border bg-white px-3 py-2.5 text-[15px]" style={{ borderColor: checked ? RETREAT_THEME.GOLD : "#EFE2C2", background: checked ? "#F7EDD5" : "#fff" }}>
    <input type={type} name={name} checked={checked} onChange={onChange} className="h-[17px] w-[17px] accent-[#C9A961]" />
    {children}
  </label>
);

const FeedbackForm = ({ lang }: { lang: Lang }) => {
  const L = T[lang];
  const [params] = useSearchParams();
  const pr = params.get("r");
  const pm = params.get("m");
  const fixedRetreat: Retreat | null = pr === "tlv" || pr === "egn" ? pr : null;
  const fixedMode: Mode | null = pm === "hall" || pm === "zoom" ? pm : null;

  const [retreat, setRetreat] = useState<Retreat | null>(fixedRetreat);
  const [mode, setMode] = useState<Mode | null>(fixedMode);
  const [text, setText] = useState({ name: "", experience: "", loved: "", change: "", next: "", more: "", heard_other: "" });
  const [overall, setOverall] = useState(0);
  const [rates, setRates] = useState<Partial<Record<RateKey, number>>>({});
  const [background, setBackground] = useState<number | null>(null);
  const [heard, setHeard] = useState<number[]>([]);
  const [otherOn, setOtherOn] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState("");

  const r = retreat ?? fixedRetreat;
  const m = mode ?? fixedMode;

  const rateKeys: RateKey[] = ["r_teach", "r_prac", "r_pace"];
  if (lang === "he") rateKeys.push("r_trans");
  rateKeys.push("r_org");
  if (m === "hall") rateKeys.push("r_place");
  if (m === "zoom") rateKeys.push("r_av", "r_group");
  const rateLabel = (k: RateKey) => (k === "r_place" ? L.rates[r === "egn" ? "r_place_egn" : "r_place_tlv"] : L.rates[k]);

  const setT = (k: keyof typeof text) => (e: { target: { value: string } }) => setText((t) => ({ ...t, [k]: e.target.value }));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!r || !m) return setProblem(L.needRetreat);
    const shownRates = Object.fromEntries(rateKeys.map((k) => [k, rates[k] || ""]));
    const anyText = Object.entries(text).some(([k, v]) => k !== "name" && v.trim());
    const anyPick = overall || Object.values(shownRates).some(Boolean) || background !== null || heard.length;
    if (!anyText && !anyPick) return setProblem(L.needAnswer);
    setProblem("");
    const honeypot = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value || "";
    setStatus("loading");
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          retreat: r, mode: m, lang, ...text,
          heard_other: otherOn ? text.heard_other : "",
          overall: overall || "", ...shownRates,
          background: background ?? "", heard,
          website: honeypot, page: window.location.href,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setStatus("error");
    }
  };

  const header = (
    <>
      <h1 className="mb-2 text-3xl font-bold leading-tight md:text-[34px]" style={{ fontFamily: RETREAT_FONTS.serif, color: RETREAT_THEME.DARK }}>
        {L.title}
      </h1>
      {r && (
        <p className="mb-5 text-lg font-semibold" style={{ fontFamily: RETREAT_FONTS.serif, color: RETREAT_THEME.GOLD_DARK }}>
          {L.retreat[r]}{m && <> · {L.mode[m]}</>}
        </p>
      )}
    </>
  );

  if (status === "success") {
    return (
      <>
        {header}
        <div className="rounded-[18px] border p-10 text-center" style={{ background: "#FBF6EA", borderColor: "#EFE2C2" }}>
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12" style={{ color: RETREAT_THEME.GOLD }} aria-hidden />
          <h2 className="mb-2 text-2xl font-bold" style={{ fontFamily: RETREAT_FONTS.serif }}>{L.thanks}</h2>
          <p className="text-base">{L.thanksText}</p>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <p className="mb-7 text-[17px] leading-relaxed">{L.intro}</p>
      <form onSubmit={handleSubmit} noValidate>
        <Card title={L.secs[0]}>
          {!fixedRetreat && (
            <div>
              <Label>{L.whichRetreat}</Label>
              <div className="grid gap-2">
                {(["tlv", "egn"] as Retreat[]).map((k) => (
                  <Option key={k} type="radio" name="retreat" checked={retreat === k} onChange={() => setRetreat(k)}>{L.retreatOpt[k]}</Option>
                ))}
              </div>
            </div>
          )}
          {!fixedMode && (
            <div>
              <Label>{L.howJoined}</Label>
              <div className="grid gap-2">
                {(["hall", "zoom"] as Mode[]).map((k) => (
                  <Option key={k} type="radio" name="mode" checked={mode === k} onChange={() => setMode(k)}>{L.modeOpt[k]}</Option>
                ))}
              </div>
            </div>
          )}
          <label className="block">
            <Label>{L.name} <span className="text-sm font-normal" style={{ color: RETREAT_THEME.WARM_GRAY }}>{L.optional}</span></Label>
            <input className={field} value={text.name} onChange={setT("name")} autoComplete="name" />
          </label>
          <div>
            <Label>{L.overall}</Label>
            <Scale value={overall} onChange={setOverall} lo={L.lo} hi={L.hi} label={L.overall} />
          </div>
          <label className="block"><Label>{L.experience}</Label><textarea className={`${field} min-h-[96px]`} value={text.experience} onChange={setT("experience")} /></label>
          <label className="block"><Label>{L.loved}</Label><textarea className={`${field} min-h-[96px]`} value={text.loved} onChange={setT("loved")} /></label>
          <label className="block"><Label>{L.change}</Label><textarea className={`${field} min-h-[96px]`} value={text.change} onChange={setT("change")} /></label>
        </Card>

        <Card title={L.secs[1]} hint={L.rateHint}>
          <div className="!mt-0">
            {rateKeys.map((k, i) => (
              <div key={k} className={`flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between ${i < rateKeys.length - 1 ? "border-b" : ""}`} style={{ borderColor: "#EFE2C2" }}>
                <span className="text-[15px]">{rateLabel(k)}</span>
                <Scale small value={rates[k] || 0} onChange={(n) => setRates((x) => ({ ...x, [k]: n }))} label={rateLabel(k)} />
              </div>
            ))}
          </div>
        </Card>

        <Card title={L.secs[2]}>
          <div>
            <Label>{L.background}</Label>
            <div className="grid gap-2">
              {L.backgroundOpt.map((o, i) => (
                <Option key={i} type="radio" name="background" checked={background === i} onChange={() => setBackground(i)}>{o}</Option>
              ))}
            </div>
          </div>
          <div>
            <Label>{L.heard} <span className="text-sm font-normal" style={{ color: RETREAT_THEME.WARM_GRAY }}>{L.heardHint}</span></Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {L.heardOpt.map((o, i) => (
                <Option key={i} type="checkbox" name="heard" checked={heard.includes(i)} onChange={() => setHeard((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i]))}>{o}</Option>
              ))}
              <Option type="checkbox" name="heard" checked={otherOn} onChange={() => setOtherOn((v) => !v)}>{L.other}</Option>
            </div>
            {otherOn && <input className={`${field} mt-2`} placeholder={L.otherPh} value={text.heard_other} onChange={setT("heard_other")} />}
          </div>
        </Card>

        <Card title={L.secs[3]}>
          <label className="block"><Label>{L.next}</Label><textarea className={`${field} min-h-[96px]`} value={text.next} onChange={setT("next")} /></label>
          <label className="block"><Label>{L.more}</Label><textarea className={`${field} min-h-[96px]`} value={text.more} onChange={setT("more")} /></label>
        </Card>

        {/* Honeypot */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        {(problem || status === "error") && (
          <p className="mb-3 flex items-center justify-center gap-2 text-sm font-medium" style={{ color: "#b51a00" }}>
            <XCircle className="h-4 w-4 shrink-0" aria-hidden />
            {problem || L.error}
          </p>
        )}
        <button
          type="submit"
          disabled={status === "loading"}
          className="flex w-full items-center justify-center gap-2 rounded-full py-4 text-lg font-bold text-white shadow-lg transition-all hover:shadow-xl disabled:opacity-60"
          style={{ backgroundColor: RETREAT_THEME.GOLD }}
        >
          {status === "loading" && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {L.send}
        </button>
        <p className="mt-2.5 text-center text-[13px]" style={{ color: RETREAT_THEME.WARM_GRAY }}>{L.privacy}</p>
      </form>
    </>
  );
};

const FeedbackDec2026 = ({ lang = "he" }: { lang?: Lang }) => (
  <SiteLayout
    lang={lang}
    title={T[lang].pageTitle}
    description={lang === "he" ? "משוב על הריטריטים עם לאמה גלן, דצמבר 2026." : "Feedback on the retreats with Lama Glenn, December 2026."}
    path={lang === "he" ? FEEDBACK_PATH : FEEDBACK_PATH_EN}
    noindex
  >
    <article className="container max-w-[720px] py-12 md:py-16" style={{ fontFamily: lang === "he" ? "'Heebo', sans-serif" : RETREAT_FONTS.sans }}>
      <FeedbackForm lang={lang} />
    </article>
  </SiteLayout>
);

export default FeedbackDec2026;
