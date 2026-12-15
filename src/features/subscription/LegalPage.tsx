import { useQuery } from "@tanstack/react-query";
import { getLegal } from "./subscription.api";
import { Failure, primaryClass, SubscriptionShell } from "./SubscriptionShell";
import { registrationLegal } from "./registrationLegal";

export function RegistrationLegalPage({ kind }: { kind: "terms" | "privacy" }) {
  const document = registrationLegal[kind];
  return <SubscriptionShell><article className="max-w-3xl">
    <h1 className="text-3xl font-extrabold">{document.title}</h1>
    <p className="text-sm text-muted">Versão {document.version}</p>
    {document.sections.map(([title, content]) => <section className="mt-6" key={title}>
      <h2 className="mb-2 text-xl">{title}</h2>
      <p className="m-0 break-words text-base leading-7">{content}</p>
    </section>)}
  </article></SubscriptionShell>;
}

export function LegalPage({ kind }: { kind: "terms" | "privacy" }) {
  const query = useQuery({ queryKey: ["legal", kind], queryFn: () => getLegal(kind), retry: false });
  return <SubscriptionShell><article className="max-w-3xl">{query.isPending ? <p role="status">Carregando documento…</p> : query.isError ? <><Failure message="Este documento não está disponível agora." /><button className={primaryClass} onClick={() => void query.refetch()}>Tentar novamente</button></> : <><h1 className="text-3xl font-extrabold">{query.data.title}</h1><p className="text-sm text-muted">Versão {query.data.version}</p><div className="whitespace-pre-line text-base leading-8">{query.data.content}</div>{kind === "privacy" && <section><h2>Mural de intenções</h2><p>{registrationLegal.privacy.sections.find(([title]) => title === "Mural de intenções")?.[1]}</p></section>}</>}</article></SubscriptionShell>;
}
