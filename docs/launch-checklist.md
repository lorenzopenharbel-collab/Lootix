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
- [ ] GitHub Actions: ESLint aprovado.
- [ ] GitHub Actions: build de produção aprovado.
- [ ] Vercel Preview: build e rotas principais aprovados.
- [ ] Revisar variáveis de ambiente; nunca expor chaves secretas no cliente.
- [ ] Revisar políticas RLS e permissões do Supabase antes de abrir dados de usuários.
- [ ] Testar limites, validação e mensagens de erro nos formulários.

## Aplicativo Android nativo
- [ ] Confirmar versões compatíveis de Expo SDK, React Native e dependências.
- [ ] Instalar dependências e executar o app em dispositivo Android real.
- [ ] Validar cada atalho e o retorno do app após abrir links externos.
- [ ] Configurar ícone, splash screen, identificador e versão.
- [ ] Gerar APK/AAB de teste e validar instalação/atualização.
- [ ] Revisar política de privacidade e ficha da loja antes de qualquer envio.

## Publicação
- [ ] Aprovar o PR após todos os checks.
- [ ] Autorizar explicitamente o merge e a publicação em produção.
- [ ] Revisar domínio definitivo, analytics, suporte e política de privacidade.
- [ ] Preparar peças de divulgação somente com telas e recursos realmente disponíveis.

**Regra:** não anunciar recurso como disponível enquanto não estiver implementado e testado.
