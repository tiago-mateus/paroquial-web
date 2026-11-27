import { expect, it, vi } from "vitest";
import { recoverChunkLoad } from "./chunkRecovery";
function setup() {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
  return { storage, reload: vi.fn(), now: 100_000, online: true, pathname: "/igrejas/sao-jose" };
}
it("recupera um módulo antigo uma vez sem entrar em ciclo de recarga", () => {
  const context = setup();
  expect(recoverChunkLoad(context)).toBe(true);
  expect(recoverChunkLoad({ ...context, now: 100_100 })).toBe(false);
  expect(context.reload).toHaveBeenCalledOnce();
});
it("permite uma recuperação futura após o intervalo de proteção", () => {
  const context = setup(); recoverChunkLoad(context);
  expect(recoverChunkLoad({ ...context, now: 160_001 })).toBe(true);
});
it("não recarrega offline nem interrompe formulários administrativos", () => {
  const context = setup();
  expect(recoverChunkLoad({ ...context, online: false })).toBe(false);
  expect(recoverChunkLoad({ ...context, pathname: "/sao-jose/admin/paroquia/dados" })).toBe(false);
  expect(context.reload).not.toHaveBeenCalled();
});
it("mantém a recuperação manual quando o navegador bloqueia armazenamento", () => {
  const context = setup();
  context.storage.setItem = () => { throw new Error("Storage blocked"); };
  expect(recoverChunkLoad(context)).toBe(false);
  expect(context.reload).not.toHaveBeenCalled();
});
