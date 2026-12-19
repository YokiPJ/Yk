# Desenvolvimento de Hinária

[Início](../../README.md) · [Documentação](README.md) · [Comandos em hinaria/](../README.md)

Execute os comandos deste guia na raiz do repositório com Node.js 22 ou superior.

```bash
npm run setup
npm start
```

O servidor oferece o [jogo](http://localhost:8080/) e o [Studio](http://localhost:8080/studio/). Use `npm run game` para iniciar apenas o jogo.

## Onde alterar o código

- [Combate](../src/combat/) e [personagem](../src/player/) controlam as ações em jogo.
- [Missões](../src/quest/), [NPCs](../src/npc/) e [mundo](../src/world/) definem a aventura.
- [Interface](../src/ui/), [áudio](../src/audio/) e [efeitos](../src/vfx/) cuidam da apresentação.

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `hinaria/src/` | Jogo, renderização, combate, controles, HUD e saves |
| `hinaria/assets/` | Recursos usados pelo jogo |
| `hinaria/mobile-assets/` | Músicas compactadas para Android e manifesto de integridade |
| `hinaria/android/` | Projeto Gradle/Capacitor |
| `hinaria/studio/` | Quatro laboratórios HTML prontos e seis capturas de cenários |
| `hinaria/tools/` | Builds, verificações, animações Java e preparação de releases |
| `hinaria/tests/` | Suíte atual de regressão. Scripts antigos em `legacy/` |
| `hinaria/docs/` | Documentação atual, versões anteriores e evidências QA |
| `hinaria/references/` | Referências de HUD/título e prévias dos modelos |
| `hinaria/downloads/` | JAR pronto e destino local do APK compilado |
| `.github/` | Build contínuo e publicação de anexos verificados |

APKs e ZIPs de distribuição ficam nas Releases. As distribuições antigas continuam disponíveis na [release 1.2.0](https://github.com/YokiPJ/Yk/releases/tag/v1.2.0) e no histórico Git. As cópias HTML duplicadas dos geradores são reconstruídas por `build:studio`.

## Revisão geral da Beta 4

A [revisão técnica](REVISAO_1.3.0-beta.4.md) corrige inicialização com preferências inválidas, golpes duplicados ao soltar um toque longo, passagem de ataques por cantos de paredes, movimento durante atordoamento, recargas após trocar de arma, vida do Replay e restauração de saves. Personagens novos recebem os recursos completos da classe, sem permitir cura por edição posterior. O alvo automático e a Parte II continuam incluídos.

## Alvo automático

Ao apertar **J/Espaço** ou tocar **Atacar**, o personagem escolhe o inimigo vivo mais próximo dentro do alcance e vira para ele, inclusive atrás ou ao lado. Paredes bloqueiam a seleção. Cada golpe do combo tem seu próprio alvo. Se ele morrer ou sair do alcance antes do impacto, o golpe procura outro inimigo válido. O movimento e a esquiva continuam disponíveis. As cinco classes e o Machado do Replay usam a assistência, sem alterar dano, recarga ou saves.

## Parte II e geração procedural

**O Eco sob as Cinzas** continua a campanha na fronteira sul do mapa 96×96. Conclua **A Coroa dos Quebra-Presas**, entregue a vitória a Bram e fale com Yoki para iniciar três missões: exploração das brumas, combate aos Vigias do Eco e confronto com a Sentinela do Eco (Nv. 22). O [guia da beta](BETA_PARTE_II.md) traz os locais e o roteiro de teste.

O gerador reinicia os dados e a semente antes de construir o mapa, protege as rotas de portas e mantém obstáculos visuais coerentes com a colisão. A semente padrão é 11. A semente normalizada e a versão do gerador são registradas no save e no diagnóstico. A regeneração da lógica é permitida antes de criar os meshes. Um mundo já ativo deve ser recarregado.

## Mobile

- HUD Canvas2D no touch, mantendo o Pixi/WebGL no desktop e as informações DOM acessíveis.
- Alvo automático de 30 FPS no mobile. Configurações permitem escolher 30 ou 60 FPS. O alvo limita a apresentação e não garante FPS medido no aparelho.
- Resolução adaptativa com até 400 mil pixels no perfil econômico ou 600 mil nos demais perfis mobile, recalculada após rotação.
- Luzes locais do cenário limitadas a duas ou três no mobile, com seleção das mais próximas e brilho das lanternas preservado.
- Materiais mais simples nas decorações opacas. Mapas de normais carregados ao selecionar qualidade alta. Água, transparências e materiais animados mantêm suas referências.
- Geometria estática agrupada por chunk/material, sem fundir juntas, armas, transparências ou partes animadas.
- Matrizes fixas das peças rígidas preservadas. Pivôs e encaixes de equipamentos continuam animados.
- Leituras de layout dos nomes e do joystick reutilizadas. Mudanças de orientação limpam o toque mantido.
- APK contém somente o jogo. Laboratórios e JAR ficam no projeto completo.
- Pacote Android com um script local, sem exigir import maps, compilado para a sintaxe do Chrome/WebView 80. A inicialização mostra progresso e oferece Recarregar quando falha.
- Duas músicas de chefes em 96 kbps no APK, mantendo as faixas completas no projeto. Tamanho e SHA256 finais acompanham os anexos da beta.
- Peças dos ratos fora da câmera voltam a usar o descarte por frustum, preservando os modelos e suas animações.
- Os dois Vigias e a Sentinela da Parte II são criados somente quando suas missões precisam deles. Não ficam ativos na vila desde a inicialização.

Medições e limites: [MOBILE_1.3.0-beta.4.md](MOBILE_1.3.0-beta.4.md). O jogo mantém seu animador procedural. Os clipes Java são ferramentas independentes disponíveis no Studio. O carregamento dos saves antigos também restaura o intervalo do poder do machado sem herdar temporizadores de outra sessão.

## Build

```bash
npm run build                  # web completa em hinaria/www
npm run build:mobile           # pacote web do jogo, sem laboratórios/JAR
npm run verify                 # regressões, imports, pacote e HTTP
```

O build Android exige JDK 21, SDK Platform 35 e Build Tools 35.0.0. Configure `JAVA_HOME` e `ANDROID_HOME` antes de executar o comando abaixo. Também é possível abrir `hinaria/android` no Android Studio.

```bash
npm run build:android
```

Saída: `hinaria/downloads/HINARIA_1.3.0_BETA4_DEBUG.apk`, pacote `br.com.hinaria.rpg`, versão 1.3.0-beta.4, código 9. O build confere todos os recursos do APK contra o manifesto SHA256. Para atualizar uma instalação, o certificado deve coincidir. Uma compilação local em outra máquina usa a chave debug dessa máquina.

As variantes de áudio mobile já estão incluídas. Ao trocar as músicas originais, regenere-as com `python3 hinaria/tools/prepare-mobile-audio.py` antes do build. Esse comando exige FFmpeg e FFprobe.

## Laboratórios e testes visuais

Java exige JDK 17+. Reconstrução dos HTMLs exige Python 3 (`python3` no PATH):

```bash
npm run build:animations
npm run build:studio
cd hinaria
npx playwright install chromium
cd ..
npm run test:studio
npm run test:mobile
npm run test:browser -- --offline
```

Execute `build:mobile` antes dos testes do APK e `build` para os testes da distribuição web completa. `CHROMIUM_PATH` seleciona o navegador dos testes do jogo. `HINARIA_CHROMIUM` seleciona o navegador dos laboratórios. Evidências novas ficam em `hinaria/qa-evidence/` e a seleção revisada em `hinaria/docs/qa/1.3.0-beta.4/`.

O Studio reúne 32 estudos 2D, 12 cenas 3D, sete modelos com dez clipes Java cada e o comparativo dos 12 modelos corrigidos. Vilarrubra permanece como imagem principal da galeria de cenários.

## Publicação

`hinaria/release.json` concentra versão, tag, nome do APK e repositório. Após compilar, verificar e fazer commit:

```bash
npm run release:prepare
```

O comando cria `dist/v1.3.0-beta.4/` com APK, JAR, projeto ZIP do commit, resultados, capturas e hashes. A automação de `.github/workflows/publish-release.yml` publica o ramo de distribuição `releases/v1.3.0-beta.4`: cria um draft, envia os anexos, baixa e verifica seus hashes e então publica. A tag beta exige `prerelease: true` e publica com `make_latest: false`, preservando a release estável. Tags/releases existentes de outra publicação são preservadas.

O APK distribuído é debug para testes. A verificação gráfica usa Chromium/SwiftShader e toque emulado. Não houve teste em telefone Android físico.
