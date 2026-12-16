import { installChunkRecovery } from "./shared/lib/chunkRecovery";
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "./app/providers";
import { queryClient } from "./app/queryClient";
import { parishThemeOptions } from "./shared/theme/parishTheme";
import { initialPublicPage, preloadPublicPage, router } from "./app/router";
import { prepareLaunchData, startDemoData } from "./app/launchData";
import { publicTenantOptions } from "./shared/hooks/usePublicTenant";
import { publicLinksOptions } from "./shared/hooks/publicLinksOptions";
import "./shared/styles/index.css";
import { launchMode } from "./shared/launchMode";

installChunkRecovery();

const { tenant: publicTenant, page: publicPage } = initialPublicPage(router.state.matches, router.state.location.pathname);
const tenant = publicTenant ?? router.state.matches.find(match => match.route.id === "admin-parish")?.params.tenantSlug;
const launchData = tenant ? prepareLaunchData(tenant) : undefined;
if (publicPage) preloadPublicPage(publicPage);
if (publicTenant) {
  if (launchMode) void queryClient.prefetchQuery(parishThemeOptions(publicTenant));
  if (publicPage === "links" || (launchMode && publicPage === "home")) {
    const prefetchContent = () => {
      void queryClient.prefetchQuery(publicTenantOptions(publicTenant));
      if (publicPage === "links") void queryClient.prefetchQuery(publicLinksOptions(publicTenant));
    };
    const mockData = launchData ?? startDemoData();
    if (mockData) void mockData.then(prefetchContent);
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
