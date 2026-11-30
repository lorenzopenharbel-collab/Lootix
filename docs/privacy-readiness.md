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
