import { communityHandlers } from "./community";
import { bannerHandlers } from "./banners";
import { churchHandlers } from "./churches";
import { eventHandlers } from "./events";
import { liturgyHandlers } from "./liturgy";
import { linkHandlers } from "./links";
import { tenantHandlers } from "./tenants";

export const dataHandlers = [...communityHandlers, ...tenantHandlers, ...bannerHandlers, ...eventHandlers, ...liturgyHandlers, ...churchHandlers, ...linkHandlers];
