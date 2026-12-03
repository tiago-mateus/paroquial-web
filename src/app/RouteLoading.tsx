import { SkeletonShape, SkeletonStatus } from "../shared/components/PublicSkeleton";

export function RouteLoading({ standalone = false }: { standalone?: boolean }) {
  const Element = standalone ? "main" : "div";
  return <Element className="mx-auto w-full max-w-5xl px-5 py-8">
    <SkeletonStatus label="Carregando página…">
      <SkeletonShape className="h-8 w-2/5 rounded-lg" />
      <SkeletonShape className="mt-5 h-24 w-full rounded-xl" />
    </SkeletonStatus>
  </Element>;
}
