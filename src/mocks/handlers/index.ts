import { authHandlers } from "./auth";
import { dataHandlers } from "./dataHandlers";
import { onboardingHandlers } from "./onboarding";

export { dataHandlers };

export const handlers = [...onboardingHandlers, ...authHandlers, ...dataHandlers];
