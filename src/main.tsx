import { installChunkRecovery } from "./shared/lib/chunkRecovery";
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "./app/providers";
import { queryClient } from "./app/queryClient";
import { parishThemeOptions } from "./shared/theme/parishTheme";
import { preloadPublicPage, router } from "./app/router";
import { prepareLaunchData, startDemoData } from "./app/launchData";
import { matchPublicParishPage } from "./shared/lib/publicParishRoutes";
import { publicTenantOptions } from "./shared/hooks/usePublicTenant";
import { publicLinksOptions } from "./shared/hooks/publicLinksOptions";
import "./shared/styles/index.css";
import { launchMode } from "./shared/launchMode";

installChunkRecovery();

const publicMatch = router.state.matches.find(match => match.route.id === "public-parish");
const publicTenant = publicMatch?.params.tenantSlug;
const parishMatch = publicMatch ?? router.state.matches.find(match => match.route.id === "admin-parish");
const launchData = parishMatch?.params.tenantSlug ? prepareLaunchData(parishMatch.params.tenantSlug) : undefined;
const publicPage = publicTenant && matchPublicParishPage(router.state.location.pathname);
if (publicPage) preloadPublicPage(publicPage);
if (launchMode && publicTenant) {
  void queryClient.prefetchQuery(parishThemeOptions(publicTenant));
  if (publicPage === "links" || publicPage === "home") {
    const prefetchContent = () => {
      void queryClient.prefetchQuery(publicTenantOptions(publicTenant));
      if (publicPage === "links") void queryClient.prefetchQuery(publicLinksOptions(publicTenant));
    };
    if (launchData) void launchData.then(prefetchContent);
    else prefetchContent();
  }
}

function render() {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </React.StrictMode>,
  );
}

const demoData = startDemoData();
if (demoData) void demoData.then(render);
else render();
