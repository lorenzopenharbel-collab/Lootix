# LOOTIX Mobile

Aplicativo nativo inicial em Expo / React Native, separado do projeto Next.js da plataforma web.

## Estado atual

- Interface inicial com identidade visual LOOTIX.
- Atalhos para Mapa, Loja, Cosméticos, LOOTIX LIVE, Combos, Ranking, Clãs, Notícias, Eventos, Amigos, Descobrir, Conquistas, Mensagens, Minha coleção, Meu progresso e Radar de novidades, além do Perfil.
- Os atalhos abrem as respectivas rotas da plataforma web no navegador do dispositivo. O app verifica a possibilidade de abertura e exibe uma mensagem caso ocorra uma falha.
- O hub possui busca local por nome e descrição. Ainda é um protótipo de navegação: não há telas nativas completas nem integração Supabase nesta etapa.

## Requisitos e execução

O projeto usa Expo SDK 58, React Native 0.88 e React 19.3, combinação indicada pela matriz oficial do Expo. SDK 58 exige Node.js 22.13.x ou superior. A compatibilidade declarada ainda precisa ser confirmada pela execução do CI; não presuma que o projeto já compila.

```bash
cd native
npm install
npx expo start
npm run typecheck
npx expo-doctor
npx expo export --platform android
```

O plano de evolução está documentado em [ROADMAP.md](./ROADMAP.md).

## Próximas integrações

1. Confirmar compatibilidade de dependências e executar lint/typecheck/build.
2. Integrar autenticação e dados do Supabase com políticas RLS revisadas.
3. Substituir links externos por navegação nativa/WebView apenas após decidir a arquitetura.
4. Adicionar ícones finais, splash screen, deep links e tratamento de erros.
5. Gerar APK/AAB de teste e validar em aparelhos Android reais.

Este diretório ainda não contém APK/AAB compilado e não foi publicado na Play Store.
