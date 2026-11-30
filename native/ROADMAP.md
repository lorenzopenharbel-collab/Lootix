# LOOTIX Mobile — plano de evolução

## Etapa 1 — Hub de navegação (protótipo atual)
- Identidade visual LOOTIX em React Native.
- Atalhos para Mapa, Loja, Cosméticos, LIVE, Combos, Ranking, Clãs, Notícias, Eventos, Amigos, Descobrir e Conquistas.
- Acesso ao perfil.
- Abertura das rotas web no navegador do dispositivo.
- Mensagem amigável quando não for possível abrir um link.
- Busca local por nome e descrição das áreas.
- Atalhos adicionais para Mensagens, Minha coleção, Meu progresso e Radar de novidades.

**Limite atual:** os atalhos dependem da plataforma web e de conexão. Eles não são telas nativas nem notificações push.

## Etapa 2 — Base técnica
- Validar matriz de compatibilidade Expo / React Native / Node.
- Instalar dependências em ambiente limpo.
- Rodar TypeScript, lint e inicialização Android.
- Definir ícone adaptativo, splash screen e deep links.
- Testar em aparelhos Android físicos.

## Etapa 3 — Integração de conta
- Definir fluxo de login e logout.
- Integrar Supabase Auth somente após revisar políticas RLS.
- Tratar sessão expirada, falhas de rede e permissões.
- Não armazenar tokens ou segredos em código-fonte.

## Etapa 4 — Recursos nativos
- Decidir arquitetura de navegação: links externos, WebView ou telas React Native.
- Implementar notificações push somente com consentimento, backend e configuração de credenciais.
- Deep links para perfis, eventos e conteúdos compartilhados.
- Preferências de notificações e privacidade.

## Etapa 5 — Distribuição
- Gerar build interna de teste.
- Validar instalação, atualização, desempenho e acessibilidade.
- Preparar política de privacidade, ficha da loja e imagens.
- Publicar somente após aprovação explícita e conclusão dos testes.

## Critério de pronto
Nenhuma etapa deve ser considerada concluída apenas porque o código foi escrito. Exigir build bem-sucedida e teste real do comportamento correspondente.
