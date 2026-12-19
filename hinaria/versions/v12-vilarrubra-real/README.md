# Hinária V12 — Vilarrubra Real

Esta pasta preserva a edição independente **Hinária V12 (12.0.0)**, publicada lado a lado com a linha 1.3.x já existente no repositório. A V12 não substitui nem sobrescreve a 1.3.0 Beta 4: são linhas/versionamentos distintos e foram mantidos separados para preservar a história e permitir comparação.

## O que está incluído

- `src/`: sistemas do jogo (combate, mundo, NPCs, jornada, quests, ressonância e UI).
- `assets/`, `Modelos_3D_V9/`, `Sons_V10/`: recursos originais do jogo.
- `www/`: pacote web offline gerado e pronto para servir.
- `android/`: projeto Android/Capacitor e fontes nativas, sem caches e saídas de build.
- `tools/`, `tests/`, `vendor/`: ferramentas, testes e biblioteca vendorizada/licença.
- Scripts Windows/Linux e configuração npm/Capacitor.

## Requisitos

- Node.js 20 ou superior e npm.
- Para Android: JDK compatível com o Gradle incluído e Android SDK configurado.

## Executar

```bash
npm ci
npm test
npm start
```

Abra `http://localhost:8080/`. O jogo usa recursos locais; não abra `index.html` diretamente por `file://`.

## Gerar Android

Windows: `GERAR_APK_WINDOWS.bat`

Linux/macOS: `bash GERAR_APK_LINUX_MAC.sh`

Ou use `npm run android:debug` após configurar o ambiente Android. A geração pode depender do SDK/JDK instalado localmente.

## Validação registrada

Em 18/12/2026, `npm test` foi executado na pasta-fonte original da V12 e terminou com exit code 0. Foram aprovados os testes de Vilarrubra, controles mobile/multitoque, quests, jornada, modelos/animações, combate, ressonância, atlas, viajantes, diário, áudio, pacote offline, empacotamento e balanceamento da torre. Os testes do jogo não substituem a validação em dispositivos Android diferentes.

## Limpeza e segurança

`node_modules/`, caches Gradle, diretórios `build/`, perfis temporários, APKs debug redundantes, chaves de assinatura, saves pessoais e logs locais não são versionados nesta pasta. O APK final deve ser distribuído como artefato de release, não misturado aos fontes.

Versão npm: `12.0.0` · Linha: `Vilarrubra Real`.
