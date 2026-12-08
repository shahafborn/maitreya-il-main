/**
 * Six Yogas of Niguma - Ein Gedi retreat (Hebrew)
 * ================================================
 * Residential 6-night retreat at Ein Gedi Field School, 6-12 Dec 2026 (Hanukkah).
 * Teachers: Lama Glenn Mullin, Drupon Chongwol-la. Vajrayogini empowerment.
 *
 * A content-swapped clone of EinGediRetreatV2 (the June 2026 healing retreat) -
 * same Esalen-style layout, same modal and gallery code. Content source (vault):
 * teachers-visit-nov-dec-2026/marketing/ein-gedi-landing-page-content.md
 *
 * Registration: the shared RegistrationModal (embedPayment) posts to n8n EGN_Register,
 * which mints a Cardcom page per person (DDE pattern); the payment loads inside the
 * dialog. Tier ids are the codes n8n charges by - the page never sends an amount.
 * Hidden test tier (1 NIS) via ?test=<TEST_KEY>.
 * Private team ticket (3,000 NIS, room for two, full board) via ?ticket=<TEAM_KEY> - for the
 * visit's operations team only, never on the public page.
 */
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

import { useRetreatSEO } from "@/components/retreat/hooks/useRetreatSEO";
import { useEventJsonLd, type EventJsonLdConfig } from "@/components/retreat/hooks/useEventJsonLd";
import { useRetreatPurchaseTracking } from "@/components/retreat/hooks/useMetaPixelRetreat";
import { usePaymentReturn } from "@/components/retreat/hooks/usePaymentReturn";
import { useState, useEffect, useCallback, useRef, type FormEvent } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { X, ChevronRight, ChevronLeft, Loader2, CheckCircle2, XCircle, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { trackMeta, generateEventId } from "@/lib/metaPixel";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { UpcomingEvents } from "@/components/retreat/UpcomingEvents";
import { CountdownBadge } from "@/components/retreat/CountdownBadge";
import { hasEnded, todayInIsrael } from "@/site/today";
import { RegistrationModal } from "@/components/retreat/RegistrationModal";
import { InquirySection, type InquiryQuestion } from "@/components/retreat/InquirySection";
import type { InquiryConfig } from "@/components/retreat/InquiryForm";
import { InquiryNudge, nudgeAlreadySeen } from "@/components/retreat/InquiryNudge";
import type { RegistrationConfig } from "@/components/retreat/types";
import maitreyaLogo from "@/assets/maitreya-logo.png";
import heroImage from "@/assets/healing-kundalini-2026/hero-niguma.jpg";
import heroImageMobile from "@/assets/healing-kundalini-2026/hero-niguma-mobile.jpg";
import nigumaMural from "@/assets/healing-kundalini-2026/niguma-mural.jpg";
import vajrayoginiThangka from "@/assets/healing-kundalini-2026/vajrayogini-thangka.jpg";
import lamaGlennPhoto from "@/assets/retreat/lama-glenn-big.jpg";
import druponPhoto from "@/assets/retreat/drupon-chongwol.png";
import venuePhoto1 from "@/assets/retreat/venue-eingedi-1.jpg";
import venuePhoto2 from "@/assets/retreat/venue-eingedi-2.jpg";
import venuePhoto3 from "@/assets/retreat/venue-eingedi-3.jpg";
import venuePhoto4 from "@/assets/retreat/venue-eingedi.jpg";
import gallery1 from "@/assets/retreat/gallery-1.jpg";
import gallery2 from "@/assets/retreat/gallery-2.jpg";
import gallery3 from "@/assets/retreat/gallery-3.jpg";
import gallery4 from "@/assets/retreat/gallery-4.jpg";
import gallery5 from "@/assets/retreat/gallery-5.jpg";
import gallery6 from "@/assets/retreat/gallery-6.jpg";
import gallery7 from "@/assets/retreat/gallery-7.jpg";
import gallery8 from "@/assets/retreat/gallery-8.jpg";
import gallery9 from "@/assets/retreat/gallery-9.jpg";
import gallery10 from "@/assets/retreat/gallery-10.jpg";
import gallery11 from "@/assets/retreat/gallery-11.jpg";
import gallery12 from "@/assets/retreat/gallery-12.jpg";
import gallery13 from "@/assets/retreat/gallery-13.jpg";
import gallery14 from "@/assets/retreat/gallery-14.jpg";
import gallery15 from "@/assets/retreat/gallery-15.jpg";

const N8N_WEBHOOK_URL = "https://tknstk.app.n8n.cloud/webhook/EGN_Register";
/** Test payments: `?test=q8w3zr` preselects a hidden 1 NIS option (refund from Cardcom). */
const TEST_KEY = "q8w3zr";
const TEST_TIER: RoomType = "EGN_2026_Test";
/**
 * Private offer for the visit's operations team (צוות תפעול הביקור): the full
 * retreat in a room for two, full board, at a team price. Not on the pricing cards, not in the
 * structured data; the link `?ticket=<TEAM_KEY>` opens the form locked on it.
 */
const TEAM_KEY = "tzevet-m8k2";
const TEAM_TIER: RoomType = "EGN_2026_Team";
/**
 * Split payment (Shahaf, 18.10): room for 4 paid as 2,000 NIS by Bit (to the Sangha by hand)
 * + the 1,950 NIS balance by card, up to 5 payments. Link only: `?ticket=<SPLIT_KEY>`.
 * The Bit part is added to the paid row in the sheet by hand when it arrives.
 */
const SPLIT_KEY = "yitra-q4n7";
const SPLIT_TIER: RoomType = "EGN_2026_Quad_Split";
/** Room for 4 at the full price with up to 8 payments (Shahaf, 21.10). Link only: `?ticket=<QUAD8_KEY>`. */
const QUAD8_KEY = "shmone-k7d4";
const QUAD8_TIER: RoomType = "EGN_2026_Quad_8";
/** No lodging, the whole retreat (hidden from the page since 7.10). Link only: `?ticket=<NOLODGING_KEY>` (Shahaf, 29.10). */
const NOLODGING_KEY = "bli-lina-p3x9";
const NOLODGING_TIER: RoomType = "EGN_2026_NoLodging";
/** Zoom, the whole retreat, 650 NIS, up to 5 payments (Shahaf, 1.11). Link only: `?ticket=<ZOOM_KEY>`. */
const ZOOM_KEY = "zoom-h6t2";
const ZOOM_TIER: RoomType = "EGN_2026_Zoom";
/** Room for 4, full price, 5 payments, invoice line "השתלמות מקצועית" (Shahaf, 5.11). Link only: `?ticket=<TRAINING_KEY>`. */
const TRAINING_KEY = "hishtalmut-v5c8";
const TRAINING_TIER: RoomType = "EGN_2026_Quad_Training";
/** Day visitor, no room, Sun-Wed 6-9.12, 6 meals (Sun dinner .. Wed lunch), 600 NIS (Shahaf, 22.11, for Shmuel Shaul; 800 -> 600 on 28.11). Link only: `?ticket=<DAYVISIT_KEY>`. */
const DAYVISIT_KEY = "yom-a4m8";
const DAYVISIT_TIER: RoomType = "EGN_2026_DayVisit_4";
/** Partial stay, room for 4, 3 days / 2 nights Mon-Wed 7-9.12, full board, 1,875 NIS (750 x 2.5) (Shahaf, 28.11, for Idit Pelleg). Link only: `?ticket=<PARTIAL2N_KEY>`. */
const PARTIAL2N_KEY = "lina-2-n5c2";
const PARTIAL2N_TIER: RoomType = "EGN_2026_Partial_2N";
/** One night, room for 4, Fri-Sat 11-12.12, meals Fri lunch to Sat lunch, 750 NIS (Shahaf, 8.12, for Sharon Avital). Link only: `?ticket=<PARTIAL1N_KEY>`. */
const PARTIAL1N_KEY = "lina-1-s7v4";
const PARTIAL1N_TIER: RoomType = "EGN_2026_Partial_1N";
/** Upgrade from no lodging to a room for 4, 4 nights Tue-Sat 8-12.12, full board, 1,350 NIS on top of the no-lodging ticket (Shahaf, 8.12, for Yair Hod Rand). Link only: `?ticket=<UPGRADE4N_KEY>`. */
const UPGRADE4N_KEY = "lina-4-y8h3";
const UPGRADE4N_TIER: RoomType = "EGN_2026_Upgrade_4N";
/** One more night for Idit Pelleg, room for 4, Wed-Thu 9-10.12, with meals, 750 NIS on top of her 7-9.12 ticket (Shahaf, 8.12). Link only: `?ticket=<EXTEND1N_KEY>`. */
const EXTEND1N_KEY = "lina-plus-i6d3";
const EXTEND1N_TIER: RoomType = "EGN_2026_Extend_1N";

/**
 * The machine-readable twin of the page: start and end from the arrival block
 * ("מתחיל ביום ראשון... בשעה 12:00, ומסתיים ביום שבת... בשעה 15:00"), venue from
 * the location section, prices from the tiers above. Prices also live in the n8n
 * EGN_Register options - change both together. The early bird (3,700 until 4.10.2026)
 * ended on 5.10.2026 at 08:00 (task `six-yogas-end-early-bird-price`).
 */
const eventJsonLd: EventJsonLdConfig = {
  name: "שש היוגות של ניגומה",
  description:
    "שבעה ימי לימוד ותרגול של שש היוגות של ניגומה - הדרך הנשגבת להארה של דאקיני החוכמה - עם לאמה גלן מולין, כולל העצמת ואג׳ראיוגיני. בית ספר שדה עין גדי, ים המלח, בחנוכה, 6-12 בדצמבר 2026.",
  url: "https://maitreya.org.il/events/six-yogas-niguma-retreat",
  image: "https://maitreya.org.il/og-six-yogas-niguma.jpg",
  startDate: "2026-12-06T12:00:00+02:00",
  endDate: "2026-12-12T15:00:00+02:00",
  place: {
    kind: "venue",
    name: "בית ספר שדה עין גדי",
    locality: "עין גדי",
    region: "ים המלח",
  },
  performers: ["לאמה גלן מולין", "דרופון צ׳ונגוואל-לה"],
  // validFrom = the day this page went live with its registration open.
  offers: [
    { name: "לינה בחדר ל-4, כל הריטריט", price: 3950, validFrom: "2026-10-05" },
  ],
};

/*
 * Early-bird countdown badge on the hero (Shahaf, 27.9, option A: the same navy-and-gold badge as
 * the early-bird poster and newsletter). The end date is the early-bird offer's `validThrough`
 * above, so the badge moves with it: the last seven days "השבוע האחרון", the last day
 * "היום האחרון", then it is gone. Nothing to switch off by hand.
 */
const EARLY_BIRD_ENDS = eventJsonLd.offers?.find((o) => o.validThrough)?.validThrough ?? "";

export const earlyBirdPhase = (today = todayInIsrael(), ends = EARLY_BIRD_ENDS): "week" | "day" | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ends)) return null;
  if (today === ends) return "day";
  if (today > ends) return null;
  const daysLeft = (Date.parse(ends) - Date.parse(today)) / 86_400_000;
  return daysLeft <= 7 ? "week" : null;
};

// "יום ראשון, 4.10" - the weekday and day.month of the end date.
const earlyBirdDeadline = (ends = EARLY_BIRD_ENDS) => {
  const d = new Date(`${ends}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(d);
  return `${weekday}, ${d.getUTCDate()}.${d.getUTCMonth() + 1}`;
};

const EarlyBirdBadge = ({ phase, onClick }: { phase: "week" | "day"; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`${phase === "week" ? "השבוע האחרון" : "היום האחרון"} למחיר המוקדם - להרשמה`}
    className="absolute top-2 left-3 md:top-8 md:left-8 z-10 flex h-[112px] w-[112px] md:h-[150px] md:w-[150px] flex-col items-center justify-center rounded-full text-center text-white transition-transform duration-200 hover:scale-105"
    style={{
      backgroundColor: "#14234A",
      border: `2px solid ${GOLD}`,
      boxShadow: `0 6px 18px rgba(0,0,0,0.35), inset 0 0 0 5px #14234A, inset 0 0 0 6px rgba(201,169,97,0.7)`,
      lineHeight: 1.15,
    }}
  >
    <span className="text-[10px] md:text-sm font-bold">{phase === "week" ? "השבוע האחרון" : "היום האחרון"}</span>
    <span
      className="my-0.5 text-lg md:text-2xl font-bold"
      style={{ color: GOLD, fontFamily: "'Frank Ruhl Libre', serif" }}
    >
      למחיר
      <br />
      המוקדם
    </span>
    <span className="whitespace-nowrap border-t pt-0.5 md:pt-1 text-[10px] md:text-xs" style={{ borderColor: "rgba(201,169,97,0.6)" }}>
      {/* Phones: the short date, so the badge stays small and clear of the title. */}
      <span className="md:hidden">{phase === "week" ? `עד ${earlyBirdDeadline().split(", ")[1]}` : earlyBirdDeadline().split(", ")[1]}</span>
      <span className="hidden md:inline">{phase === "week" ? `עד ${earlyBirdDeadline()}` : earlyBirdDeadline()}</span>
    </span>
  </button>
);

// Exported so the test suite can assert on the hidden tiers - see src/test/he-team-tier.test.tsx.
export const registrationConfig: RegistrationConfig = {
  title: "הרשמה לריטריט",
  subtitle: "שש היוגות של ניגומה | 6-12 בדצמבר 2026",
  webhookUrl: N8N_WEBHOOK_URL,
  contentName: "Six Yogas of Niguma Retreat",
  currency: "ILS",
  lang: "he",
  dir: "rtl",
  // Tier ids are the codes n8n charges by; amounts and installment caps live in EGN_Register.
  tiers: [
    { id: "EGN_2026_Quad", title: "לינה בחדר ל-4, כל הריטריט", note: "6 לילות, ארוחות מלאות | עד 5 תשלומים", priceDisplay: "3,950", priceValue: 3950, currencySymbol: "₪" },
    // No-lodging ticket: hidden from the public page and the form since 7.10 (Shahaf). Kept as a hidden tier so its id stays valid in n8n.
    { id: "EGN_2026_NoLodging", title: "ללא לינה, כל הריטריט", note: "כולל ארוחת צהריים וכיבוד - עד 4 תשלומים", hidden: true, priceDisplay: "1,950", priceValue: 1950, currencySymbol: "₪" },
    // Operations-team ticket: a room for TWO, full board, team price. Link only.
    { id: "EGN_2026_Team", title: "צוות תפעול הביקור - לינה בחדר ל-2", note: "6 לילות, ארוחות מלאות וכל השיעורים והתרגולים | עד 10 תשלומים", hidden: true, priceDisplay: "3,000", priceValue: 3000, currencySymbol: "₪" },
    // Split payment: the card balance of a room for 4 after 2,000 NIS by Bit. Link only.
    { id: "EGN_2026_Quad_Split", title: "לינה בחדר ל-4 - יתרת תשלום באשראי", note: "אחרי 2,000 ₪ ב-Bit | עד 5 תשלומים", hidden: true, priceDisplay: "1,950", priceValue: 1950, currencySymbol: "₪" },
    // Room for 4, full price, up to 8 payments. Link only.
    { id: "EGN_2026_Quad_8", title: "לינה בחדר ל-4, כל הריטריט", note: "6 לילות, ארוחות מלאות | עד 8 תשלומים", hidden: true, priceDisplay: "3,950", priceValue: 3950, currencySymbol: "₪" },
    // Zoom, the whole retreat (Hebrew). Link only.
    // Room for 4 with the invoice reading "השתלמות מקצועית" (employer / training-fund reimbursement). Link only.
    { id: "EGN_2026_Quad_Training", title: "לינה בחדר ל-4, כל הריטריט", note: "6 לילות, ארוחות מלאות | עד 5 תשלומים", lockedHighlight: "בקבלה ייכתב: השתלמות מקצועית", hidden: true, priceDisplay: "3,950", priceValue: 3950, currencySymbol: "₪" },
    // Day visitor, no room, Sunday-Wednesday 6-9.12, lunch and dinner. Link only.
    { id: "EGN_2026_DayVisit_4", title: "ללא לינה, ראשון-רביעי 6-9.12", note: "4 ימים, 6 ארוחות: מערב ראשון עד צהרי רביעי | עד 2 תשלומים", hidden: true, priceDisplay: "600", priceValue: 600, currencySymbol: "₪" },
    // Partial stay: room for 4, 3 days / 2 nights Monday-Wednesday 7-9.12, full board. Link only.
    { id: "EGN_2026_Partial_2N", title: "לינה בחדר ל-4, שני-רביעי 7-9.12", note: "2 לילות, ארוחות מלאות | עד 2 תשלומים", hidden: true, priceDisplay: "1,875", priceValue: 1875, currencySymbol: "₪" },
    // One night: room for 4, Friday-Saturday 11-12.12, Friday lunch to Saturday lunch. Link only.
    { id: "EGN_2026_Partial_1N", title: "לינה בחדר ל-4, שישי-שבת 11-12.12", note: "לילה אחד, מצהרי שישי עד צהרי שבת | עד 2 תשלומים", hidden: true, priceDisplay: "750", priceValue: 750, currencySymbol: "₪" },
    // Upgrade: no lodging -> room for 4, Tuesday-Saturday 8-12.12, full board, on top of the no-lodging ticket. Link only.
    { id: "EGN_2026_Upgrade_4N", title: "שדרוג ללינה בחדר ל-4, שלישי-שבת 8-12.12", note: "4 לילות, ארוחות מלאות, בנוסף לכרטיס ללא לינה | עד 2 תשלומים", hidden: true, priceDisplay: "1,350", priceValue: 1350, currencySymbol: "₪" },
    { id: "EGN_2026_Extend_1N", title: "תוספת לילה בחדר ל-4, רביעי-חמישי 9-10.12", note: "לילה אחד עם ארוחות, בנוסף לימים שכבר יש לך | עד 2 תשלומים", hidden: true, priceDisplay: "750", priceValue: 750, currencySymbol: "₪" },
    { id: "EGN_2026_Zoom", title: "השתתפות בזום, כל הריטריט", note: "כל המפגשים בשידור חי, כולל ההקלטות | עד 5 תשלומים", hidden: true, priceDisplay: "650", priceValue: 650, currencySymbol: "₪" },
    {
      id: "EGN_2026_Test",
      title: "בדיקת תשלום",
      note: "סכום בדיקה, בין 0.10 ל-5 ש״ח",
      hidden: true,
      openAmount: true,
      openAmountMin: 0.1,
      openAmountMax: 5,
      openAmountDefault: 0.1,
      openAmountLabel: "סכום הבדיקה",
      openAmountNote: "בין 0.10 ל-5 ש״ח. אפשר לשנות.",
      openAmountError: "יש למלא סכום בין 0.10 ל-5 ש״ח",
      priceDisplay: "",
      priceValue: 0,
      currencySymbol: "₪",
    },
  ],
  showTierSelect: true,
  tierSelectLabel: "אופן ההשתתפות",
  termsUrl: "https://maitreya.org.il/events/six-yogas-niguma-retreat/terms",
  askGender: true,
  askFoodPref: true,
  // Everyone but the Zoom ticket comes to Ein Gedi: only they get the room, meal and ride questions.
  residentialTierIds: ["EGN_2026_Quad", "EGN_2026_NoLodging", "EGN_2026_Team", "EGN_2026_Quad_Split", "EGN_2026_Quad_8", "EGN_2026_Quad_Training", "EGN_2026_DayVisit_4", "EGN_2026_Partial_2N", "EGN_2026_Partial_1N", "EGN_2026_Upgrade_4N", "EGN_2026_Extend_1N", "EGN_2026_Test"],
  askPrevExp: true,
  // Ein Gedi is a two-hour drive for most people: ask where they live and who
  // can offer a ride, and the organisers build the ride list from the sheet.
  askCity: true,
  askRideShare: true,
  storagePrefix: "egn26",
  extraPayload: { source: "six-yogas-niguma-retreat" },
  embedPayment: true,
};

const registrationCopy = {
  tierSelectPlaceholder: "בחרו",
  firstNameLabel: "שם פרטי",
  firstNamePlaceholder: "שם פרטי",
  lastNameLabel: "שם משפחה",
  lastNamePlaceholder: "שם משפחה",
  emailLabel: "אימייל",
  phoneLabel: "טלפון",
  phonePlaceholder: "050-1234567",
  genderLabel: "מגדר",
  genderMale: "גבר",
  genderFemale: "אישה",
  foodLabel: "העדפת אוכל",
  foodRegular: "רגיל",
  foodVegetarian: "צמחוני",
  foodVegan: "טבעוני",
  foodPlaceholder: "בחרו",
  prevExpLabel: "ניסיון קודם בלימודים בודהיסטים",
  prevExpPlaceholder: "בחרו",
  prevExpExtensive: "רב",
  prevExpIntermediate: "בינוני",
  prevExpLimited: "מועט",
  prevExpNone: "ללא",
  messageLabel: "הודעה למארגנים",
  messagePlaceholder: "רוצים לשתף אותנו במשהו?",
  cityLabel: "עיר מגורים",
  cityPlaceholder: "באיזו עיר אתם גרים?",
  rideShareLabel: "אשמח להציע טרמפ למשתתפים אחרים מהאזור שלי",
  termsPrefix: "אני מאשר/ת את",
  termsLinkLabel: "תנאי הריטריט וההרשמה",
  termsSuffix: "ומסכים/ה לקבל עדכונים מאיטרייה סנגהה ישראל.",
  submitLabel: "שליחה ומעבר לתרומה",
  submittingLabel: "שולח...",
  submitFootnote: "התשלום מתבצע כאן בעמוד, בעמוד סליקה מאובטח. ההרשמה תסתיים רק לאחר התשלום.",
  amountLabel: "סכום",
  amountNote: "כל סכום, כפי יכולתכם.",
  errAmount: "יש למלא סכום",
  paymentTitle: "תשלום",
  paymentNote:
    "התשלום נגבה על ידי מאיטרייה סנגהה ישראל (ע״ר) באמצעות קארדקום. אפשר לשלם בכרטיס אשראי או בביט, ובתשלומים. הקבלה תישלח לאימייל שמילאתם.",
  errTier: "יש לבחור אפשרות",
  errFname: "יש למלא שם פרטי",
  errLname: "יש למלא שם משפחה",
  errEmail: "יש למלא אימייל",
  errEmailInvalid: "כתובת אימייל לא תקינה",
  errPhone: "יש למלא טלפון",
  errPhoneInvalid: "מספר טלפון לא תקין (למשל 0501234567)",
  errGender: "יש לבחור מגדר",
  errFood: "יש לבחור העדפת אוכל",
  errPrevExp: "יש לבחור ניסיון קודם",
  errCity: "יש למלא עיר מגורים",
  errConfirmed: "יש לאשר את התנאים",
  errServer: "שגיאה בשרת, נסו שוב",
  errNoPaymentUrl: "לא התקבל קישור לתשלום",
  errGeneric: "שגיאה בשליחת הטופס",
};


type RoomType = "EGN_2026_Quad" | "EGN_2026_NoLodging" | "EGN_2026_Team" | "EGN_2026_Quad_Split" | "EGN_2026_Quad_8" | "EGN_2026_Quad_Training" | "EGN_2026_Zoom" | "EGN_2026_DayVisit_4" | "EGN_2026_Partial_2N" | "EGN_2026_Partial_1N" | "EGN_2026_Upgrade_4N" | "EGN_2026_Extend_1N" | "EGN_2026_Test" | "";



const galleryImages = [gallery4, gallery1, gallery3, gallery8, gallery2, gallery9, gallery10, gallery7, gallery5, gallery6, gallery11, gallery12, gallery13, gallery14, gallery15];

/* ============================================================
   Esalen-inspired design:
   - Off-white/cream background
   - Gold accent color (#C9A961)
   - Single-column, generous whitespace
   - Full-width hero image (not background)
   - Circular teacher photos
   - Elegant serif-like headings
   - Gold lotus bullet points
   - Multiple CTA touchpoints
   - Calm, premium, unhurried feel
   ============================================================ */

/** Where call-back requests go (n8n EGN_Inquiry: sheet + sangha inbox, cc Dorit)
 *  and the WhatsApp line. Shared by the questions section, the box in the
 *  registration form and the corner card. A module constant on purpose: the
 *  form keeps its view only while this object stays the same. */
const INQUIRY: InquiryConfig = {
  webhookUrl: "https://tknstk.app.n8n.cloud/webhook/EGN_Inquiry",
  pageId: "six-yogas-niguma-retreat",
  whatsapp: "972544905031",
  whatsappDisplay: "054-4905031",
  whatsappText: "שלום, יש לי שאלה על ריטריט שש היוגות של ניגומה בעין גדי",
};

/** "What to know" list beside the call-back form. Every answer restates
 *  something the page already says - keep them in step if the page changes. */
const INQUIRY_QUESTIONS: InquiryQuestion[] = [
  { q: "מה לומדים בריטריט?", a: "את שש היוגות של ניגומה, מהתרגולים החשובים ביותר בבודהיזם הטנטרי, שמתורגלים ברציפות כבר יותר מאלף שנה. לאמה גלן מלמד אותן שלב אחר שלב: לימוד, הדרכה מעשית ותרגול מודרך." },
  { q: "זה מתאים לי אם אין לי ניסיון?", a: "כן. הריטריט מתאים למתרגלים מתחילים ומתקדמים, וכל הלימוד מתורגם לעברית." },
  { q: "איך נראה יום בריטריט?", a: "לימוד, תרגול מודרך, יוגה ומדיטציה בבוקר ואחר הצהריים, עם הפסקת צהריים ארוכה באמצע. למעוניינים יש גם מדיטציה מוקדמת בבוקר ופעילויות ערב." },
  { q: "איפה ישנים ומה אוכלים?", a: "בחדרים לארבעה בבית ספר שדה עין גדי, עם שירותים, מקלחת ומזגן בכל חדר. שלוש ארוחות ביום כלולות, ואפשר לבקש ארוחה צמחונית." },
  { q: "אפשר לשלם בתשלומים?", a: "כן, עד 5 תשלומים." },
];

const GOLD = "#C9A961";
const DARK = "#1A1A1A";
const CREAM = "#FAF8F5";
const WARM_GRAY = "#6B635A";

const GoldDot = () => (
  <span className="inline-block w-2 h-2 rounded-full shrink-0 mt-2" style={{ backgroundColor: GOLD }} />
);

const CTAButton = ({ children, className = "", onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) => (
  <button
    onClick={onClick}
    className={`px-10 py-4 text-lg font-semibold text-white rounded-full shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.03] cursor-pointer ${className}`}
    style={{ backgroundColor: GOLD }}
  >
    {children}
  </button>
);

/* ── Payment Status Modal ── */
const PaymentStatusModal = ({ status, onClose }: { status: "success" | "failed"; onClose: () => void }) => (
  <Dialog open onOpenChange={onClose}>
    <DialogContent
      dir="rtl"
      className="max-w-md rounded-xl border-0 text-center"
      style={{ fontFamily: "'Open Sans', 'Heebo', sans-serif" }}
    >
      <div className="py-6 space-y-4">
        {status === "success" ? (
          <>
            <CheckCircle2 className="h-16 w-16 mx-auto" style={{ color: "#4CAF50" }} />
            <DialogHeader className="text-center sm:text-center">
              <DialogTitle className="text-2xl font-bold" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif", color: DARK }}>
                ההרשמה בוצעה בהצלחה!
              </DialogTitle>
              <DialogDescription className="text-base mt-3 leading-relaxed" style={{ color: WARM_GRAY }}>
                תודה שנרשמתם לריטריט "שש היוגות של ניגומה".
                <br />
                אישור הרשמה ופרטים נוספים יישלחו אליכם במייל.
              </DialogDescription>
            </DialogHeader>
            <div className="bg-stone-50 rounded-lg p-4 text-sm space-y-1" style={{ color: WARM_GRAY }}>
              <p className="font-semibold" style={{ color: DARK }}>פרטי הריטריט</p>
              <p>6-12 בדצמבר 2026</p>
              <p>בית ספר שדה עין גדי, ים המלח</p>
            </div>
          </>
        ) : (
          <>
            <XCircle className="h-16 w-16 mx-auto text-red-500" />
            <DialogHeader className="text-center sm:text-center">
              <DialogTitle className="text-2xl font-bold" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif", color: DARK }}>
                אירעה שגיאה בתשלום
              </DialogTitle>
              <DialogDescription className="text-base mt-3 leading-relaxed" style={{ color: WARM_GRAY }}>
                התשלום לא הושלם. ניתן לנסות שוב או ליצור קשר איתנו.
              </DialogDescription>
            </DialogHeader>
          </>
        )}
        <div className="flex flex-col gap-3 pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 text-base font-bold text-white rounded-full shadow-md transition-all duration-300 hover:shadow-lg"
            style={{ backgroundColor: GOLD }}
          >
            {status === "success" ? "סגור" : "חזרה לדף הריטריט"}
          </button>
          {status === "failed" && (
            <a
              href="mailto:maitreyasanghaisrael@gmail.com"
              className="text-sm underline underline-offset-4 transition-colors hover:text-[#C9A961]"
              style={{ color: WARM_GRAY }}
            >
              צרו קשר: maitreyasanghaisrael@gmail.com
            </a>
          )}
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

/* ── Mailing List Signup Component ── */
const MailingListSignup = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    try {
      const { error } = await supabase.functions.invoke("mailchimp-sync", {
        body: { email, tag: "Hebrew" },
      });
      if (error) throw error;
      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section className="py-16 px-4" style={{ backgroundColor: "#F5F0EB" }} dir="rtl">
      <div className="max-w-xl mx-auto text-center">
        <h2
          className="text-2xl md:text-3xl font-bold mb-3"
          style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}
        >
          הישארו מעודכנים
        </h2>
        <p className="mb-6" style={{ color: WARM_GRAY }}>
          הירשמו לרשימת התפוצה שלנו וקבלו עדכונים על ריטריטים, סדנאות ואירועים נוספים
        </p>

        {status === "success" ? (
          <div className="flex items-center justify-center gap-2 text-green-700">
            <CheckCircle2 className="h-5 w-5" />
            <span>תודה! נרשמת בהצלחה</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <input
              type="email"
              required
              placeholder="כתובת אימייל"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setStatus("idle"); }}
              className="w-full sm:w-72 px-4 py-3 rounded-lg border border-stone-300 bg-white text-right focus:outline-none focus:ring-2 focus:ring-[#C9A961]"
              dir="ltr"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="px-6 py-3 rounded-lg text-white font-medium flex items-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: GOLD }}
            >
              {status === "loading" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              הרשמה
            </button>
          </form>
        )}

        {status === "error" && (
          <p className="mt-3 text-red-600 text-sm flex items-center justify-center gap-1">
            <XCircle className="h-4 w-4" />
            שגיאה בהרשמה, נסו שוב
          </p>
        )}
      </div>
    </section>
  );
};

const SixYogasNigumaRetreat = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  /* The retreat's own end date, the one already declared to Google above,
     decides whether this page still sells. Once it has passed, every way into
     the registration form goes and the upcoming-events cards take the place of
     the first CTA, under the hero. Nothing to switch off by hand. */
  const concluded = hasEnded(eventJsonLd.endDate);
  const earlyBird = concluded ? null : earlyBirdPhase();
  const testMode = searchParams.get("test") === TEST_KEY;
  const ticketKey = searchParams.get("ticket");
  // A tier reached by private link: the test ticket, the team offer, or the split-payment balance.
  const linkTier: RoomType = testMode ? TEST_TIER : ticketKey === TEAM_KEY ? TEAM_TIER : ticketKey === SPLIT_KEY ? SPLIT_TIER : ticketKey === QUAD8_KEY ? QUAD8_TIER : ticketKey === NOLODGING_KEY ? NOLODGING_TIER : ticketKey === ZOOM_KEY ? ZOOM_TIER : ticketKey === TRAINING_KEY ? TRAINING_TIER : ticketKey === DAYVISIT_KEY ? DAYVISIT_TIER : ticketKey === PARTIAL2N_KEY ? PARTIAL2N_TIER : ticketKey === PARTIAL1N_KEY ? PARTIAL1N_TIER : ticketKey === UPGRADE4N_KEY ? UPGRADE4N_TIER : ticketKey === EXTEND1N_KEY ? EXTEND1N_TIER : "";
  const [modalOpen, setModalOpen] = useState(false);
  const [preselectedRoom, setPreselectedRoom] = useState<RoomType>("");
  /** The form opens on the call-back view when the corner card sends people there. */
  const [modalView, setModalView] = useState<"form" | "inquiry">("form");
  /** Corner card: once per visit, after the form was closed with nothing sent. */
  const [nudge, setNudge] = useState(false);
  const { paymentStatus, closePaymentStatus } = usePaymentReturn();

  // Meta pixel: InitiateCheckout is fired by the shared modal on submit; Purchase fires here on
  // return from Cardcom (the hook also logs payment_success / payment_failed to gtag) with the same
  // purchase-<reg_token> id that n8n sends server-side, so Meta dedupes the pair.
  useRetreatPurchaseTracking({ paymentStatus, contentName: registrationConfig.contentName, storagePrefix: registrationConfig.storagePrefix });

  const trackEvent = (event: string, params?: Record<string, string>) => {
    window.gtag?.("event", event, params);
  };

  const openRegistration = (room: RoomType = "") => {
    trackEvent("registration_modal_open", room ? { room_type: room } : undefined);
    trackMeta("Lead", room ? { content_name: room } : undefined);
    // The test link always locks on the test ticket. The team link opens on its
    // option from the generic buttons, but a click on a specific card wins.
    setPreselectedRoom(testMode ? TEST_TIER : room || linkTier);
    setModalView("form");
    setNudge(false);
    setModalOpen(true);
  };

  // A private link opens the form straight away, locked on its hidden option.
  useEffect(() => {
    if (linkTier && !paymentStatus) { setPreselectedRoom(linkTier); setModalOpen(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkTier]);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  // Repeat images enough times so the user never reaches an edge
  const REPEATS = 7;
  const MID_START = Math.floor(REPEATS / 2) * galleryImages.length;
  const extendedImages = Array.from({ length: REPEATS }, () => galleryImages).flat();
  const [carouselIndex, setCarouselIndex] = useState(MID_START);

  // Map extended index back to real index for dots/lightbox
  const realIndex = carouselIndex % galleryImages.length;

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const [isPaused, setIsPaused] = useState(false);
  const [openSchedule, setOpenSchedule] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const carouselRef = useRef<HTMLDivElement>(null);

  // Silently reset to middle when drifting too far from center
  const resetIfNeeded = useCallback((idx: number) => {
    const len = galleryImages.length;
    const lowerBound = len;
    const upperBound = (REPEATS - 1) * len;
    if (idx < lowerBound || idx >= upperBound) {
      const real = ((idx % len) + len) % len;
      const resetIdx = MID_START + real;
      requestAnimationFrame(() => {
        if (carouselRef.current) {
          carouselRef.current.style.transition = "none";
        }
        setCarouselIndex(resetIdx);
        requestAnimationFrame(() => {
          if (carouselRef.current) {
            carouselRef.current.style.transition = "";
          }
        });
      });
    }
  }, [MID_START]);

  const nextSlide = useCallback(() => {
    setCarouselIndex((prev) => {
      const next = prev + 1;
      resetIfNeeded(next);
      return next;
    });
  }, [resetIfNeeded]);

  const prevSlide = useCallback(() => {
    setCarouselIndex((prev) => {
      const next = prev - 1;
      resetIfNeeded(next);
      return next;
    });
  }, [resetIfNeeded]);

  useEffect(() => {
    if (isPaused || lightboxIndex !== null) return;
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [isPaused, lightboxIndex, nextSlide]);

  // Page SEO through the shared hook (adds canonical, site name and twitter tags)
  // Description, url and image come from eventJsonLd above so the prose tags and
  // the structured block can never drift apart.
  useRetreatSEO({
    title: "שש היוגות של ניגומה: ריטריט עם לאמה גלן בעין גדי | 6-12 בדצמבר 2026 | מאיטרייה סנגהה ישראל",
    description: eventJsonLd.description,
    keywords: "שש היוגות של ניגומה, ניגומה, טומו, ואג׳ראיוגיני, ריטריט, עין גדי, ים המלח, חנוכה, לאמה גלן, בודהיזם טיבטי, טנטרה, מאיטרייה סנגהה",
    url: eventJsonLd.url,
    ogImage: eventJsonLd.image,
    locale: "he_IL",
  });
  useEventJsonLd(eventJsonLd);

  return (
    <div dir="rtl" style={{ backgroundColor: CREAM, color: DARK, fontFamily: "'Open Sans', 'Heebo', sans-serif" }} className="min-h-screen">

      {/* ── Nav Bar ── */}
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-white/90 border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-3 flex items-center justify-between">
          <a href="https://maitreya.org.il/">
            <img src={maitreyaLogo} alt="מאיטרייה סנגהה ישראל" className="h-11 object-contain" />
          </a>
          <button
            className="py-2.5 px-6 text-base font-bold text-white rounded-full shadow-md hover:shadow-xl hover:scale-110 hover:brightness-110 transition-all duration-200"
            style={{ backgroundColor: "#B8860B" }}
            onClick={concluded ? () => navigate("/events") : () => openRegistration()}
          >
            {concluded ? "לאירועים" : "להרשמה"}
          </button>
        </div>
      </nav>

      {/* ── Hero Image (full-width, not background) ── */}
      <section className="relative">
        {/* Phone: an upper-body cut with her face in the top third, clear of the title. Desktop: the full panel zoomed to width. */}
        <img
          src={heroImageMobile}
          alt="ניגומה - ציור טיבטי"
          className="w-full h-[60vh] object-cover md:hidden"
          style={{ objectPosition: "center 12%" }}
        />
        <img
          src={heroImage}
          alt="ניגומה - ציור טיבטי"
          className="w-full h-[65vh] object-cover hidden md:block"
          style={{ objectPosition: "center 32%" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 md:from-black/70 via-black/35 md:via-black/40 via-[75%] to-transparent" />
        {earlyBird && <EarlyBirdBadge phase={earlyBird} onClick={() => openRegistration("EGN_2026_Quad")} />}
        {/* Countdown to the first day; the early-bird badge owns this corner while it runs. */}
        {!concluded && !earlyBird && <CountdownBadge startDate={eventJsonLd.startDate} lang="he" onClick={() => openRegistration()} />}
        <div className="absolute bottom-0 inset-x-0 p-8 md:p-16">
          <div className="max-w-4xl mx-auto text-center md:text-start" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.45)" }}>
            <h1 className="text-[2.6rem] md:text-5xl lg:text-6xl font-bold text-white leading-none md:leading-tight mb-4" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
              שש היוגות של ניגומה
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-1 md:max-w-2xl">
              הדרך הנשגבת להארה של דאקיני החוכמה
            </p>
            <p className="text-lg md:text-xl text-white/80 mb-2 md:max-w-2xl">
              ריטריט מיוחד בים המלח | כולל העצמת ואג׳ראיוגיני
            </p>
            <p className="text-xl md:text-2xl font-semibold mb-4" style={{ color: GOLD, textShadow: "0 1px 3px rgba(0,0,0,0.35)" }}>
              עם לאמה גלן מולין
            </p>
            <p className="text-lg md:text-xl text-white/70">
              6-12 בדצמבר 2026, בחנוכה | בית ספר שדה עין גדי, ים המלח
            </p>
          </div>
        </div>

      </section>

      {concluded && (
        <UpcomingEvents
          lang="he"
          currentUrl="/events/six-yogas-niguma-retreat"
          ended={{
            eyebrow: "הריטריט הסתיים",
            line: "הריטריט התקיים בדצמבר 2026 וההרשמה סגורה.",
          }}
        />
      )}

      {/* ── Key info strip (visual break between two photo stripes) ── */}
      <div className="py-12 md:py-16" style={{ backgroundColor: CREAM }}>
        <div className="max-w-3xl mx-auto px-6">
          <p className="text-lg md:text-xl leading-[1.8] text-center mb-6" style={{ color: "#3D3830" }}>
            מסורת התרגול הבודהיסטית של שש היוגות של ניגומה, שמקורן במיסטיקנית ההודית ניגומה בת המאה ה-10, היא אחת המערכות היעילות ורבות העוצמה שבמסורת הוואג׳ריאנה (הבודהיזם הטנטרי). שש היוגות מאפשרות לנו להשתמש בגוף, באנרגיה ובתודעה בדרכים יוצאות דופן, שמייצרות מצבים עמוקים של טיהור, הבנה ואושר - ובסופו של דבר מביאות אותנו להארה מלאה.
          </p>
          <p className="text-lg md:text-xl leading-[1.8] text-center mb-8" style={{ color: "#3D3830" }}>
            <strong>לאמה גלן מולין,</strong> תלמידו של הדאלאי לאמה, ומורה בינ״ל לבודהיזם טיבטי, ילמד אותנו לעומק את דרך שש היוגות בריטריט מיוחד זה בים המלח.
          </p>
          {!concluded && (
            <div className="text-center">
              <button
                className="py-3 px-8 text-base font-bold rounded-full border-2 transition-all duration-200 hover:scale-105 hover:shadow-md"
                style={{ borderColor: "#B8860B", color: "#B8860B", backgroundColor: "transparent" }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#B8860B"; e.currentTarget.style.color = "#fff"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#B8860B"; }}
                onClick={() => openRegistration()}
              >
                להרשמה
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── About (photo background + frosted glass panel) ── */}
      <section className="relative py-20 md:py-32">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${venuePhoto1})` }} />
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative z-10 max-w-4xl mx-auto px-6">
          <div className="bg-white/85 backdrop-blur-md rounded-lg p-10 md:p-16 shadow-xl max-w-3xl mx-auto">
            <h2 className="text-sm font-bold tracking-[0.2em] uppercase mb-8" style={{ color: WARM_GRAY, letterSpacing: "0.2em" }}>
              אודות הריטריט
            </h2>
            <div className="space-y-6 text-lg leading-[1.8]" style={{ color: "#3D3830" }}>
              <p>
                הבודהיזם הטנטרי מלמד אותנו טכניקות מדיטציה רבות עוצמה, המביאות להבנה עמוקה של הקיום האנושי, לשחרור מסבל ולפיתוח אהבה וחוכמה. האמצעים המיוחדים של הבודהיזם הטנטרי מאפשרים לנו להשתמש בתהליכי העומק של הגוף והתודעה כדי להגיע למצבי תודעה ייחודיים. מצבים אלו משחררים אותנו מדרכי התפיסה הרגילות המגבילות אותנו, ומאפשרים לנו לפעול מתוך תודעה מיטיבה לנו ולאחרים - ובסופו של דבר - להגיע להארה מלאה בזמן חיים אחד.
              </p>
              <p>
                שש היוגות של ניגומה הן מהתרגולים החשובים ביותר של יוגים ומתרגלים במסורות הבודהיזם הטנטרי של אסיה, והן מתורגלות ברציפות כבר מעל אלף שנה - כולל בשושלת הדלאי לאמות של טיבט. רק בשנים האחרונות החלו ללמד אותן במערב. זוהי הזדמנות מיוחדת ללמוד את המערכת רבת העוצמה הזאת לטרנספורמציה פנימית, ישירות מלב השושלת.
              </p>
              <p>
                בריטריט ילמד לאמה גלן מולין, תלמידו האישי של הדאלאי לאמה ומורה בינ״ל לבודהיזם טיבטי, את שש היוגות שלב אחר שלב - לימוד, הדרכה מעשית ותרגול מודרך.
              </p>
              <p>
                אנו שמחים במיוחד לערוך את הריטריט המיוחד הזה באזור ים המלח - אזור רב עוצמה, ששימש אתר תרגול רוחני לקדושים ולמתרגלים משחר ההיסטוריה. והפעם גם בחנוכה, חג האור והאש - זמן שמתאים במיוחד לתרגולי האש הפנימית.
              </p>
              <p>
                הריטריט מתאים למתרגלים מתחילים ומתקדמים, ויתקיים בליווי תרגום לעברית.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── The Six Yogas ── */}
      <section className="py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-4" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            מהן שש היוגות של ניגומה?
          </h2>
          <p className="text-lg text-center mb-12" style={{ color: WARM_GRAY }}>
            המיסטיקאית בת המאה ה-10 לימדה את המערכת הטנטרית של שש היוגות - מפת הדרכים של הטכניקות הפנימיות להגעה מהירה להארה. שש היוגות הן:
          </p>

          <div className="max-w-2xl mx-auto mb-12">
            <img
              src={nigumaMural}
              alt="ציור קיר טיבטי: שני יוגים במדיטציה לצד פרח לוטוס"
              className="w-full rounded-lg shadow-md"
            />
          </div>

          <div className="space-y-8 max-w-2xl mx-auto">
            {[
              { title: "יוגת האש הפנימית - טומו", description: "הגעה למצבי תודעה עמוקים ומרפאים דרך שימוש באנרגיית האש של הקונדליני." },
              { title: "יוגת הגוף האשלייתי ויוגת האור הצלול", description: "היכרות עם הטבע העמוק של הגוף והעולם הפיזי, ועם הרמות העמוקות של התודעה." },
              { title: "יוגת החלימה", description: "שימוש בתהליך החלימה המודעת לפיתוח התודעה." },
              { title: "יוגת ההעברה (פוואה) ויוגת מצב הביניים (הבארדו)", description: "היכרות עם תהליך המוות והלידה מחדש כדרך לשחרור ולהארה." },
            ].map((yoga) => (
              <div key={yoga.title} className="flex gap-4">
                <GoldDot />
                <div>
                  <h3 className="text-xl font-bold mb-1" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
                    {yoga.title}
                  </h3>
                  <p className="text-lg leading-[1.8]" style={{ color: WARM_GRAY }}>{yoga.description}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-lg leading-[1.8] max-w-2xl mx-auto mt-12" style={{ color: "#3D3830" }}>
            שש היוגות מאפשרות לנו להתמיר את כל מצבי החיים - ערות ושינה, מדיטציה וחיי היום יום, חיי האהבה ואפילו את תהליך המוות - לתוך הדרך להתעוררות רוחנית.
          </p>
        </div>
      </section>

      {/* ── Vajrayogini empowerment (image right, text left) ── */}
      <section className="py-16 md:py-24" style={{ backgroundColor: "#F5F0EA" }}>
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid md:grid-cols-[auto_1fr] gap-8 md:gap-12 items-center">
            <div className="mx-auto md:mx-0 w-[220px] md:w-[260px] shrink-0">
              <img src={vajrayoginiThangka} alt="ואג׳ראיוגיני - תנקה טיבטית" className="w-full rounded-lg shadow-md" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-2" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
                תרגול והעצמת ואג׳ראיוגיני
              </h2>
              <p className="text-base font-medium mb-6" style={{ color: GOLD }}>הבודהה הנשית של התמרת התשוקה לחוכמה</p>
              <div className="space-y-5 text-lg leading-[1.8]" style={{ color: "#3D3830" }}>
                <p>את שש היוגות של ניגומה נלמד בהקשר של התרגול הטנטרי של ואג׳ראיוגיני - המאפשר לנו להשתמש באש התשוקה וההיקשרות ולהתמיר אותה לחוכמה עילאית. תרגול ואג׳ראיוגיני ידוע כתרגול מהיר ועוצמתי במיוחד, והוא תרגול עיקרי בכל הזרמים של הבודהיזם הטיבטי - כולל בשושלת הדלאי לאמות.</p>
                <p>במהלך הריטריט יעביר לאמה גלן את העצמת ואג׳ראיוגיני למשתתפים, וילמד סדהנה קצרה של אחת-עשרה היוגות של ואג׳ראיוגיני - התרגול היומי שמלווה את המתרגל אחרי הריטריט.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Teachers ── */}
      <section className="py-16 md:py-24" style={{ backgroundColor: "#F5F0EA" }}>
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-16" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            המורים
          </h2>

          {/* Lama Glenn - photo right, text left (RTL: photo on right visually) */}
          <div className="flex flex-col md:flex-row-reverse items-center gap-8 md:gap-12 mb-20">
            <div className="flex-shrink-0">
              <img
                src={lamaGlennPhoto}
                alt="לאמה גלן מולין"
                className="w-64 h-72 md:w-80 md:h-96 rounded-lg object-cover shadow-xl"
              />
            </div>
            <div className="text-center md:text-start flex-1">
              <h3 className="text-2xl md:text-3xl font-bold mb-2" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
                לאמה גלן מולין
              </h3>
              <div className="w-12 h-[2px] mb-5 mx-auto md:mx-0 md:ms-0" style={{ backgroundColor: GOLD }} />
              <p className="text-lg leading-[1.9]" style={{ color: WARM_GRAY }}>
                לאמה גלן מולין הינו מורה וותיק ואהוב של טנטרה בודהיסטית וטומו.
                הוא תלמידם הישיר של הוד קדושתו הדלאי לאמה ה-14, ומורי השורש שלו
                הם לינג רינפוצ׳ה השישי וטריג׳נג רינפוצ׳ה - מורי השורש האישיים של
                הדלאי לאמה ה-14. לאמה גלן מלמד בודהיזם טיבטי מעל שלושים שנה
                לאלפי תלמידים בכל רחבי העולם. הוא חוקר, סופר, ומתרגם ידוע - שכתב
                מעל 30 ספרים בנושאי בודהיזם טיבטי וטנטרה בודהיסטית שפורסמו בכל
                רחבי העולם.
              </p>
            </div>
          </div>

          {/* Drupon - flipped: photo left, text right (RTL: photo on left visually) */}
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            <div className="flex-shrink-0">
              <img
                src={druponPhoto}
                alt="דרופון צ׳ונגוואל-לה"
                className="w-52 h-60 md:w-64 md:h-80 rounded-lg object-cover shadow-xl"
              />
            </div>
            <div className="text-center md:text-start flex-1">
              <h3 className="text-xl md:text-2xl font-bold mb-2" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
                דרופון צ׳ונגוואל-לה
              </h3>
              <div className="w-12 h-[2px] mb-5 mx-auto md:mx-0 md:ms-0" style={{ backgroundColor: GOLD }} />
              <p className="text-lg leading-[1.9]" style={{ color: WARM_GRAY }}>
                דרופון צ׳ונגוואל-לה הוא מדריך הריטריטים של לאמה גלן ומורה מיומן
                לטנטרה בודהיסטית וטומו. הוא נולד בדרום קוריאה וגדל בארה״ב, ושימש
                כנזיר במסורת הזן במשך 16 שנה. מאז 2007 הוא מתרגל טנטרה מהאיאנה
                בהדרכת מורה השורש שלו, לאמה גלן. דרופון צ׳ונגוואל-לה מלמד
                תלמידים ברחבי העולם - בקוריאה, ארה״ב, רוסיה, ישראל, דרום אמריקה
                ועוד.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Schedule (alternating image + text, Esalen-style) ── */}
      <section className="py-16 md:py-24" style={{ backgroundColor: CREAM }}>
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-center mb-16" style={{ color: WARM_GRAY, letterSpacing: "0.2em" }}>
            מבנה הריטריט
          </h2>

          {/* Arrival & logistics */}
          <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center mb-20">
            <div>
              <h3 className="text-sm font-bold tracking-[0.15em] uppercase mb-4" style={{ color: WARM_GRAY, letterSpacing: "0.15em" }}>
                הגעה ולוגיסטיקה
              </h3>
              <div className="space-y-4 text-lg leading-[1.8]" style={{ color: "#3D3830" }}>
                <p>הריטריט מתחיל ביום ראשון, 6 בדצמבר, בשעה 12:00, ומסתיים ביום שבת, 12 בדצמבר 2026, בשעה 15:00.</p>
                <p>הלימוד מתחיל ביום ראשון אחר הצהריים, מיד אחרי ההגעה וההתמקמות.</p>
              </div>
              <h3 className="text-sm font-bold tracking-[0.15em] uppercase mt-8 mb-4" style={{ color: WARM_GRAY, letterSpacing: "0.15em" }}>
                ארוחות
              </h3>
              <div className="text-lg leading-[1.8]" style={{ color: "#3D3830" }}>
                <p>ארוחת בוקר: 8:00-9:15</p>
                <p>ארוחת צהריים: 12:30-13:30</p>
                <p>ארוחת ערב: 18:30-19:30</p>
              </div>
            </div>
            <img
              src={venuePhoto4}
              alt="בית ספר שדה עין גדי"
              className="w-full h-64 md:h-80 object-cover rounded-lg shadow-md"
            />
          </div>

          {/* Workshop hours - alternating direction */}
          <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center mb-20">
            <img
              src={gallery14}
              alt="מתוך ריטריט קודם"
              className="w-full h-64 md:h-80 object-cover rounded-lg shadow-md order-2 md:order-1"
            />
            <div className="order-1 md:order-2">
              <h3 className="text-sm font-bold tracking-[0.15em] uppercase mb-6" style={{ color: WARM_GRAY, letterSpacing: "0.15em" }}>
                שעות התרגול
              </h3>
              <div className="space-y-6">
                {[
                  { days: "יום ראשון, 6 בדצמבר", practice: "הגעה, התמקמות ותחילת לימוד שש היוגות", times: "הגעה: 12:00 | אחה״צ: 14:30-18:15" },
                  { days: "שני עד שישי, 7-11 בדצמבר", practice: "שש היוגות של ניגומה", times: "בוקר: 9:30-12:30 | אחה״צ: 14:30-18:15" },
                  { days: "שבת, 12 בדצמבר", practice: "סיום", times: "בוקר: 9:30-12:30 | סיום: 15:00" },
                ].map((block, i) => (
                  <div key={i} className="border-r-2 pr-4" style={{ borderColor: GOLD }}>
                    <p className="font-bold text-base mb-0.5">{block.days}</p>
                    <p className="font-bold text-lg" style={{ color: GOLD }}>{block.practice}</p>
                    <p className="text-base mt-1" style={{ color: WARM_GRAY }}>{block.times}</p>
                  </div>
                ))}
              </div>
              <p className="text-base mt-6" style={{ color: WARM_GRAY }}>
                כל יום יכלול לימוד, תרגול מודרך, יוגה ומדיטציה. הריטריט כולו בתוך חנוכה - מהנר השלישי ביום ראשון ועד היום השמיני בשבת - והדלקת נרות מדי ערב.
              </p>
              <p className="text-base mt-2" style={{ color: WARM_GRAY }}>
                למעוניינים: מדיטציה בשעות הבוקר המוקדמות ופעילויות ערב.
              </p>
            </div>
          </div>

          <p className="text-center text-base" style={{ color: WARM_GRAY }}>
            הריטריט מתאים למתרגלים מתחילים ומתקדמים וילווה בתרגום לעברית.
          </p>
          <p className="text-center text-sm mt-4" style={{ color: WARM_GRAY }}>
            * לוח הזמנים המוצג הוא משוער. לוח הזמנים הסופי יישלח למשתתפים לפני הריטריט.
          </p>
        </div>
      </section>

      {/* ── What's Included (photo background stripe) ── */}
      <section className="relative py-20 md:py-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${venuePhoto3})` }} />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 max-w-4xl mx-auto px-6">
          <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-center text-white/90 mb-14" style={{ letterSpacing: "0.2em" }}>
            מה כולל הריטריט
          </h2>
          <div className="grid md:grid-cols-2 gap-x-20 gap-y-5 max-w-3xl mx-auto">
            {[
              "השתתפות בכל השיעורים והתרגולים",
              "העצמת ואג׳ראיוגיני",
              "לינה ל-6 לילות (ראשון עד שבת)",
              "ארוחות מלאות (בוקר, צהריים, ערב)",
              "תרגום לעברית לאורך כל הריטריט",
              "שיעורי יוגה ומדיטציה",
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 py-1">
                <span className="text-lg" style={{ color: GOLD }}>&#10047;</span>
                <span className="text-lg text-white/90">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing Cards ── prices for a retreat that has finished are noise
           on the page, so the whole section goes once it is over. ── */}
      {!concluded && (
      <section className="py-16 md:py-24" style={{ backgroundColor: "#F5F0EA" }}>
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-4" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            עלות למשתתף
          </h2>
          <p className="text-center text-base mb-12" style={{ color: WARM_GRAY }}>
            המחיר כולל לינה ל-6 לילות, ארוחות מלאות והשתתפות בכל השיעורים והתרגולים
          </p>

          {/* One card: full lodging. The no-lodging ticket is hidden (7.10, Shahaf). */}
          <div className="max-w-2xl mx-auto bg-white rounded-lg p-8 md:p-10 text-center shadow-lg" style={{ boxShadow: `0 0 0 2px ${GOLD}` }}>
            <span className="inline-block px-3 py-1 text-xs font-bold text-white rounded-full mb-4" style={{ backgroundColor: GOLD }}>
              לינה מלאה
            </span>
            <h3 className="text-2xl font-bold mb-2" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
              לינה בחדר ל-4
            </h3>
            <p className="text-base mb-6" style={{ color: WARM_GRAY }}>חדר משותף לארבעה | שבעת ימי הלימוד, ארוחות מלאות וכל השיעורים והתרגולים</p>
            <p className="text-4xl font-bold mb-1">
              3,950
              <span className="text-lg font-normal mr-1">₪</span>
            </p>
            <p className="text-sm mb-6" style={{ color: WARM_GRAY }}>לאדם | הכל כלול | עד 5 תשלומים</p>
            <CTAButton className="!text-base !px-10 !py-3" onClick={() => openRegistration("EGN_2026_Quad")}>להרשמה לריטריט</CTAButton>
          </div>

          <p className="text-base md:text-lg mt-8 text-center" style={{ color: WARM_GRAY }}>
            מספר המקומות מוגבל מאוד - מומלץ להירשם בהקדם
          </p>
          <p className="text-base mt-3 text-center" style={{ color: WARM_GRAY }}>
            ניתן לשלם בתשלומים
          </p>
        </div>
      </section>
      )}

      {/* ── Want to know more? ── common questions + call-back form for the
           visitor who is not ready to register yet (Shahaf, 19.10). ── */}
      {!concluded && (
        <InquirySection
          inquiry={INQUIRY}
          questions={INQUIRY_QUESTIONS}
          photo={`${import.meta.env.BASE_URL}media/articles/ein-gedi-teaching-class-2026.jpg`}
          photoAlt="לאמה גלן מלמד בריטריט בעין גדי"
        />
      )}

      {/* ── Venue (photo background + text overlay, Esalen "Campus Features" style) ── */}
      <section className="relative py-20 md:py-28">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${venuePhoto2})` }} />
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-white/90 mb-10" style={{ letterSpacing: "0.2em" }}>
            בית ספר שדה עין גדי
          </h2>
          <p className="text-lg md:text-xl text-white/85 leading-[1.8] max-w-2xl mx-auto mb-6">
            מתחם שקט ויפה הפונה לים המלח עם נוף ישיר לים ולהרי מואב.
            חמש דקות נסיעה מקיבוץ עין גדי, קרוב לשמורת הטבע ולמצוקי דרגות.
          </p>
          <p className="text-lg text-white/70 leading-[1.8] max-w-2xl mx-auto">
            החדרים שופצו בשנים האחרונות - פשוטים, יפים ונוחים. כל חדר כולל
            שירותים ומקלחת, מזגן ופינת קפה. המתחם כולל אולמות ממוזגים, חדר
            אוכל עם ארוחות מלאות, ושטחי חוץ ירוקים ונעימים.
          </p>
          <p className="text-lg text-white/70 leading-[1.8] max-w-2xl mx-auto mt-6">
            בדצמבר, ים המלח בשיאו: ימים נעימים, לילות צלולים, והמדבר שקט.
          </p>
        </div>
      </section>

      {/* Venue photo grid */}
      <section className="py-16 md:py-20" style={{ backgroundColor: CREAM }}>
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid grid-cols-2 gap-3 rounded-lg overflow-hidden">
            <img src={venuePhoto1} alt="נוף עין גדי" className="col-span-2 w-full h-48 md:h-72 object-cover rounded-lg" />
            <img src={venuePhoto4} alt="דקלים ומדשאות" className="w-full h-40 md:h-52 object-cover rounded-lg" />
            <img src={venuePhoto3} alt="שטחי החוץ" className="w-full h-40 md:h-52 object-cover rounded-lg" />
          </div>
        </div>
      </section>

      {/* ── Gallery Carousel ── */}
      <section className="py-16 md:py-24" style={{ backgroundColor: "#F5F0EA" }}>
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            מהריטריטים שלנו
          </h2>
          <div
            className="relative"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="overflow-hidden rounded-lg" style={{ margin: isMobile ? "0 -6px" : "0 -10px" }} dir="ltr" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
              <div
                ref={carouselRef}
                className="flex transition-transform duration-500 ease-in-out"
                style={{
                  transform: isMobile
                    ? `translateX(calc(${carouselIndex * -75}% + 12.5%))`
                    : `translateX(${carouselIndex * (-100 / 3)}%)`,
                }}
              >
                {extendedImages.map((src, i) => (
                  <div key={i} className="shrink-0" style={{ width: isMobile ? "75%" : `${100 / 3}%`, padding: isMobile ? "0 6px" : "0 10px" }}>
                    <div
                      onClick={() => setLightboxIndex(i % galleryImages.length)}
                      className="cursor-pointer rounded-lg overflow-hidden"
                      role="button"
                      tabIndex={0}
                    >
                      <img
                        src={src}
                        alt="מריטריטים קודמים של מאיטרייה סנגהה"
                        className="w-full aspect-[3/4] md:aspect-square object-cover transition-all duration-300 hover:scale-105"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={prevSlide}
              className="absolute -right-3 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur shadow-md hover:bg-white rounded-full p-2 transition-colors"
            >
              <ChevronRight className="h-5 w-5" style={{ color: DARK }} />
            </button>
            <button
              onClick={nextSlide}
              className="absolute -left-3 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur shadow-md hover:bg-white rounded-full p-2 transition-colors"
            >
              <ChevronLeft className="h-5 w-5" style={{ color: DARK }} />
            </button>

            <div className="flex justify-center gap-1.5 mt-8">
              {galleryImages.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCarouselIndex(MID_START + i)}
                  className="w-2 h-2 rounded-full transition-colors"
                  style={{ backgroundColor: i === realIndex ? GOLD : "#D4CFC7" }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Video ── */}
      <section className="py-16 md:py-24" style={{ backgroundColor: CREAM }}>
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-3" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            הכירו את לאמה גלן מולין
          </h2>
          <p className="text-lg text-center mb-10" style={{ color: WARM_GRAY }}>
            לאמה גלן מולין על טנטרה בודהיסטית בחיי היומיום
          </p>
          <div className="relative w-full rounded-xl overflow-hidden shadow-lg" style={{ paddingBottom: "56.25%" }}>
            <iframe
              className="absolute inset-0 w-full h-full"
              src="https://www.youtube.com/embed/r6IniYsqRcw?start=1"
              title="לאמה גלן מולין - טנטרה בודהיסטית"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxIndex(null)}
          onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; touchStartY.current = e.touches[0].clientY; }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || touchStartY.current === null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            const dy = e.changedTouches[0].clientY - touchStartY.current;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
              e.stopPropagation();
              if (dx < 0) setLightboxIndex((lightboxIndex + 1) % galleryImages.length);
              else setLightboxIndex((lightboxIndex - 1 + galleryImages.length) % galleryImages.length);
            }
            touchStartX.current = null;
            touchStartY.current = null;
          }}
        >
          <button className="absolute top-4 left-4 text-white/80 hover:text-white p-2" onClick={() => setLightboxIndex(null)}>
            <X className="h-8 w-8" />
          </button>
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2"
            onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + galleryImages.length) % galleryImages.length); }}
          >
            <ChevronRight className="h-10 w-10" />
          </button>
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/80 hover:text-white p-2"
            onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % galleryImages.length); }}
          >
            <ChevronLeft className="h-10 w-10" />
          </button>
          <img
            src={galleryImages[lightboxIndex]}
            alt="מריטריטים קודמים של מאיטרייה סנגהה"
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* ── Final CTA ── */}
      {!concluded && (
      <section className="relative py-20 md:py-28 text-center">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${venuePhoto4})` }} />
        <div className="absolute inset-0 bg-black/70" />
        <div className="relative z-10 max-w-2xl mx-auto px-6">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 drop-shadow-lg" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>
            הצטרפו לריטריט
          </h2>
          <p className="text-xl text-white/70 mb-10 leading-relaxed drop-shadow-md">
            שבעה ימים של שש היוגות של ניגומה, עם העצמת ואג׳ראיוגיני, על שפת ים המלח בחנוכה
          </p>
          <CTAButton className="drop-shadow-lg" onClick={() => openRegistration()}>להרשמה לריטריט</CTAButton>
          <p className="text-sm text-white/40 mt-8 drop-shadow-sm">מספר המקומות מוגבל</p>
        </div>
      </section>
      )}

      {/* ── Info Footer (cancellation, scholarships, contact) ── */}
      <section className="py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-6 space-y-10">
          <div>
            <h3 className="text-lg font-bold mb-3" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>מדיניות ביטול</h3>
            <ul className="space-y-2 text-lg" style={{ color: WARM_GRAY }}>
              <li className="flex items-start gap-3"><GoldDot /><span>ביטול עד 30 יום לפני הריטריט - החזר מלא</span></li>
              <li className="flex items-start gap-3"><GoldDot /><span>ביטול בין 30 יום לשבועיים לפני - החזר של 50%</span></li>
              <li className="flex items-start gap-3"><GoldDot /><span>ביטול פחות משבועיים לפני - ללא החזר</span></li>
            </ul>
          </div>

          <div>
            <h3 className="text-lg font-bold mb-3" style={{ fontFamily: "'Playfair Display', 'Frank Ruhl Libre', serif" }}>צרו קשר</h3>
            <p className="text-lg" style={{ color: WARM_GRAY }}>
              לשאלות, בירורים והרשמה:{" "}
              <a href="mailto:maitreyasanghaisrael@gmail.com" className="underline decoration-1 underline-offset-4 transition-colors hover:text-[#C9A961]">
                maitreyasanghaisrael@gmail.com
              </a>
            </p>
            <p className="text-lg mt-2" style={{ color: WARM_GRAY }}>
              טלפון:{" "}
              <a href="tel:054-4905031" className="underline decoration-1 underline-offset-4 transition-colors hover:text-[#C9A961]">
                054-4905031
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── Other Events ── on a finished page the same cards already sit
           under the hero, where a reader actually meets them. ── */}
      {!concluded && <UpcomingEvents lang="he" currentUrl="/events/six-yogas-niguma-retreat" />}

      {/* ── Mailing List Signup ── */}
      <MailingListSignup />

      {/* ── Footer ── */}
      <footer className="py-8 text-center text-sm border-t border-stone-200" style={{ color: WARM_GRAY }}>
        <p>© {new Date().getFullYear()} מאיטרייה סנגהה ישראל. כל הזכויות שמורות.</p>
      </footer>

      {/* ── Registration Modal ── not rendered at all once the retreat is over,
           so no ?ticket= or stale payment return can open the form. ── */}
      {!concluded && (
        <RegistrationModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          preselectedTierId={preselectedRoom || undefined}
          config={registrationConfig}
          copy={registrationCopy}
          inquiry={INQUIRY}
          initialView={modalView}
          // Private links (test / team / split) are for people already decided.
          onClosedEarly={() => { if (!linkTier && !nudgeAlreadySeen()) setNudge(true); }}
        />
      )}

      {/* ── Corner card ── a question before you go, after the form was closed with nothing sent. ── */}
      {!concluded && (
        <InquiryNudge
          show={nudge}
          config={INQUIRY}
          onClose={() => setNudge(false)}
          onAsk={() => { setNudge(false); setModalView("inquiry"); setModalOpen(true); }}
        />
      )}

      {/* ── Payment Status Modal ── */}
      {!concluded && paymentStatus && <PaymentStatusModal status={paymentStatus} onClose={closePaymentStatus} />}
    </div>
  );
};

export default SixYogasNigumaRetreat;
