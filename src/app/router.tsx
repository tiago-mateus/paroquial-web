import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { RouteErrorPage } from "./RouteErrorPage";
import { RouteLoading } from "./RouteLoading";
import { LegacyPublicFormRedirect, LegacyPublicParishRedirect, PublicLayout } from "./routes";
import { AdminSitePage, AdminParishHubPage, AdminLegacyRedirect } from "../features/admin/AdminTaskHubs";
import { legacyParishPatterns, legacyPublicFormPattern, matchPublicParishPage, publicFormPattern, publicParishPages, publicParishPattern, type PublicParishPage } from "../shared/lib/publicParishRoutes";
import { demoMode, freemiumEnabled, launchMode } from "../shared/launchMode";

const LandingPage = lazy(() => import("../features/marketing/LandingPage").then(m => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import("../features/auth/LoginPage").then(m => ({ default: m.LoginPage })));
const SignupPage = lazy(() => import("../features/subscription/SignupPage").then(m => ({ default: m.SignupPage })));
const FreeSignupPage = lazy(() => import("../features/subscription/FreeSignupPage").then(m => ({ default: m.FreeSignupPage })));
const LaunchSignupPage = lazy(() => import("../features/subscription/LaunchSignupPage").then(m => ({ default: m.LaunchSignupPage })));
const PaymentStatusPage = lazy(() => import("../features/subscription/PaymentStatusPage").then(m => ({ default: m.PaymentStatusPage })));
const SubscriptionPage = lazy(() => import("../features/subscription/SubscriptionPage").then(m => ({ default: m.SubscriptionPage })));
const WelcomePage = lazy(() => import("../features/subscription/WelcomePage").then(m => ({ default: m.WelcomePage })));
const LegalPage = lazy(() => import("../features/subscription/LegalPage").then(m => ({ default: m.LegalPage })));
const RegistrationLegalPage = lazy(() => import("../features/subscription/LegalPage").then(m => ({ default: m.RegistrationLegalPage })));
const PasswordRecoveryPage = lazy(() => import("../features/auth/PasswordRecoveryPage").then(m => ({ default: m.PasswordRecoveryPage })));
const DemoCheckoutPage = lazy(() => import("../features/subscription/DemoCheckoutPage"));
const AdminRoute = lazy(() => import("../features/admin/AdminLayout").then(m => ({ default: m.AdminRoute })));
const PlatformParishesPage = lazy(() => import("../features/platform/PlatformParishesPage").then(m => ({ default: m.PlatformParishesPage })));
const AdminDashboardPage = lazy(() => import("../features/admin/AdminDashboardPage").then(m => ({ default: m.AdminDashboardPage })));
const AdminCalendarPage = lazy(() => import("../features/calendar/AdminCalendarPage").then(m => ({ default: m.AdminCalendarPage })));
const AdminChurchesPage = lazy(() => import("../features/admin/AdminChurchesPage").then(m => ({ default: m.AdminChurchesPage })));
const AdminHomePage = lazy(() => import("../features/admin/AdminContentPage").then(m => ({ default: m.AdminHomePage })));
const AdminHighlightsPage = lazy(() => import("../features/admin/AdminContentPage").then(m => ({ default: m.AdminHighlightsPage })));
const AdminChannelsPage = lazy(() => import("../features/admin/AdminContentPage").then(m => ({ default: m.AdminChannelsPage })));
const AdminParishPage = lazy(() => import("../features/admin/AdminParishPage").then(m => ({ default: m.AdminParishPage })));
const AdminSchedulesPage = lazy(() => import("../features/admin/AdminSchedulesPage").then(m => ({ default: m.AdminSchedulesPage })));
const AdminSettingsPage = lazy(() => import("../features/admin/AdminSettingsPage").then(m => ({ default: m.AdminSettingsPage })));

const AdminCommunity = lazy(() => import("../features/community/AdminCommunity"));
const AdminFormsPage = lazy(() => import("../features/forms/AdminFormsPage"));
const PublicFormPage = lazy(() => import("../features/forms/PublicFormPage"));
const publicPageLoaders = {
  community: () => import("../features/community/CommunityPage"),
  home: () => import("../features/home/PublicHomePage").then(m => ({ default: m.PublicHomePage })),
  calendar: () => import("../features/calendar/PublicCalendarPage").then(m => ({ default: m.PublicCalendarPage })),
  churches: () => import("../features/churches/PublicChurchesPage").then(m => ({ default: m.PublicChurchesPage })),
  links: () => import("../features/links/PublicLinksPage").then(m => ({ default: m.PublicLinksPage })),
};
const publicPages = {
  community: lazy(publicPageLoaders.community),
  home: lazy(publicPageLoaders.home), calendar: lazy(publicPageLoaders.calendar),
  churches: lazy(publicPageLoaders.churches), links: lazy(publicPageLoaders.links),
};

const routes = [
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/gestao", element: <PlatformParishesPage /> },
  ...(freemiumEnabled ? [{ path: "/assinar/gratuito", element: <FreeSignupPage /> }] : []),
  { path: "/assinar/interesse", element: <LaunchSignupPage commercial /> },
  { path: "/assinar", element: launchMode ? <LaunchSignupPage /> : <SignupPage /> },
  { path: "/assinatura/confirmacao", element: launchMode ? <Navigate to="/assinar" replace /> : <PaymentStatusPage /> },
  { path: "/termos", element: <LegalPage kind="terms" /> },
  { path: "/privacidade", element: <LegalPage kind="privacy" /> },
  { path: "/cadastro/termos", element: <RegistrationLegalPage kind="terms" /> },
  { path: "/cadastro/privacidade", element: <RegistrationLegalPage kind="privacy" /> },
  { path: publicFormPattern, element: <PublicFormPage /> },
  { path: legacyPublicFormPattern, element: <LegacyPublicFormRedirect /> },
  { path: "/recuperar-senha", element: launchMode && !freemiumEnabled ? <Navigate to="/login" replace /> : <PasswordRecoveryPage /> },
  { path: "/redefinir-senha", element: launchMode && !freemiumEnabled ? <Navigate to="/login" replace /> : <PasswordRecoveryPage reset /> },
  ...(launchMode ? [{ path: "/__demo/pagamento", element: <Navigate to="/assinar" replace /> }] : []),
  ...(demoMode ? [{ path: "/__demo/pagamento", element: <DemoCheckoutPage /> }] : []),
  {
    id: "admin-parish",
    path: "/:tenantSlug/admin",
    element: <AdminRoute />,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: "boas-vindas", element: launchMode ? <Navigate to=".." replace /> : <WelcomePage /> },
      { path: "assinatura", element: launchMode && !freemiumEnabled ? <Navigate to=".." replace /> : <SubscriptionPage /> },
      { path: "calendario", element: <AdminCalendarPage /> },
      { path: "igrejas", element: <AdminLegacyRedirect path="paroquia/igrejas" /> },
      { path: "paroquia/igrejas", element: <AdminChurchesPage /> },
      { path: "conteudo", element: <AdminLegacyRedirect path="site/destaques" /> },
      { path: "site", element: <AdminSitePage /> },
      { path: "site/pagina-inicial", element: <AdminHomePage /> },
      { path: "site/comunidade", element: <AdminCommunity /> },
      { path: "site/formularios", element: <AdminFormsPage /> },
      { path: "formularios", element: <AdminLegacyRedirect path="site/formularios" /> },
      { path: "comunidade", element: <AdminLegacyRedirect path="site/comunidade" /> },
      { path: "site/destaques", element: <AdminHighlightsPage /> },
      { path: "site/canais", element: <AdminChannelsPage /> },
      { path: "site/tema", element: <AdminLegacyRedirect path="site/pagina-inicial" /> },
      { path: "mais", element: <AdminLegacyRedirect path="paroquia" /> },
      { path: "paroquia", element: <AdminParishHubPage /> },
      { path: "paroquia/dados", element: <AdminParishPage /> },
      { path: "paroquia/publicacao", element: <AdminSettingsPage /> },
      { path: "horarios", element: <AdminLegacyRedirect path="calendario/confissoes" /> },
      { path: "calendario/confissoes", element: <AdminSchedulesPage /> },
      { path: "configuracoes", element: <AdminLegacyRedirect path="paroquia/publicacao" /> },
      { path: "site/status", element: <AdminLegacyRedirect path="paroquia/publicacao" /> },
    ],
  },
  {
    id: "public-parish",
    element: <PublicLayout />,
    children: publicParishPages.map(page => {
      const Page = publicPages[page];
      return { path: publicParishPattern(page), element: <Page /> };
    }),
  },
  ...publicParishPages.flatMap(page => legacyParishPatterns(page).map(path => ({
    id: `legacy:${page}:${path}`,
    path,
    element: <LegacyPublicParishRedirect page={page} />,
  }))),
];

export const router = createBrowserRouter(routes.map(route => ({
  ...route,
  element: <Suspense fallback={<RouteLoading standalone />}>{route.element}</Suspense>,
  errorElement: <RouteErrorPage />,
})));

export function preloadPublicPage(page: keyof typeof publicPageLoaders) {
  void publicPageLoaders[page]().catch(() => undefined);
}

export function initialPublicPage(matches: typeof router.state.matches, pathname: string) {
  const legacy = matches.find(match => match.route.id.startsWith("legacy:"));
  if (legacy) {
    const page = legacy.route.id.split(":")[1] as PublicParishPage;
    return { tenant: legacy.params.tenantSlug, page };
  }

  const publicMatch = matches.find(match => match.route.id === "public-parish");
  return { tenant: publicMatch?.params.tenantSlug, page: publicMatch && matchPublicParishPage(pathname) };
}
