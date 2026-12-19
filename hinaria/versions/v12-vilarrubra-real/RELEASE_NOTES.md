# Hinária V12 — preservação de versão

**Versão:** 12.0.0  
**Edição:** Vilarrubra Real  
**Estado de testes:** suíte automatizada aprovada localmente em 18/12/2026.

Esta é uma linha de versão separada da Hinária 1.3.x que já está na raiz de `hinaria/`. A publicação em `versions/v12-vilarrubra-real/` preserva a V12 sem sobrescrever a linha Beta 4 nem mudar o release estável 1.2.2.

## Testes

`npm test` terminou com exit code 0 na pasta original da V12. O teste de torre confirmou o bloqueio até o nível 25 e a aplicação de 65% de ouro/XP em abates e conclusão de andares, sem alterar áreas fora da torre. Os testes também cobriram pacote offline e configuração Android.

## Artefatos

Os APKs de debug locais foram excluídos do histórico de fontes para evitar confusão entre builds e duplicação de binários. Gere o APK a partir dos fontes com os scripts desta pasta; publique apenas o APK selecionado em um release com hash SHA-256 e indicação clara de build debug.
