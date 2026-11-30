# LOOTIX — preparação de privacidade

Este documento é uma lista de requisitos para elaborar e revisar a política de privacidade real da plataforma. **Não é uma política jurídica final e não deve ser publicada como se fosse.**

## Informações que precisam ser mapeadas
- Quais dados são coletados no cadastro e no perfil.
- Quais dados são gerados pelo uso: publicações, mensagens, comentários, clãs, resultados e preferências.
- Quais dados técnicos são registrados: logs, identificadores, cookies e dados de diagnóstico.
- Se há integração com provedores externos, analytics, hospedagem, autenticação ou serviços de notificação.
- Para cada dado: finalidade, base legal aplicável, retenção, acesso e processo de exclusão.

## Controles necessários
- [ ] Coletar apenas o necessário para cada recurso.
- [ ] Explicar claramente quais informações ficam públicas no perfil.
- [ ] Permitir controlar visibilidade e preferências de comunicação.
- [ ] Proteger mensagens privadas e restringir acesso por autorização no servidor.
- [ ] Revisar políticas RLS do Supabase em todas as tabelas expostas.
- [ ] Não colocar chaves secretas em código cliente ou no aplicativo.
- [ ] Definir canal de contato e processo para solicitações de titulares.
- [ ] Definir retenção e exclusão de dados, incluindo backups quando aplicável.
- [ ] Avaliar requisitos específicos para usuários menores de idade.
- [ ] Revisar textos com profissional jurídico antes de publicar.

## Notificações
- Solicitar permissão no contexto adequado, sem ativar notificações por padrão.
- Explicar categorias e frequência.
- Permitir desligar categorias e revogar permissões.
- Não enviar conteúdo privado em notificações de tela bloqueada sem escolha explícita.

## Antes de lançar
A política publicada deve refletir exatamente o comportamento implementado. Não declarar coleta, compartilhamento, criptografia, exclusão ou certificações sem comprovação.

## Auditoria técnica inicial — 30/11/2026

Verificações realizadas no projeto Supabase:
- 22 tabelas no schema `public` examinadas; RLS está habilitado em todas.
- As políticas consultadas restringem mensagens a participantes da conversa; o remetente pode apagar somente suas próprias mensagens e o texto tem limite de 2.000 caracteres.
- A criação de conversa exige que o usuário autenticado seja um dos participantes e que o outro perfil esteja público no momento da criação.
- Em `social_follows`, o usuário autenticado recebeu privilégio de atualização somente na coluna `status`; não tem privilégio de atualizar `follower_id` ou `following_id`. A política também limita a resposta ao pedido recebido.
- Perfis públicos expõem os campos de perfil consultados pela aplicação (nome de usuário, nome de exibição, biografia, avatar e personalização); revisar se cada campo deve ser público e documentar isso na política de privacidade.
- Esta é uma revisão inicial das regras e permissões, não um teste de invasão nem auditoria formal de segurança.
- O advisor de segurança apontou a proteção contra senhas comprometidas desativada. **Pendente:** habilitar no painel Supabase Auth e testar o fluxo de senha antes do lançamento.
- A documentação atual do Supabase informa que a proteção contra senhas vazadas está disponível nos planos Pro e superiores. Confirmar o plano do projeto antes de planejar essa ativação; não fazer upgrade sem avaliar custos e autorização.
- O advisor de desempenho apontou quatro chaves estrangeiras sem índice de cobertura e uma duplicidade de políticas permissivas de leitura em `user_cosmetics`. A proposta SQL para os quatro índices está em `supabase/sql/social_performance_indexes.sql`; foi versionada na branch, mas **não foi executada no banco**. Avaliar e aplicar somente em janela controlada.
- Os 29 índices marcados como não utilizados não foram removidos; o projeto ainda tem pouco histórico de carga e a ausência de uso observado não demonstra que sejam dispensáveis.
- A view `public_player_leaderboard` usa `security_invoker=true`. Não foram encontradas funções próprias com `SECURITY DEFINER` no schema público.

Nenhuma configuração de autenticação, política RLS ou índice foi alterado nesta auditoria.
