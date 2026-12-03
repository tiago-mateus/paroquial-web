import type { ReactNode } from "react";

/** Miniaturas esquemáticas dos modelos, desenhadas com blocos para não depender de imagens. */
function Frame({ children }: { children: ReactNode }) {
  return <span aria-hidden="true" className="block aspect-[3/4] w-full overflow-hidden rounded-lg border border-line bg-canvas p-2">{children}</span>;
}

const bar = "block rounded-full bg-ink/25";
const link = "block h-3 rounded-[3px] border border-line bg-white";

export function ClassicThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col items-center gap-1.5">
      <span className="mt-1 block size-6 rounded-full bg-primary/70" />
      <span className={`${bar} h-1.5 w-12`} />
      {[0, 1, 2, 3].map((i) => <span key={i} className="block h-3.5 w-full rounded-full border border-line bg-white" />)}
      <span className="flex gap-1"><span className="block h-2 w-5 rounded-full border border-primary/50" /><span className="block h-2 w-5 rounded-full border border-primary/50" /><span className="block h-2 w-5 rounded-full border border-primary/50" /></span>
    </span>
  </Frame>;
}

export function InstitutionalThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col gap-1.5">
      <span className="flex h-9 overflow-hidden rounded-md bg-ink"><span className="flex min-w-0 flex-[2] flex-col justify-center gap-1 px-1"><span className="block h-1 w-3/4 rounded-full bg-white/80" /><span className="block h-1 w-1/2 rounded-full bg-white/60" /></span><span className="flex-1 bg-primary" /></span>
      {[0, 1, 2].map((i) => <span key={i} className="flex items-center gap-1 rounded-[3px] border border-line bg-white p-1"><span className="block size-2.5 rounded-[2px] bg-primary/30" /><span className={`${bar} h-1 w-9`} /></span>)}
      <span className="grid grid-cols-3 divide-x divide-line rounded-[3px] border border-line bg-white"><span className="h-2.5" /><span /><span /></span>
    </span>
  </Frame>;
}

export function MinimalThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col gap-1.5 px-0.5 pt-2">
      <span className={`${bar} h-1 w-6 bg-ink/15`} />
      <span className="block h-2.5 w-16 rounded-full bg-ink/70" />
      <span className="block h-1 w-14 rounded-full bg-ink/15" />
      <span className="mt-1 grid border-t border-line">
        {[0, 1, 2, 3].map((i) => <span key={i} className="flex items-center justify-between border-b border-line py-1.5"><span className="block h-1.5 w-10 rounded-full bg-ink/60" /><span className="block size-1.5 rounded-full bg-ink/20" /></span>)}
      </span>
      <span className="mt-1 block h-1.5 w-12 rounded-full bg-primary/40" />
    </span>
  </Frame>;
}

export function CompactThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col gap-1">
      <span className="flex items-center gap-1"><span className="block size-4 rounded-full bg-primary/70" /><span className={`${bar} h-1.5 w-10`} /></span>
      {[0, 1, 2, 3].map((i) => <span key={i} className="flex items-center gap-1 rounded-[3px] border border-line bg-white px-1 py-[3px]"><span className="block size-2 rounded-[2px] bg-primary/30" /><span className={`${bar} h-1 w-8`} /></span>)}
      <span className="grid grid-cols-3 gap-0.5"><span className="block h-2.5 rounded-[3px] bg-selection" /><span className="block h-2.5 rounded-[3px] bg-selection" /><span className="block h-2.5 rounded-[3px] bg-selection" /></span>
    </span>
  </Frame>;
}

export function FeaturedThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col gap-1.5">
      <span className="flex items-center gap-1"><span className="block size-5 rounded-full bg-primary/70" /><span className={`${bar} h-1.5 w-10`} /></span>
      <span className="block overflow-hidden rounded-md border border-line bg-white"><span className="block h-6 bg-accent/70" /><span className="flex flex-col gap-0.5 p-1"><span className="block h-1.5 w-12 rounded-full bg-ink/60" /><span className="block h-1 w-8 rounded-full bg-ink/20" /></span></span>
      {[0, 1].map((i) => <span key={i} className={link} />)}
      <span className="flex gap-1"><span className="block h-2 w-5 rounded-full border border-primary/50" /><span className="block h-2 w-5 rounded-full border border-primary/50" /></span>
    </span>
  </Frame>;
}

export function MosaicThumbnail() {
  return <Frame>
    <span className="flex h-full flex-col items-center gap-1.5">
      <span className="flex w-full items-center justify-between border-b border-line pb-1"><span className={`${bar} h-1.5 w-10`} /><span className="block size-5 rounded-[4px] bg-primary/70" /></span>
      <span className="grid w-full grid-cols-2 gap-1">
        <span className="block h-7 rounded-md border border-line bg-white p-1"><span className="block size-2.5 rounded-[3px] bg-primary/40" /></span>
        <span className="block h-7 rounded-md border border-line bg-white p-1"><span className="block size-2.5 rounded-[3px] bg-accent" /></span>
        <span className="col-span-2 flex h-5 items-center gap-1 rounded-md border border-line bg-white p-1"><span className="block size-3 rounded-[3px] bg-primary/40" /><span className={`${bar} h-1 w-8`} /></span>
      </span>
      <span className="grid w-full grid-cols-3 gap-0.5"><span className="block h-3 rounded-[3px] bg-selection" /><span className="block h-3 rounded-[3px] bg-selection" /><span className="block h-3 rounded-[3px] bg-selection" /></span>
    </span>
  </Frame>;
}
