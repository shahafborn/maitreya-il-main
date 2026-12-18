import { lazy, Suspense, useEffect, useRef } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import AuthCallback from "./pages/AuthCallback";
import CourseEnrollmentGate from "./components/CourseEnrollmentGate";
import { takePrerendered, releasePrerendered } from "./prerendered";
import { ScrollToTop } from "./site/ScrollToTop";

// Lazy-load course registration + admin + public event pages (code-split)
const CourseRegister = lazy(() => import("./pages/CourseRegister"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const EinGediRetreatV2 = lazy(() => import("./pages/EinGediRetreatV2"));
const HeartOfWisdomRetreat = lazy(() => import("./pages/HeartOfWisdomRetreat"));
const HeartOfWisdomRetreatEN = lazy(() => import("./pages/HeartOfWisdomRetreatEN"));
const HealingKundaliniRetreat = lazy(() => import("./pages/HealingKundaliniRetreat"));
const SixYogasNigumaRetreat = lazy(() => import("./pages/SixYogasNigumaRetreat"));
const EinGediHealingRetreatEN = lazy(() => import("./pages/EinGediHealingRetreatEN"));
const HealingKundaliniRetreatEN = lazy(() => import("./pages/HealingKundaliniRetreatEN"));
const SixYogasNigumaRetreatEN = lazy(() => import("./pages/SixYogasNigumaRetreatEN"));
const UmaZubTri = lazy(() => import("./pages/UmaZubTri"));
const YamantakaOnlineRetreat = lazy(() => import("./pages/YamantakaOnlineRetreat"));
const DeathDyingEnlightenment = lazy(() => import("./pages/DeathDyingEnlightenment"));
const LgInitiations2026 = lazy(() => import("./pages/LgInitiations2026"));
const WhiteDakiniChulen2026 = lazy(() => import("./pages/WhiteDakiniChulen2026"));
const HeartSutra2026 = lazy(() => import("./pages/HeartSutra2026"));
const WeeklyPractices = lazy(() => import("./pages/WeeklyPractices"));
const SupportVisitDec2026 = lazy(() => import("./pages/SupportVisitDec2026"));
const SupportVisitDec2026EN = lazy(() => import("./pages/SupportVisitDec2026EN"));
const RideOfferTelAviv = lazy(() => import("./pages/RideOfferTelAviv"));
const RideOfferEinGedi = lazy(() => import("./pages/RideOfferEinGedi"));
const FeedbackDec2026 = lazy(() => import("./pages/FeedbackDec2026"));
const TablePay = lazy(() => import("./pages/TablePay"));
const PersonalPay = lazy(() => import("./pages/PersonalPay"));
const QrCheckin = lazy(() => import("./pages/QrCheckin"));
const QrForward = lazy(() => import("./pages/QrForward"));
const PracticeJoinTelAviv = lazy(() => import("./pages/PracticeJoinTelAviv"));

// Site pages (WordPress-replacement, /he + /en trees) - see content/README.md
const SiteHome = lazy(() => import("./site/pages/SiteHome"));
const SiteAbout = lazy(() => import("./site/pages/SiteAbout"));
const SiteArticlesIndex = lazy(() => import("./site/pages/SiteArticlesIndex"));
const SiteArticle = lazy(() => import("./site/pages/SiteArticle"));
const SiteEventsIndex = lazy(() => import("./site/pages/SiteEventsIndex"));
const SiteContact = lazy(() => import("./site/pages/SiteContact"));
const SiteGallery = lazy(() => import("./site/pages/SiteGallery"));
const SiteDana = lazy(() => import("./site/pages/SiteDana"));
const SiteDocPage = lazy(() => import("./site/pages/SiteDocPage"));

// No refetch when the tab regains focus: on a phone that fires every time
// someone switches back to the browser, re-rendering the course page under a
// playing video for no new data. Five minutes of staleness is fine for pages
// whose content changes a few times a week; admin edits invalidate their own
// queries explicitly.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 },
  },
});

/**
 * Suspense fallback. On a pre-rendered page the first fallback shows the
 * server HTML verbatim (src/prerendered.ts) so a lazy route chunk loading
 * never blanks the screen; everywhere else it is the usual pulse.
 */
const Loading = () => {
  const prerendered = useRef<string | null | undefined>(undefined);
  if (prerendered.current === undefined) prerendered.current = takePrerendered();
  // The fallback unmounts exactly when the real page component mounts
  useEffect(() => () => releasePrerendered(), []);
  if (prerendered.current) return <div dangerouslySetInnerHTML={{ __html: prerendered.current }} />;
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse text-muted-foreground font-body">Loading...</div>
    </div>
  );
};

const AuthGate = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground font-body">טוען...</div>
      </div>
    );
  }

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {/* Healing Retreat — canonical path */}
        <Route
          path="/discover/healing-retreat"
          element={user ? <Index /> : <Register />}
        />
        {/* Legacy URL → redirect */}
        <Route path="/heb/healing-online-course" element={<Navigate to="/discover/healing-retreat" replace />} />

        {/* OAuth callback */}
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* Password reset */}
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Course resource pages (template-driven by :slug) */}
        <Route path="/courses/:slug/register" element={<CourseRegister />} />
        <Route path="/courses/:slug" element={<CourseEnrollmentGate />} />

        {/* Admin CMS */}
        <Route path="/admin/*" element={<AdminDashboard />} />

        {/* Unknown URL: a real 404 page (the server also serves 404.html with a 404 status) */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const AppRoutes = () => (
  <Suspense fallback={<Loading />}>
    <Routes>
      {/* Public event pages — no auth required */}
      <Route path="/events/ein-gedi-healing-retreat" element={<EinGediRetreatV2 />} />
      {/* An older draft of the Ein Gedi page, still on a live route. It has its
          own register button and none of the closing logic, so it points at the
          real page rather than being kept in step with it. */}
      <Route
        path="/events/ein-gedi-v1"
        element={<Navigate to="/events/ein-gedi-healing-retreat" replace />}
      />
      <Route path="/events/ein-gedi-v2" element={<EinGediRetreatV2 />} />
      <Route path="/events/healing-kundalini-retreat" element={<HealingKundaliniRetreat />} />
      <Route path="/events/six-yogas-niguma-retreat" element={<SixYogasNigumaRetreat />} />
      <Route path="/events/heart-of-wisdom-retreat" element={<HeartOfWisdomRetreat />} />
      <Route path="/events/en/heart-of-wisdom-retreat" element={<HeartOfWisdomRetreatEN />} />
      <Route path="/events/en/ein-gedi-healing-retreat" element={<EinGediHealingRetreatEN />} />
      <Route path="/events/en/healing-kundalini-retreat" element={<HealingKundaliniRetreatEN />} />
      <Route path="/events/en/six-yogas-niguma-retreat" element={<SixYogasNigumaRetreatEN />} />

      {/* Uma Zub Tri online course (Hebrew, public) */}
      <Route path="/events/uma-zub-tri" element={<UmaZubTri />} />

      {/* Yamantaka three-month online retreat (Hebrew, public) */}
      <Route path="/events/yamantaka-online-2026" element={<YamantakaOnlineRetreat />} />

      {/* Death, Dying and Enlightenment - six-week online course (Hebrew, public) */}
      <Route path="/events/death-dying-enlightenment" element={<DeathDyingEnlightenment />} />
      {/* Online initiations with Lama Glenn, White Dakini + Yamantaka, 2-4 Oct 2026 (Hebrew, public) */}
      <Route path="/events/white-dakini-yamantaka-initiations" element={<LgInitiations2026 />} />
      <Route path="/events/white-dakini-chulen-practice" element={<WhiteDakiniChulen2026 />} />
      {/* The Heart Sutra with Lama Glenn - five-week online course, 4 Oct - 1 Nov 2026 (Hebrew, public) */}
      <Route path="/events/heart-sutra" element={<HeartSutra2026 />} />

      {/* Weekly practices: /practices = the members' page with Zoom links (unlisted);
          /weekly-practice = the open website's page, no links, with the join form */}
      <Route path="/practices" element={<WeeklyPractices variant="sangha" />} />
      <Route path="/weekly-practice" element={<WeeklyPractices variant="public" />} />
      <Route path="/en/practices" element={<WeeklyPractices variant="sangha" lang="en" />} />
      <Route path="/en/weekly-practice" element={<WeeklyPractices variant="public" lang="en" />} />

      {/* Support the December 2026 visit: volunteering + dana for the visit itself. */}
      <Route path="/support-visit-dec-2026" element={<SupportVisitDec2026 />} />
      <Route path="/en/support-visit-dec-2026" element={<SupportVisitDec2026EN />} />
      {/* Hidden ride-offer form for the Tel Aviv retreat (2-4.12.2026) - link shared only in the participants' WhatsApp group */}
      <Route path="/tremp-tlv-k7q3" element={<RideOfferTelAviv />} />
      {/* Hidden feedback form for the December 2026 retreats (?r=tlv|egn&m=hall|zoom) - link sent only to participants */}
      <Route path="/feedback-dec26-m4t7" element={<FeedbackDec2026 lang="he" />} />
      <Route path="/en/feedback-dec26-m4t7" element={<FeedbackDec2026 lang="en" />} />
      {/* Hidden ride-offer form for the Ein Gedi retreat (6-12.12.2026) - link shared only with the participants */}
      <Route path="/tremp-egn-w6r9" element={<RideOfferEinGedi />} />
      {/* QR signs at the December retreats: donation per retreat + book table (hidden, noindex). Retire after 12.12. */}
      <Route path="/qr/dana-antakarana" element={<TablePay slug="dana-antakarana" lang="he" />} />
      <Route path="/en/qr/dana-antakarana" element={<TablePay slug="dana-antakarana" lang="en" />} />
      <Route path="/qr/dana-ein-gedi" element={<TablePay slug="dana-ein-gedi" lang="he" />} />
      <Route path="/en/qr/dana-ein-gedi" element={<TablePay slug="dana-ein-gedi" lang="en" />} />
      <Route path="/qr/dana-teachers" element={<TablePay slug="dana-teachers" lang="he" />} />
      <Route path="/en/qr/dana-teachers" element={<TablePay slug="dana-teachers" lang="en" />} />
      {/* Hidden personal payment pages in USD (18.12.2026) - see PersonalPay.tsx */}
      <Route path="/en/pay/andrea-ein-gedi-x4p9" element={<PersonalPay slug="andrea-ein-gedi-x4p9" />} />
      <Route path="/qr/mala" element={<TablePay slug="mala" lang="he" />} />
      <Route path="/en/qr/mala" element={<TablePay slug="mala" lang="en" />} />
      <Route path="/qr/book-buddhism" element={<TablePay slug="book-buddhism" lang="he" />} />
      <Route path="/en/qr/book-buddhism" element={<TablePay slug="book-buddhism" lang="en" />} />
      <Route path="/qr/book-tantra-he" element={<TablePay slug="book-tantra-he" lang="he" />} />
      <Route path="/en/qr/book-tantra-he" element={<TablePay slug="book-tantra-he" lang="en" />} />
      <Route path="/qr/book-tantra-en" element={<TablePay slug="book-tantra-en" lang="he" />} />
      <Route path="/en/qr/book-tantra-en" element={<TablePay slug="book-tantra-en" lang="en" />} />
      {/* QR check-in + forward links at the December retreats (27.11.2026). Retire after 12.12. */}
      <Route path="/qr/checkin-antakarana" element={<QrCheckin slug="checkin-antakarana" />} />
      <Route path="/qr/checkin-ein-gedi" element={<QrCheckin slug="checkin-ein-gedi" />} />
      <Route path="/qr/register-ein-gedi" element={<QrForward slug="register-ein-gedi" />} />
      <Route path="/qr/whatsapp-antakarana" element={<QrForward slug="whatsapp-antakarana" />} />
      {/* Hidden "join the ongoing practice group" form for the Tel Aviv retreat participants (4.12.2026) - link shared only with them */}
      <Route path="/join-practice-tlv-m4w8" element={<PracticeJoinTelAviv lang="he" />} />
      <Route path="/en/join-practice-tlv-m4w8" element={<PracticeJoinTelAviv lang="en" />} />
      <Route path="/join-practice-egn-r6k2" element={<PracticeJoinTelAviv lang="he" retreat="egn" />} />
      <Route path="/en/join-practice-egn-r6k2" element={<PracticeJoinTelAviv lang="en" retreat="egn" />} />

      {/* Terms pages (migrated from WordPress): linked from the registration forms.
          All of them are noindex - they are legal small print reached from a form,
          not pages anyone should land on from Google. Also kept out of the sitemap. */}
      <Route
        path="/events/ein-gedi-healing-retreat/terms"
        element={<SiteDocPage lang="he" name="ein-gedi-terms" path="/events/ein-gedi-healing-retreat/terms" noindex />}
      />
      <Route
        path="/events/six-yogas-niguma-retreat/terms"
        element={<SiteDocPage lang="he" name="six-yogas-niguma-terms" path="/events/six-yogas-niguma-retreat/terms" noindex />}
      />
      <Route path="/events/online-terms" element={<SiteDocPage lang="he" name="online-terms" path="/events/online-terms" noindex />} />

      {/*
        Site pages (the WordPress replacement) - public, bilingual.
        Hebrew is the primary language and lives unprefixed at the root;
        English lives under /en. The scheme is defined once in src/site/content.ts
        (sitePath) - keep these routes in sync with it. The old /he/... WordPress
        URLs are redirected server-side (scripts/redirects.mjs).
      */}
      <Route path="/" element={<SiteHome lang="he" />} />
      <Route path="/about" element={<SiteAbout lang="he" />} />
      <Route path="/events" element={<SiteEventsIndex lang="he" />} />
      <Route path="/articles" element={<SiteArticlesIndex lang="he" />} />
      <Route path="/articles/:slug" element={<SiteArticle lang="he" />} />
      <Route path="/gallery" element={<SiteGallery lang="he" />} />
      <Route path="/dana" element={<SiteDana lang="he" />} />
      <Route path="/contact" element={<SiteContact lang="he" />} />
      <Route path="/en" element={<SiteHome lang="en" />} />
      <Route path="/en/about" element={<SiteAbout lang="en" />} />
      <Route path="/en/events" element={<SiteEventsIndex lang="en" />} />
      <Route path="/en/articles" element={<SiteArticlesIndex lang="en" />} />
      <Route path="/en/articles/:slug" element={<SiteArticle lang="en" />} />
      <Route path="/en/dana" element={<SiteDana lang="en" />} />
      <Route path="/en/contact" element={<SiteContact lang="en" />} />

      {/* Everything else goes through AuthGate */}
      <Route path="/*" element={<AuthGate />} />
    </Routes>
  </Suspense>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <ScrollToTop />
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
