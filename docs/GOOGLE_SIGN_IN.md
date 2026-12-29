# Login e cadastro com Google

O Paroquial usa Google Identity Services apenas para autenticação (sem acesso à
agenda, arquivos ou outros serviços Google). As sessões continuam sendo as
sessões próprias do Paroquial.

## Google Auth Platform
1. Selecione o projeto Google Cloud do Paroquial. Configure Branding: nome
   Paroquial, contato de suporte, domínio autorizado paroquial.app, página
   inicial, termos e privacidade reais. Configure Audience como External e os
   usuários de teste durante homologação. Siga a verificação de marca quando
   solicitada pelo Google.
2. Em Clients, crie OAuth Client ID de tipo Web application. Authorized
   JavaScript origins: https://paroquial.app (e origens exatas de homologação,
   se necessário, usando cliente separado). A integração usa callback JS do
   botão oficial, não URL de redirecionamento. Nenhum Client Secret é usado.
3. Defina VITE_GOOGLE_CLIENT_ID no frontend e GOOGLE_CLIENT_ID na API com
   o mesmo ID público. Não configure Client Secret no frontend.
4. Confira a migração 025 no repositório da API, inclusive a ordem de
   migrations e o estado do banco alvo. Aplique-a primeiro em uma base de
   homologação. Só configure produção e aplique a migração após aprovação.
5. Publique API antes do frontend. Configure a Audience de produção no
   Google e teste login real, nova conta gratuita, vínculo com senha
   existente, logout, retorno ao plano selecionado e publicação voluntária
   do site. Não publique dados ou eventos de teste em produção.

## Regras
- O usuário escolhe Google, aceita os termos para criação de conta e vai à
  etapa existente de cadastro paroquial. No login, usuário novo vai ao cadastro.
- Gmail e Google Workspace verificados são aceitos. Contas Google com endereço
  externo para o qual o Google não é autoridade podem usar e-mail e senha.
- Uma conta existente só é vinculada após confirmação da senha atual.
  A identidade é o subject do Google, único; não o endereço de e-mail.
- Sessões, permissões por paróquia e proteção do painel de Gestão são preservadas.
  Contas administrativas da plataforma continuam usando o login convencional.
- A API verifica assinatura, audiência, emissor, expiração e nonce, associado a
  um cookie HttpOnly de 5 minutos e consumido no banco; aplica limites e
  não registra credenciais. Senha é opcional apenas se houver vínculo Google.
- Marcos de conversão são eventos server-side deduplicados, quando existe
  identificador analítico; o método Google é anotado nos eventos de criação e
  confirmação.

## Desativação segura
Remova VITE_GOOGLE_CLIENT_ID e faça novo build para ocultar o botão.
Remover GOOGLE_CLIENT_ID desabilita novos acessos Google: previamente,
ofereça recuperação de senha às contas que só usam Google. Não reverta a
migration apagando vínculos ou exigindo password_hash NOT NULL de contas
Google-only. Preserve os dados e avalie qualquer rollback com usuários ativos.
