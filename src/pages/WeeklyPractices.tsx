/**
 * Weekly Practices Schedule (Hebrew / RTL, English twin under /en since 2026-12-17)
 * ================================================================================
 *
 * Public page presenting Maitreya Sangha Israel's recurring weekly Zoom
 * practice schedule. Adapted from the 1080x1080 "Practice Schedule HE"
 * design canvas into a responsive web page:
 *   - Desktop (lg+): timetable grid (day rows x morning/afternoon/evening).
 *   - Mobile: each day stacks into a card list, one block per session.
 *
 * Brand: Frank Ruhl Libre (headings) + Heebo (body), cream background,
 * category-colored session cards (basic / healing / highest-tantra / tummo).
 *
 * TWO VARIANTS of the same schedule (Shahaf, 2026-09-06):
 *   - "sangha" at /practices: the page shared with members - every card links to
 *     its Zoom room. Unlisted (robots noindex), not linked from the site.
 *   - "public" at /weekly-practice: what the open website links to - the same
 *     timetable WITHOUT links, inside the site chrome, with a "join our
 *     practices" form at the bottom (src/components/JoinPracticeForm.tsx).
 *     People who are not part of the sangha ask to join and the team gets
 *     back to them; nobody drops into a Zoom room from a Google result.
 */

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MousePointerClick, Users } from "lucide-react";
import { useRetreatSEO } from "@/components/retreat/hooks/useRetreatSEO";
import { SiteLayout } from "@/site/SiteLayout";
import { JoinPracticeForm } from "@/components/JoinPracticeForm";
import maitreyaLogo from "@/assets/maitreya-logo.png";

/** Shared Zoom room for all weekly practice sessions. */
const ZOOM_URL = "https://us06web.zoom.us/j/89734429077?pwd=kd2gA4sJBXsnb8voZQmbOieqiExIQ4.1";

/* ── Brand palette (from the approved design canvas) ── */
const COLORS = {
  pageBg: "#EEEAE4",
  cardBg: "#FAF8F5",
  ink: "#1A1A1A",
  muted: "#6B635A",
  border: "#E4DED5",
  time: "#6E665C",
  title: "#26221C",
  subtitle: "#827A71",
  altPrefix: "#968C82",
  periodTime: "#8C8279",
  footerLine: "#D4CFC7",
  splitBg: "#F1F0E9",
  beginnerBg: "#F5EEE0",
  beginnerText: "#A47A22",
} as const;

type CategoryKey = "basic" | "healing" | "tantra" | "tummo";

const CATEGORY: Record<
  CategoryKey,
  { label: string; labelEn: string; bar: string; bg: string; legendText: string }
> = {
  basic: { label: "בסיסי", labelEn: "Foundational", bar: "#C15C86", bg: "#F8EAF1", legendText: "#9A3E68" },
  healing: { label: "ריפוי", labelEn: "Healing", bar: "#4D8A6A", bg: "#E8F0EC", legendText: "#36614A" },
  tantra: { label: "יוגה טנטרה עליונה", labelEn: "Highest Yoga Tantra", bar: "#B8860B", bg: "#F7EEDA", legendText: "#8C6410" },
  tummo: { label: "טומו", labelEn: "Tummo", bar: "#C06A30", bg: "#F6E9DD", legendText: "#964E20" },
};

/* ── Language (Hebrew page + English twin since 2026-12-17) ── */
export type PracticesLang = "he" | "en";

/** Day keys stay Hebrew (overrides use them); this gives the English label. */
const DAY_EN: Record<string, string> = {
  "ראשון": "Sunday",
  "שני": "Monday",
  "שלישי": "Tuesday",
  "רביעי": "Wednesday",
  "חמישי": "Thursday",
  "שישי": "Friday",
  "שבת": "Saturday",
};

const T = {
  he: {
    healing: "ריפוי",
    beginners: "מתחילים",
    beginnersLegend: "מומלץ למתחילים",
    h1: "תרגולים שבועיים",
    sub1: "לוח תרגולים קבועים בזום",
    sub2: "החל מדצמבר 2026",
    clickHint: "להצטרפות למפגש בזום, לחצו על התרגול הרצוי",
    courseTitle: "לפרטי הקורס",
    zoomTitle: "הצטרפו למפגש בזום",
    homeAria: "לדף הבית",
    footer: "מאיטרייה סנגהה ישראל · maitreya.org.il",
  },
  en: {
    healing: "Healing",
    beginners: "Beginners",
    beginnersLegend: "Recommended for beginners",
    h1: "Weekly Practices",
    sub1: "Regular practices on Zoom · Israel time",
    sub2: "From December 2026",
    clickHint: "To join a session on Zoom, click the practice you want",
    courseTitle: "Course details",
    zoomTitle: "Join the session on Zoom",
    homeAria: "Home",
    footer: "Maitreya Sangha Israel · maitreya.org.il",
  },
} as const;

const HEALING_PILL = { bg: "#E1EEE7", text: "#36614A" };

/* ── Schedule data ── */
interface Session {
  time: string;
  title: string;
  /** English title for the /en page; falls back to `title` (old overrides have none). */
  titleEn?: string;
  subtitle?: string;
  subtitleEn?: string;
  altPrefix?: string;
  altTitle?: string;
  categories: CategoryKey[];
  beginner?: boolean;
  /** Overrides the shared Zoom room (e.g. a course with its own room/page). */
  url?: string;
}

const PERIODS = [
  { key: "morning", label: "בוקר", labelEn: "Morning", range: "07-11" },
  { key: "afternoon", label: "אחר הצהריים", labelEn: "Afternoon", range: "16-19" },
  { key: "evening", label: "ערב", labelEn: "Evening", range: "20-21" },
] as const;

type PeriodKey = (typeof PERIODS)[number]["key"];
type DayRow = { day: string } & Record<PeriodKey, Session[]>;

const SCHEDULE: DayRow[] = [
  // The schedule after the December 2026 visit, from the planning sheet
  // "טיוטה לוח תרגולים שבועי - ינואר 2027" (Sangha Drive, Shahaf, 2026-12-17).
  // Facilitators live in the sheet, not on the page. The Oct-Nov schedule (three
  // Tummo sessions only) and the one before it are in git history.
  {
    day: "ראשון",
    morning: [
      { time: "07-08", title: "טומו אמיתאיוס", titleEn: "Amitayus Tummo", categories: ["healing", "tummo"], beginner: true },
    ],
    afternoon: [],
    evening: [{ time: "20-21", title: "צ׳נרזיג", titleEn: "Chenrezig", categories: ["basic"], beginner: true }],
  },
  {
    day: "שני",
    morning: [
      { time: "07-08", title: "טומו ניגומה", titleEn: "Niguma Tummo", categories: ["tummo", "tantra"], beginner: true },
    ],
    afternoon: [
      {
        time: "18-19",
        title: "אמיתאיוס",
        titleEn: "Amitayus",
        subtitle: "סדהנה",
        subtitleEn: "Sadhana",
        categories: ["healing"],
        beginner: true,
      },
    ],
    evening: [],
  },
  {
    day: "שלישי",
    morning: [{ time: "07-08", title: "יאמנטקה", titleEn: "Yamantaka", categories: ["tantra"] }],
    afternoon: [
      {
        time: "17-18",
        title: "טארה הלבנה",
        titleEn: "White Tara",
        subtitle: "פעם בחודש: טארה הירוקה",
        subtitleEn: "Once a month: Green Tara",
        categories: ["healing"],
        beginner: true,
      },
    ],
    evening: [],
  },
  {
    day: "רביעי",
    morning: [],
    afternoon: [],
    evening: [
      { time: "20-21", title: "טומו אמיתאיוס", titleEn: "Amitayus Tummo", categories: ["healing", "tummo"], beginner: true },
    ],
  },
  {
    day: "חמישי",
    morning: [],
    afternoon: [
      { time: "16-17", title: "טומו ניגומה", titleEn: "Niguma Tummo", categories: ["tummo", "tantra"], beginner: true },
    ],
    evening: [{ time: "20-21", title: "וג׳ראיוגיני", titleEn: "Vajrayogini", categories: ["tantra"] }],
  },
  {
    day: "שבת",
    morning: [
      { time: "08-09", title: "יסודות הטומו", titleEn: "Tummo Foundations", categories: ["tummo"], beginner: true },
      {
        time: "09-11",
        title: "טומו עם צ׳ונגוואל-לה",
        titleEn: "Tummo with Chongwol-la",
        subtitle: "השעה משתנה לפי אזור הזמן שבו צ׳ונגוואל-לה נמצא",
        subtitleEn: "The time moves with the time zone Chongwol-la is in",
        categories: ["tummo"],
        beginner: true,
      },
    ],
    afternoon: [],
    evening: [],
  },
];

/* ── Per-week overrides ──────────────────────────────────────────────
 * The page shows the standing SCHEDULE above by default. A WeekOverride
 * temporarily REPLACES specific day/period cells for a date window, then
 * auto-reverts once that window passes (matched against the viewer's local
 * date) — no manual revert or redeploy needed.
 *
 * To change a given week (move/retime/add/remove sessions — e.g. shifting the
 * Saturday Tummo classes or changing Chongwol-la's time):
 *   1. Add an entry to WEEK_OVERRIDES with `from`/`to` (inclusive ISO dates).
 *   2. Under `days`, list each affected day; the periods you provide REPLACE
 *      that day's standing cells for the window (omit a period to keep it as-is,
 *      pass an empty array to clear it).
 *   3. Optional `note` renders a highlighted banner while the override is active.
 *      Write it WITHOUT a "שימו לב:" opener - the banner's colour already says
 *      that, and several stacked banners each repeating it read as noise
 *      (Shahaf, 2026-09-23).
 * Keep the Google Calendar in sync separately via
 * `sangha-gmail-api/scripts/create_practice_calendar.py` or a per-instance edit.
 * Past entries can be left in place (they simply stop matching) or pruned.
 * ──────────────────────────────────────────────────────────────────── */
interface WeekOverride {
  /** Inclusive ISO date (YYYY-MM-DD) the override starts showing. */
  from: string;
  /** Inclusive ISO date (YYYY-MM-DD) the override stops showing. */
  to: string;
  /** Optional highlighted banner shown while the override is active (no "שימו לב:" opener). */
  note?: string;
  /** The same banner for the English page (/en/...); without it the English page shows no banner. */
  noteEn?: string;
  /** Per-day period cells that replace the standing schedule for the window. */
  days: Partial<Record<string, Partial<Record<PeriodKey, Session[]>>>>;
}

const WEEK_OVERRIDES: WeekOverride[] = [
  {
    // SATURDAY 2026-09-26 only (Shahaf, the same morning): Tummo with
    // Chongwol-la moves to 10-12 and there is no Tummo foundations session.
    // Calendar: the 26.9 instances were retimed / removed the same morning.
    from: "2026-09-26",
    to: "2026-09-26",
    note: "היום, שבת 26.9, הטומו עם צ׳ונגוואל-לה מתקיים ב-10:00-12:00, ויסודות הטומו לא מתקיימים.",
    days: {
      "שבת": {
        morning: [
          { time: "10-12", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
        ],
      },
    },
  },
  // (The Yamantaka retreat override - no Mon-Wed morning practices until 20.11 -
  // was removed 2026-10-05: those practices are not on the schedule at all now.)
  {
    // DEATH, DYING AND ENLIGHTENMENT - Lama Glenn's six-Sunday online series,
    // 2026-09-13 to 2026-10-18 at 16:00 Israel (own event page + own Zoom, sent
    // to registrants). It sits exactly on the standing Green Tara 16-17, so for
    // these six Sundays Green Tara moves to 20:30 (Shahaf, 2026-09-07 - the same
    // move he made by hand on 23.8). Overlaps the retreat window above, which
    // only touches `morning`; this one only touches `afternoon`/`evening`, and
    // effectiveSchedule() merges active overrides per day, so both apply.
    // Drupon Chongwol-la's weekly clarification now has a time and lives in its
    // own block below - it runs a week past this window, so it cannot ride here.
    from: "2026-09-13",
    to: "2026-10-18",
    // (banner removed 2026-09-23, Shahaf: not needed - the timetable shows it) was: "בימי ראשון, מ-13.9 עד 18.10, מתקיימת ב-16:00 סדרת המפגשים \"מוות, לחיות לנוכח המוות, והארה\" עם לאמה גלן, ותרגול טארה הירוקה עובר ל-20:30.",
    days: {
      "ראשון": {
        afternoon: [
          {
            time: "16-17:30",
            title: "מוות, לחיות לנוכח המוות, והארה",
            subtitle: "סדרה עם לאמה גלן, 13.9-18.10",
            categories: ["basic"],
            url: "/events/death-dying-enlightenment",
          },
        ],
        // Green Tara (moved here to 20:30 for the series) is off the schedule from 5.10.
      },
    },
  },
  {
    // DEATH, DYING AND ENLIGHTENMENT - Drupon Chongwol-la's weekly clarification
    // and guided practice, for course registrants. Settled with him on WhatsApp
    // 2026-09-14: Thursdays 15:00 Israel (21:00 Korea, 08:00 New York), six
    // sessions 17.9 to 22.10. He offered 15:00 or Friday evening; Friday was out
    // (erev Shabbat), and he said anything later than 15:00 is hard for him.
    //
    // Its OWN window rather than a day added to the Sunday block above: that one
    // ends 18.10 with the last teaching session, and stretching it to 22.10 would
    // advertise a seventh Sunday session that does not exist. Both blocks are
    // active together from 17.9 to 18.10; effectiveSchedule() merges active
    // overrides per day and collects every note, so the two banners both show.
    //
    // The afternoon cell RE-LISTS the Tummo (Naropa), because a provided period
    // replaces the standing cell rather than adding to it - and MOVES it from
    // 16-17 to 17-18 for these six weeks (Shahaf, 2026-09-14), so the
    // clarification has room to run past the hour. Chongwol-la gave a start time
    // only; the Mahamudra clarifications ran 80-135 minutes, so the real length
    // is still unknown and is being asked (task: maitreya-dde-clarification-
    // length.md). Until it is known the cell shows 15-16, with the 16-17 hour
    // left clear as headroom rather than claimed.
    from: "2026-09-17",
    to: "2026-10-22",
    // (banner removed 2026-09-23, Shahaf: not needed - the timetable shows it) was: "בימי חמישי, מ-17.9 עד 22.10, מתקיים ב-15:00 מפגש הבהרות ותרגול מודרך עם דרופון צ׳ונגוואל-לה לנרשמי הסדרה \"מוות, לחיות לנוכח המוות, והארה\", בחדר זום אחר. בשבועות אלה תרגול הטומו (נארופה) עובר ל-17:00.",
    days: {
      "חמישי": {
        afternoon: [
          {
            time: "15-16",
            title: "הבהרות ותרגול - מוות, לחיות לנוכח המוות, והארה",
            subtitle: "עם דרופון צ׳ונגוואל-לה, לנרשמי הסדרה, 17.9-22.10",
            categories: ["basic"],
            url: "/events/death-dying-enlightenment",
          },
          { time: "17-18", title: "טומו (נארופה)", categories: ["tummo", "tantra"] },
        ],
      },
    },
  },
  {
    // THE HEART SUTRA - Lama Glenn's five-Sunday online series with the worldwide
    // sangha (Shahaf, 2026-10-05), 10:00 Korea = 04:00 Israel until winter time
    // (25.10), then 03:00. Session 1 ran 1:28, so 1.5 h is shown. Registrants get
    // the Zoom link in their confirmation email; the cell links to the event page.
    from: "2026-10-04",
    to: "2026-10-24",
    days: {
      "ראשון": {
        // A provided period replaces the standing cell, so the Tummo is re-listed.
        morning: [
          {
            time: "04-05:30",
            title: "סוטרת הלב",
            subtitle: "סדרה עם לאמה גלן, 4.10-1.11",
            categories: ["basic"],
            url: "/events/heart-sutra",
          },
          { time: "07-08", title: "טומו (נארופה)", categories: ["tummo", "tantra"] },
        ],
      },
    },
  },
  {
    // THE HEART SUTRA - the last two Sundays, after Israel's move to winter time.
    from: "2026-10-25",
    to: "2026-11-01",
    days: {
      "ראשון": {
        // A provided period replaces the standing cell, so the Tummo is re-listed.
        morning: [
          {
            time: "03-04:30",
            title: "סוטרת הלב",
            subtitle: "סדרה עם לאמה גלן, 4.10-1.11",
            categories: ["basic"],
            url: "/events/heart-sutra",
          },
          { time: "07-08", title: "טומו (נארופה)", categories: ["tummo", "tantra"] },
        ],
      },
    },
  },
  {
    // THURSDAY 2026-10-08 only (Shahaf, WhatsApp to the group the same day): the
    // Tummo (Naropa) moves from 17-18 to 20-21. Chongwol-la is away 8.10-11.10, so
    // the Death-and-Dying clarification is cancelled (Shahaf, 14:34). Sits AFTER
    // the Death-and-Dying block so its empty Thursday afternoon cell wins.
    // Calendar: the 8.10 Tummo instance retimed, the clarification instance deleted.
    from: "2026-10-08",
    to: "2026-10-08",
    note: "היום, חמישי 8.10, אין מפגש הבהרות עם דרופון צ׳ונגוואל-לה, ותרגול הטומו (נארופה) מתקיים ב-20:00, ולא ב-17:00.",
    days: {
      "חמישי": {
        afternoon: [],
        evening: [{ time: "20-21", title: "טומו (נארופה)", categories: ["tummo", "tantra"] }],
      },
    },
  },
  {
    // SATURDAY 2026-10-10 (Shahaf, 2026-10-08): Chongwol-la is away, so no Tummo
    // with him; the sangha holds its own Tummo (Naropa) at 09:00 instead. He gave
    // the start only - one hour shown, like the other sangha Tummo sessions.
    // Calendar: the 10.10 instance retitled and retimed to 09-10.
    from: "2026-10-08",
    to: "2026-10-10",
    note: "בשבת 10.10 אין טומו עם צ׳ונגוואל-לה. במקומו מתקיים תרגול טומו (נארופה) ב-09:00.",
    days: {
      "שבת": {
        morning: [{ time: "09-10", title: "טומו (נארופה)", categories: ["tummo", "tantra"] }],
      },
    },
  },
  {
    // THIS WEEK, 2026-10-15 to 2026-10-17 (Chongwol-la, relayed by Shahaf 13.10;
    // applied 15.10): the Death-and-Dying clarification moves from Thursday 15:00
    // to Saturday 11:00-12:30, and his Saturday Tummo shrinks to 10-11 to make
    // room. Sits AFTER the Death-and-Dying block so its Thursday afternoon cell
    // (Tummo only) wins. Calendar: the 15.10 instance deleted, the 17.10 Tummo
    // instance retimed to 10-11, a one-off 17.10 11:00-12:30 clarification event.
    from: "2026-10-15",
    to: "2026-10-17",
    note: "השבוע מפגש ההבהרות עם דרופון צ׳ונגוואל-לה עובר מחמישי לשבת 17.10, 11:00-12:30 (הקישור נשלח לנרשמים), והטומו איתו בשבת מתקיים ב-10:00-11:00.",
    days: {
      "חמישי": {
        afternoon: [{ time: "17-18", title: "טומו (נארופה)", categories: ["tummo", "tantra"] }],
      },
      "שבת": {
        morning: [
          { time: "10-11", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
          {
            time: "11-12:30",
            title: "הבהרות ותרגול - מוות, לחיות לנוכח המוות, והארה",
            subtitle: "עם דרופון צ׳ונגוואל-לה, לנרשמי הסדרה",
            categories: ["basic"],
            url: "/events/death-dying-enlightenment",
          },
        ],
      },
    },
  },
  {
    // This Saturday (2026-06-27) only: both Tummo sessions move to the afternoon.
    from: "2026-06-22",
    to: "2026-06-27",
    note: "השבוע תרגולי הטומו של שבת מתקיימים אחר הצהריים, ולא בבוקר.",
    days: {
      "שבת": {
        morning: [],
        afternoon: [
          { time: "14:30-15:30", title: "יסודות הטומו", categories: ["tummo"], beginner: true },
          { time: "15:30-17:30", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
        ],
      },
    },
  },
  {
    // This Saturday (2026-08-08) only: Chongwol-la's Tummo moves to 14:00-15:30.
    // יסודות הטומו stays put in the morning; Lama Glenn's course is unchanged
    // (re-listed below because a provided period REPLACES the standing cell).
    from: "2026-08-08",
    to: "2026-08-08",
    note: "היום תרגול הטומו עם צ׳ונגוואל-לה מתקיים ב-14:00, ולא בבוקר.",
    days: {
      "שבת": {
        morning: [
          { time: "08-09", title: "יסודות הטומו", categories: ["tummo"], beginner: true },
        ],
        afternoon: [
          { time: "14-15:30", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
          {
            time: "16-17:30",
            title: "מהמודרה עם לאמה גלן",
            subtitle: "עד 5.9",
            categories: ["basic"],
            url: "/events/uma-zub-tri",
          },
        ],
      },
    },
  },
  {
    // This Thursday (2026-08-13) ONLY: Tummo (Naropa) runs 07-08 in the morning
    // instead of 16-17 (Shahaf, 2026-08-12 - one week, not a standing change).
    // The standing schedule above stays 16-17, and the evening Vajrayogini is
    // untouched because an omitted period keeps its standing cell.
    from: "2026-08-12",
    to: "2026-08-13",
    note: "השבוע תרגול הטומו (נארופה) מתקיים בחמישי ב-07:00 בבוקר, ולא אחר הצהריים.",
    days: {
      "חמישי": {
        morning: [{ time: "07-08", title: "טומו (נארופה)", categories: ["tummo", "tantra"] }],
        afternoon: [],
      },
    },
  },
  {
    // This Saturday (2026-08-15) only, same shape as the 08-08 window above:
    // Chongwol-la is on New York time, so his Tummo runs 14:00-15:30 Israel
    // (= 07:00 NY). Confirmed by him on 2026-08-10.
    // Aug 22 and Aug 29 are NOT confirmed and deliberately get no override -
    // they fall back to the standing 09-11 until Shahaf has checked with him.
    from: "2026-08-14",
    to: "2026-08-15",
    note: "השבוע תרגול הטומו עם צ׳ונגוואל-לה מתקיים בשבת ב-14:00-15:30, ולא בבוקר.",
    days: {
      "שבת": {
        morning: [
          { time: "08-09", title: "יסודות הטומו", categories: ["tummo"], beginner: true },
        ],
        afternoon: [
          { time: "14:00-15:30", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
          {
            time: "16-17:30",
            title: "מהמודרה עם לאמה גלן",
            subtitle: "עד 5.9",
            categories: ["basic"],
            url: "/events/uma-zub-tri",
          },
        ],
      },
    },
  },
  {
    // This weekend (2026-08-22 / 23) only. Chongwol-la's own schedule, sent
    // 2026-08-20 and cross-checked against the real offsets (NY = Israel -7,
    // Seoul = Israel +6) - all three of his zone conversions agree.
    //   Sat: Tummo foundations 09-10 (Shahaf), Chongwol-la's Tummo 10-11:30.
    //   Sun: Mahamudra clarification 15:00-16:30, and Green Tara moves 16:00 -> 20:30 (afternoon -> evening)
    //        for this week only (Shahaf, 2026-08-20).
    // ROOMS DIFFER THIS WEEKEND: Saturday's Tummo stays in the usual Israel
    // room (the page default), but the Sunday clarification is in Chongwol-la's
    // other room, so it carries an explicit `url`.
    // Tsewang - Healing Empowerment (Sat 14:00) is deliberately NOT listed: its
    // duration and room are unknown, and it is the only item in his message
    // without an "Israel" label, so it may not be an Israeli-sangha session.
    // Saturday afternoon is omitted so the standing Lama Glenn cell stays.
    from: "2026-08-22",
    to: "2026-08-23",
    note: "השבוע תרגולי הטומו של שבת מתקיימים שעה מאוחר יותר - יסודות הטומו ב-9:00 והטומו עם צ׳ונגוואל-לה ב-10:00. ביום ראשון מתקיים מפגש הבהרות עם צ׳ונגוואל-לה ב-15:00 בחדר זום אחר, וטארה הירוקה עוברת ל-20:30.",
    days: {
      "שבת": {
        morning: [
          { time: "09-10", title: "יסודות הטומו", categories: ["tummo"], beginner: true },
          { time: "10-11:30", title: "טומו עם צ׳ונגוואל-לה", categories: ["tummo"], beginner: true },
        ],
      },
      "ראשון": {
        afternoon: [
          {
            time: "15-16:30",
            title: "מהמודרה: מפגש הבהרות עם צ׳ונגוואל-לה",
            categories: ["basic"],
            url: "https://us02web.zoom.us/j/86757320677?pwd=aJi9zGfhOSQKmiuga60XFpzQeQ8VN6.1",
          },
        ],
        evening: [
          { time: "20:30-21:30", title: "טארה הירוקה", categories: ["basic"], beginner: true },
        ],
      },
    },
  },
  {
    // This Sunday (2026-09-06) only: the LAST Uma Zub Tri clarification session
    // with Chongwol-la runs 15-16:30 in HIS Zoom room (86757320677), not the
    // shared practice room. Green Tara moves 16:00 -> 17:00 so it does not
    // overlap the tail of it (Shahaf, 2026-09-06 - same fix he made by hand on
    // 23.8). Both sit in `afternoon`, which REPLACES the standing 16-17 cell.
    // Google Calendar patched separately, per-instance, the same morning.
    from: "2026-09-06",
    to: "2026-09-06",
    note: "היום ב-15:00 מתקיים מפגש ההבהרות האחרון של מהמודרה עם צ׳ונגוואל-לה, בחדר זום אחר. טארה הירוקה עוברת היום ל-17:00.",
    days: {
      "ראשון": {
        afternoon: [
          {
            time: "15-16:30",
            title: "מהמודרה: מפגש הבהרות עם צ׳ונגוואל-לה",
            categories: ["basic"],
            url: "https://us02web.zoom.us/j/86757320677?pwd=aJi9zGfhOSQKmiuga60XFpzQeQ8VN6.1",
          },
          { time: "17-18", title: "טארה הירוקה", categories: ["basic"], beginner: true },
        ],
      },
    },
  },
  {
    // This Saturday (2026-08-29) only, per the schedule Shahaf sent the practice
    // group on 2026-08-28: both Tummo sessions run two hours later than standing
    // (10-11 and 11-12:30, the second one with Q&A), and a one-off mantra practice
    // for Nepal runs 13-15. Lama Glenn's course is unchanged at 16-17:30, re-listed
    // because a provided period REPLACES the standing cell.
    from: "2026-08-29",
    to: "2026-08-29",
    note: "היום תרגולי הטומו מתקיימים מאוחר יותר - יסודות הטומו ב-10:00 והטומו עם צ׳ונגוואל-לה ב-11:00. בנוסף, ב-13:00 מתקיים תרגול מנטרות למען נפאל והאנשים שנפגעו מהאסון.",
    days: {
      "שבת": {
        morning: [
          { time: "10-11", title: "יסודות הטומו", categories: ["tummo"], beginner: true },
          {
            time: "11-12:30",
            title: "טומו עם צ׳ונגוואל-לה",
            subtitle: "כולל שאלות ותשובות",
            categories: ["tummo"],
            beginner: true,
          },
        ],
        afternoon: [
          {
            time: "13-15",
            title: "תרגול מנטרות למען נפאל",
            subtitle: "למען הנפגעים מהאסון",
            categories: ["basic"],
          },
          {
            time: "16-17:30",
            title: "מהמודרה עם לאמה גלן",
            subtitle: "עד 5.9",
            categories: ["basic"],
            url: "/events/uma-zub-tri",
          },
        ],
      },
    },
  },
  {
    // TODAY ONLY (2026-09-13): no Green Tara. Shahaf cancelled it on the day.
    // Listed LAST on purpose - effectiveSchedule() applies active overrides in
    // array order, so this empties the Sunday evening cell that the Death,
    // Dying and Enlightenment override above fills with the 20:30 Green Tara.
    // Sunday afternoon is untouched, so the 16:00 course still shows. The whole
    // entry stops matching on 2026-09-14 and Green Tara returns at 20:30 by
    // itself - no redeploy needed. The Google Calendar instance for today was
    // deleted separately (series untouched).
    from: "2026-09-13",
    to: "2026-09-13",
    note: "עדכון להיום, יום ראשון 13.9: תרגול טארה הירוקה מבוטל הערב. המפגש עם לאמה גלן ב-16:00 מתקיים כרגיל.",
    days: {
      "ראשון": { evening: [] },
    },
  },
  {
    // THIS SATURDAY ONLY (2026-09-19): the Saturday morning Tummo is a sangha
    // session - טומו עם הסנגהה at 10-11 - instead of יסודות הטומו at 08-09
    // (Shahaf, 2026-09-18, one week only). Chongwol-la's 09-11 Tummo is not
    // running this Saturday either: its 19.9 calendar instance is already gone
    // from the Ongoing Practices calendar, and the series resumes 26.9 at 09:00.
    // The whole morning cell is therefore replaced by the single 10-11 session,
    // and the entry stops matching on 20.9 - the standing schedule returns by
    // itself, no redeploy needed. Google Calendar instance patched separately.
    from: "2026-09-18",
    to: "2026-09-19",
    note: "בשבת הקרובה תרגול הטומו של הבוקר הוא טומו עם הסנגהה, ב-10:00-11:00, במקום יסודות הטומו ב-08:00.",
    days: {
      "שבת": {
        morning: [
          { time: "10-11", title: "טומו עם הסנגהה", categories: ["tummo"] },
        ],
      },
    },
  },
  {
    // THIS THURSDAY ONLY (2026-09-24): no Death, Dying and Enlightenment
    // clarification - Drupon Chongwol-la is flying (Shahaf, 2026-09-23). Listed
    // AFTER the 17.9-22.10 clarification block so it wins the Thursday afternoon
    // cell. The Tummo (Naropa) goes back to its standing 16:00 for this day
    // (Shahaf, 2026-09-23 - first kept at 17:00, then moved the same afternoon).
    // Stops matching on 25.9 and the course block returns by itself. Calendar:
    // the clarification's 24.9 instance deleted, the Tummo's moved to 16-17.
    from: "2026-09-23",
    to: "2026-09-24",
    note: "ביום חמישי, 24.9, אין מפגש הבהרות עם דרופון צ׳ונגוואל-לה, והטומו (נארופה) חוזר ל-16:00.",
    days: {
      "חמישי": {
        afternoon: [
          { time: "16-17", title: "טומו (נארופה)", categories: ["tummo", "tantra"] },
        ],
      },
    },
  },
];

/** Local (viewer-timezone) ISO date, used to match override windows. */
function localISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Apply any active overrides on top of the standing schedule for `today`. */
// A day with no session at all is left out of the timetable (Oct 2026: Mon-Wed are empty).
const hasSessions = (row: DayRow) => PERIODS.some((p) => row[p.key].length > 0);

function effectiveSchedule(today: Date, lang: PracticesLang = "he"): { schedule: DayRow[]; notes: string[] } {
  const iso = localISODate(today);
  const active = WEEK_OVERRIDES.filter((o) => iso >= o.from && iso <= o.to);
  if (active.length === 0) return { schedule: SCHEDULE, notes: [] };
  const schedule = SCHEDULE.map((row) => {
    let merged = row;
    for (const o of active) {
      const dayOv = o.days[row.day];
      if (dayOv) merged = { ...merged, ...dayOv };
    }
    return merged;
  });
  const notes = active.map((o) => (lang === "en" ? o.noteEn : o.note)).filter((n): n is string => Boolean(n));
  return { schedule, notes };
}

/* ── Small building blocks ── */
function Pill({ bg, color, children }: { bg: string; color: string; children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold"
      style={{ background: bg, color }}
    >
      {children}
    </span>
  );
}

function SessionCard({ s, linked, lang }: { s: Session; linked: boolean; lang: PracticesLang }) {
  const t = T[lang];
  const en = lang === "en";
  const split = s.categories.length > 1;
  const bg = split ? COLORS.splitBg : CATEGORY[s.categories[0]].bg;
  const showHealingPill = s.categories.includes("healing");
  const title = en ? s.titleEn ?? s.title : s.title;
  const subtitle = en ? s.subtitleEn ?? s.subtitle : s.subtitle;
  const inner = (
    <>
      {/* Category color bar (split into stacked halves when two categories) */}
      <div className="flex w-1.5 shrink-0 flex-col">
        {s.categories.map((c) => (
          <div key={c} className="flex-1" style={{ background: CATEGORY[c].bar }} />
        ))}
      </div>

      <div className="flex flex-1 flex-col justify-center gap-1 px-3.5 py-2.5">
        {(showHealingPill || s.beginner) && (
          <div className="flex flex-wrap gap-1.5">
            {showHealingPill && (
              <Pill bg={HEALING_PILL.bg} color={HEALING_PILL.text}>
                {t.healing}
              </Pill>
            )}
            {s.beginner && (
              <Pill bg={COLORS.beginnerBg} color={COLORS.beginnerText}>
                {t.beginners}
              </Pill>
            )}
          </div>
        )}

        <div
          className="text-sm font-bold"
          style={{ color: COLORS.time, direction: "ltr", textAlign: en ? "left" : "right" }}
        >
          {s.time}
        </div>
        <div className="text-lg font-semibold leading-tight" style={{ color: COLORS.title }}>
          {title}
        </div>
        {subtitle && (
          <div className="text-sm" style={{ color: COLORS.subtitle }}>
            {subtitle}
          </div>
        )}
        {s.altPrefix && (
          <div className="text-sm" style={{ color: COLORS.altPrefix }}>
            {s.altPrefix}
          </div>
        )}
        {s.altTitle && (
          <div className="font-semibold leading-tight" style={{ color: COLORS.title }}>
            {s.altTitle}
          </div>
        )}
      </div>
    </>
  );

  // Public page: the same card, no link (no Zoom room for people outside the sangha)
  if (!linked) {
    return (
      <div className="relative flex items-stretch overflow-hidden rounded-xl" style={{ background: bg }}>
        {inner}
      </div>
    );
  }
  return (
    <a
      href={s.url ?? ZOOM_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={s.url && !s.url.includes("zoom.us") ? t.courseTitle : t.zoomTitle}
      className="relative flex items-stretch overflow-hidden rounded-xl transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{ background: bg }}
    >
      {inner}
    </a>
  );
}

function PeriodCell({ sessions, linked, lang }: { sessions: Session[]; linked: boolean; lang: PracticesLang }) {
  if (sessions.length === 0) return <div />;
  return (
    <div className="flex flex-col gap-2">
      {sessions.map((s, i) => (
        <SessionCard key={i} s={s} linked={linked} lang={lang} />
      ))}
    </div>
  );
}

const GRID_COLS = "110px 1fr 1fr 1fr";

/* ── Page ── */
export type PracticesVariant = "sangha" | "public";

const PUBLIC_SEO = {
  he: {
    title: "תרגולים שבועיים בזום - מאיטרייה סנגהה ישראל",
    description:
      "לוח מפגשי התרגול השבועיים בזום של מאיטרייה סנגהה ישראל - תרגולי הקהילה ומפגשי לימוד עם המורים. פתוח למצטרפים חדשים - השאירו פרטים ונחזור אליכם.",
  },
  en: {
    title: "Weekly Practices on Zoom - Maitreya Sangha Israel",
    description:
      "The weekly Zoom practice schedule of Maitreya Sangha Israel - Tummo, Tara, Chenrezig, Amitayus, Yamantaka and Vajrayogini. Open to newcomers - leave your details and we'll get back to you.",
  },
} as const;

/** The members' page (with Zoom links) - unlisted. */
const SanghaSchedule = ({ lang }: { lang: PracticesLang }) => {
  const en = lang === "en";
  useRetreatSEO(
    en
      ? {
          title: "Maitreya Sangha Israel | Practice Schedule",
          description: "The weekly Zoom practice schedule of Maitreya Sangha Israel.",
          keywords: "weekly practice, Zoom, Tummo, Maitreya Sangha Israel",
          url: "https://maitreya.org.il/en/practices",
          ogImage: "https://maitreya.org.il/og-default.png",
          locale: "en_US",
        }
      : {
          title: "מאיטרייה סנגהה ישראל | לו״ז תרגולים",
          description: "לוח מפגשי התרגול השבועיים בזום של מאיטרייה סנגהה ישראל - תרגולי הקהילה ומפגשי לימוד עם המורים.",
          keywords: "תרגול שבועי, זום, טומו, מאיטרייה סנגהה ישראל",
          url: "https://maitreya.org.il/practices",
          ogImage: "https://maitreya.org.il/og-default.png",
          locale: "he_IL",
        },
  );

  // Keep the members' schedule (Zoom links) out of search results.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  return (
    <div dir={en ? "ltr" : "rtl"} lang={lang} className="min-h-screen font-body" style={{ background: COLORS.pageBg }}>
      <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
        <ScheduleCard variant="sangha" lang={lang} />
      </div>
    </div>
  );
};

/** The open website's page: same timetable, no links, join form. */
const PublicSchedule = ({ lang }: { lang: PracticesLang }) => (
  <SiteLayout
    lang={lang}
    title={PUBLIC_SEO[lang].title}
    description={PUBLIC_SEO[lang].description}
    path={lang === "en" ? "/en/weekly-practice" : "/weekly-practice"}
  >
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <ScheduleCard variant="public" lang={lang} />
      <JoinPracticeForm lang={lang} />
    </div>
  </SiteLayout>
);

const WeeklyPractices = ({
  variant = "sangha",
  lang = "he",
}: {
  variant?: PracticesVariant;
  lang?: PracticesLang;
}) => (variant === "public" ? <PublicSchedule lang={lang} /> : <SanghaSchedule lang={lang} />);

/** The timetable card itself, shared by both variants and both languages. */
const ScheduleCard = ({ variant, lang }: { variant: PracticesVariant; lang: PracticesLang }) => {
  const linked = variant === "sangha";
  const en = lang === "en";
  const t = T[lang];
  const dayLabel = (day: string) => (en ? DAY_EN[day] ?? day : day);

  // Standing schedule with any active per-week override applied (auto-reverts).
  // Override notes are written in Hebrew, so the English page shows only `noteEn`.
  const { schedule, notes } = effectiveSchedule(new Date(), lang);

  return (
    <div className="rounded-2xl p-6 shadow-sm md:p-10" style={{ background: COLORS.cardBg }}>
          {/* Header */}
          <header className="flex flex-wrap items-end justify-between gap-6">
            <div>
              {/* The public variant sits inside the site header, which already carries the logo */}
              {linked && (
                <Link to={en ? "/en" : "/"} aria-label={t.homeAria} className="inline-block">
                  <img
                    src={maitreyaLogo}
                    alt="Maitreya Sangha Israel"
                    className="mb-3 h-12 w-auto md:h-14"
                  />
                </Link>
              )}
              <h1
                className="font-heading text-4xl font-semibold leading-none md:text-5xl"
                style={{ color: COLORS.ink }}
              >
                {t.h1}
              </h1>
            </div>
            <div
              className="text-sm leading-relaxed md:text-base"
              style={{ color: COLORS.muted, textAlign: en ? "right" : "left" }}
            >
              {t.sub1}
              <br />
              {t.sub2}
            </div>
          </header>

          {/* How to join: members click a practice to open its Zoom room; visitors leave their details below */}
          <div
            className="mt-6 flex items-center gap-3 rounded-xl px-4 py-4 md:px-5"
            style={{ background: "#FBF3E2", border: "1px solid #E7D6AE" }}
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
              style={{ background: "#EBD8AC" }}
            >
              {linked ? (
                <MousePointerClick className="h-5 w-5" style={{ color: "#8C6410" }} />
              ) : (
                <Users className="h-5 w-5" style={{ color: "#8C6410" }} />
              )}
            </span>
            <p className="text-base font-bold leading-snug md:text-lg" style={{ color: "#7A5A12" }}>
              {linked ? (
                t.clickHint
              ) : en ? (
                <>
                  The sessions are on Zoom and open to newcomers.{" "}
                  <a href="#join" className="underline decoration-1 underline-offset-2 hover:text-[#C15C86]">
                    Leave your details below
                  </a>{" "}
                  and we'll get back to you with everything you need.
                </>
              ) : (
                <>
                  המפגשים מתקיימים בזום ופתוחים למצטרפים חדשים.{" "}
                  <a href="#join" className="underline decoration-1 underline-offset-2 hover:text-[#C15C86]">
                    השאירו פרטים למטה
                  </a>{" "}
                  ונחזור אליכם עם כל המידע.
                </>
              )}
            </p>
          </div>

          {/* Active per-week override notice(s), if any (see WEEK_OVERRIDES). */}
          {notes.map((n, i) => (
            <div
              key={i}
              className="mt-4 rounded-xl px-4 py-3 text-sm font-semibold leading-snug md:text-base"
              style={{ background: "#FBF3E2", border: "1px solid #E7D6AE", color: "#7A5A12" }}
            >
              {n}
            </div>
          ))}

          {/* Legend */}
          <div
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border bg-white px-4 py-3"
            style={{ borderColor: COLORS.border }}
          >
            {(Object.keys(CATEGORY) as CategoryKey[]).map((c) => (
              <div key={c} className="inline-flex items-center gap-2">
                <span className="h-3.5 w-3.5 rounded" style={{ background: CATEGORY[c].bar }} />
                <span className="text-sm font-bold" style={{ color: CATEGORY[c].legendText }}>
                  {en ? CATEGORY[c].labelEn : CATEGORY[c].label}
                </span>
              </div>
            ))}
            <div className={`inline-flex items-center gap-2 ${en ? "lg:ml-auto" : "lg:mr-auto"}`}>
              <Pill bg={COLORS.beginnerBg} color={COLORS.beginnerText}>
                {t.beginners}
              </Pill>
              <span className="text-sm font-semibold" style={{ color: COLORS.muted }}>
                {t.beginnersLegend}
              </span>
            </div>
          </div>

          {/* Timetable — desktop grid */}
          <div className="mt-8 hidden lg:block">
            {/* Column headers */}
            <div className="grid gap-3" style={{ gridTemplateColumns: GRID_COLS }}>
              <div />
              {PERIODS.map((p) => (
                <div key={p.key} className="flex flex-col items-center justify-end pb-1">
                  <span className="font-heading text-xl font-semibold" style={{ color: COLORS.ink }}>
                    {en ? p.labelEn : p.label}
                  </span>
                  <span
                    className="text-xs font-bold"
                    style={{ color: COLORS.periodTime, direction: "ltr" }}
                  >
                    {p.range}
                  </span>
                </div>
              ))}
            </div>

            {/* Day rows */}
            {schedule.filter(hasSessions).map((row) => (
              <div
                key={row.day}
                className="grid items-stretch gap-3 border-t py-3"
                style={{ gridTemplateColumns: GRID_COLS, borderColor: COLORS.border }}
              >
                <div
                  className="flex items-center font-heading text-2xl font-semibold"
                  style={{ color: COLORS.ink }}
                >
                  {dayLabel(row.day)}
                </div>
                {PERIODS.map((p) => (
                  <PeriodCell key={p.key} sessions={row[p.key]} linked={linked} lang={lang} />
                ))}
              </div>
            ))}
          </div>

          {/* Timetable — mobile stacked by day */}
          <div className="mt-8 lg:hidden">
            {schedule.filter(hasSessions).map((row) => (
              <div key={row.day} className="border-t py-4" style={{ borderColor: COLORS.border }}>
                <h2 className="mb-3 font-heading text-2xl font-semibold" style={{ color: COLORS.ink }}>
                  {dayLabel(row.day)}
                </h2>
                <div className="flex flex-col gap-3">
                  {PERIODS.flatMap((p) =>
                    row[p.key].map((s, i) => (
                      <div key={`${p.key}-${i}`}>
                        <div className="mb-1 text-xs font-bold" style={{ color: COLORS.periodTime }}>
                          {en ? p.labelEn : p.label}
                        </div>
                        <SessionCard s={s} linked={linked} lang={lang} />
                      </div>
                    )),
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <footer
            className="mt-10 flex items-center justify-center gap-3 text-sm"
            style={{ color: COLORS.periodTime }}
          >
            <span className="h-px w-6" style={{ background: COLORS.footerLine }} />
            {t.footer}
            <span className="h-px w-6" style={{ background: COLORS.footerLine }} />
          </footer>
    </div>
  );
};

export default WeeklyPractices;
