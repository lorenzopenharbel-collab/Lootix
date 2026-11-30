# LOOTIX — checklist de validação para lançamento

Data-alvo de lançamento: **05/12/2026**.

Este documento separa o que está implementado do que ainda precisa ser testado. Marque um item somente depois de validar o comportamento real.

## Site e experiência mobile
- [ ] Abrir a página inicial em Android Chrome e iOS Safari.
- [ ] Conferir navegação, menu, botões, formulários e links em telas pequenas.
- [ ] Verificar contraste, foco visível, rótulos acessíveis e áreas de toque.
- [ ] Testar estados vazios, erros de rede e carregamento lento.
- [ ] Conferir páginas principais: Mapa, Loja, Cosméticos, LIVE, Coleção, Combos, Perfil, Ranking e Clãs.

## PWA
- [ ] Confirmar que o manifesto retorna JSON válido.
- [ ] Confirmar que os ícones 192x192 e 512x512 retornam PNG válido.
- [ ] Instalar pelo Chrome Android e abrir em modo standalone.
- [ ] Confirmar nome, ícone, orientação e atalhos.
- [ ] Testar atualização do service worker sem cache antigo preso.
- [ ] Testar modo avião: página offline deve aparecer sem alegar que todos os recursos funcionam offline.
- [ ] Testar remoção e reinstalação.

## Qualidade e segurança
- [x] GitHub Actions run #77: ESLint aprovado (30/11/2026).
- [x] GitHub Actions run #77: build de produção Next.js aprovado (30/11/2026).
- [x] GitHub Actions run #77: verificações Expo, TypeScript e export Android aprovadas (30/11/2026).
- [x] Status check Vercel reportado como success para o commit validado.
- [ ] Abrir a URL de Preview e validar rotas principais no navegador/dispositivo.
- [ ] Confirmar variáveis de ambiente no projeto Vercel; nunca expor chaves secretas no cliente.
- [ ] Concluir revisão das políticas RLS e permissões do Supabase antes de abrir dados de usuários.
- [ ] Testar cadastro, login, recuperação de senha e encerramento de sessão com configuração real.
- [ ] Testar limites, validação e mensagens de erro nos formulários.

## Aplicativo Android nativo
- [x] Verificações automatizadas de compatibilidade Expo, TypeScript e export Android aprovadas (run #77).
- [ ] Instalar dependências e executar o app em dispositivo Android real.
- [ ] Validar cada atalho e o retorno do app após abrir links externos.
- [ ] Configurar ícone, splash screen, identificador e versão.
- [ ] Gerar APK/AAB de teste e validar instalação/atualização.
- [ ] Revisar política de privacidade e ficha da loja antes de qualquer envio.

## Publicação
- [ ] Aprovar o PR após todos os checks e testes manuais.
- [ ] Autorizar explicitamente o merge e a publicação em produção.
- [ ] Revisar domínio definitivo, analytics, suporte e política de privacidade.
- [ ] Preparar peças de divulgação somente com telas e recursos realmente disponíveis.

## Estado verificado em 30/11/2026
- GitHub Actions run #77 concluído com sucesso nos dois jobs: web (ESLint + build Next.js) e Android (compatibilidade Expo + TypeScript + export).
- O commit mais recente examinado possui status check Vercel com resultado success; a API da Vercel não permitiu confirmar os detalhes da implantação nem as variáveis de ambiente.
- Auditoria inicial confirmou RLS habilitado nas 22 tabelas públicas examinadas.
- Advisor Supabase ainda sinaliza proteção contra senhas comprometidas desativada.
- A recuperação de senha possui proteção para ambiente sem configuração, mas o fluxo real ainda depende de URL de redirecionamento e teste com e-mail.
- O app nativo continua sem teste em aparelho e sem APK/AAB de distribuição.
- PWA, modo offline, acessibilidade e rotas ainda precisam de testes manuais em dispositivos.
- A versão permanece em PR rascunho e não foi mesclada nem publicada por esta etapa.

**Regra:** não anunciar recurso como disponível enquanto não estiver implementado e testado.
