import { resolveLinkColor, resolveLinkIcon } from "../links/linkPresentation";
import type { PublicLink } from "../../shared/api/links";

import { channelTypes, type ChannelType } from "./channelTypes";

export function ChannelTypeSelector({ onSelect }: { onSelect: (type: ChannelType) => void }) {
  return <div className="grid grid-cols-3 gap-2" aria-label="Tipo de canal">
    {(Object.keys(channelTypes) as ChannelType[]).map(type => {
      const config = channelTypes[type];
      const sample = { iconKey: config.icon, colorKey: config.color, url: "" } as PublicLink;
      const Icon = resolveLinkIcon(sample);
      return <button key={type} type="button" onClick={() => onSelect(type)} className="grid min-h-20 min-w-0 place-items-center gap-1 rounded-xl bg-canvas p-2 text-center text-xs font-semibold hover:bg-selection focus-visible:outline-2 focus-visible:outline-focus">
        <Icon size={21} style={{ color: resolveLinkColor(sample) }} aria-hidden="true" />{config.label}
      </button>;
    })}
  </div>;
}
