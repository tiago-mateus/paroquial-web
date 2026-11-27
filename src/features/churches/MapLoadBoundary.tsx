import { Component, type ReactNode } from "react";

/** Keep the parish card and navigation usable even when the map bundle fails. */
export class MapLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div role="alert" className="absolute inset-0 grid place-content-center gap-3 bg-map-background px-6 pb-72 text-center">
      <h2 className="m-0 text-lg font-semibold">Não foi possível carregar o mapa</h2>
      <p className="m-0 max-w-sm text-sm leading-6 text-muted">Confira sua conexão e atualize a página. Você ainda pode consultar as igrejas pelo card e pela busca.</p>
      <button type="button" onClick={() => window.location.reload()} className="mx-auto min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">Atualizar página</button>
    </div>;
  }
}
