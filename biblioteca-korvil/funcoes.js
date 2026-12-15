// Biblioteca Forja — funções reais e comandos combinados, sem duplicar nicho.
export const IA = {
  "repo": "forja",
  "nome": "Forja",
  "nicho": "construção no PC e celular",
  "funcoes": [
    "Gerar site e app por descrição",
    "Prévia ao vivo do criado",
    "Editor de código",
    "Modelos prontos KORVIL",
    "Baixar projeto completo",
    "Instalar no PC e no celular",
    "Publicar no GitHub",
    "Sincronizar mesma conta",
    "Ferramentas de construção",
    "Receber ideia do Kai e construir"
  ]
};
export function pedirPesquisa(assunto) { return { comando: "pesquisa-combinada", de: "forja", nicho: "construção no PC e celular", assunto }; }
export async function executar(comando, dados = {}, config = {}) {
  if (!config.endpoint) return { ok: false, motivo: "pronto para conectar: ligue o endpoint da IA/servidor", comando, dados };
  const r = await fetch(config.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ia: "forja", comando, dados }) });
  return { ok: r.ok, status: r.status, resultado: r.ok ? await r.json() : null };
}
