import { isRouteErrorResponse, useRouteError } from "react-router-dom";
export function RouteErrorPage() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return <main className="grid min-h-dvh max-w-none place-content-center gap-4 bg-canvas px-6 text-center">
    <h1 className="m-0 text-2xl font-bold">{missing ? "Página não encontrada" : "Não foi possível abrir esta página"}</h1>
    <p className="m-0 max-w-md text-base leading-7 text-muted">{missing ? "Confira o endereço e tente novamente." : "Confira sua conexão. Se o site foi atualizado enquanto você navegava, recarregar a página pode resolver."}</p>
    <button type="button" onClick={() => window.location.reload()} className="mx-auto min-h-12 rounded-xl bg-primary px-5 font-semibold text-white hover:bg-primary-hover">Atualizar página</button>
  </main>;
}
