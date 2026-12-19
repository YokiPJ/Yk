# HINÁRIA

**RPG de ação em 3D para navegador e Android** · [Versão estável 1.2.2](https://github.com/YokiPJ/Yk/releases/tag/v1.2.2) · [1.3.0 Beta 4](https://github.com/YokiPJ/Yk/releases/tag/v1.3.0-beta.4) · [TikTok @yokinoirj](https://www.tiktok.com/@yokinoirj)

![Vilarrubra, ponto de partida da campanha de Hinária](hinaria/studio/scenery/01-vilarrubra.png)

Escolha uma das cinco classes e comece em **Vilarrubra**. Explore as ruínas de Ardu, enfrente o Rei dos Orcs e descubra o que há além das brumas ao sul. O jogo funciona offline com os recursos do pacote.

## Baixar e jogar

Para a campanha estável, [baixe a versão 1.2.2](https://github.com/YokiPJ/Yk/releases/tag/v1.2.2). Para jogar a Parte II, escolha um dos arquivos da **1.3.0 Beta 4** abaixo.

| Plataforma | Download | Como começar |
| --- | --- | --- |
| Android | [APK de teste](https://github.com/YokiPJ/Yk/releases/download/v1.3.0-beta.4/HINARIA_1.3.0_BETA4_DEBUG.apk) | Instale o APK. É preciso ter WebGL e Android System WebView 80 ou superior. |
| Windows | [Projeto completo](https://github.com/YokiPJ/Yk/releases/download/v1.3.0-beta.4/HINARIA_PROJETO_1.3.0-beta.4.zip) | Extraia o ZIP e execute `INICIAR_PROJETO.bat`. |
| Linux e macOS | [Projeto completo](https://github.com/YokiPJ/Yk/releases/download/v1.3.0-beta.4/HINARIA_PROJETO_1.3.0-beta.4.zip) | Extraia o ZIP e execute `bash INICIAR_PROJETO.sh` na pasta extraída. |

No computador, use **Node.js 22 ou superior**. O ZIP do projeto inclui as bibliotecas. O inicializador abre o navegador quando o servidor estiver pronto.

> **Já joga a Beta 3 no computador?** Faça uma cópia da pasta e extraia o [patch da Beta 4](https://github.com/YokiPJ/Yk/releases/download/v1.3.0-beta.4/HINARIA_REVISAO_GERAL_1.3.0-beta.4.zip) sobre a pasta dos inicializadores. No navegador, use o mesmo endereço e a mesma porta para encontrar seu progresso. Limpar os dados do site pode apagar o save.

[Notas da Beta 4](hinaria/docs/releases/1.3.0-beta.4/RELEASE_NOTES.md) · [Verificar arquivos com SHA-256](https://github.com/YokiPJ/Yk/releases/download/v1.3.0-beta.4/SHA256SUMS.txt) · [Todas as versões](https://github.com/YokiPJ/Yk/releases)

## Controles

| Ação | Teclado e mouse |
| --- | --- |
| Andar | WASD ou setas |
| Girar a câmera e ajustar o zoom | Q e E · roda do mouse |
| Atacar e esquivar | J ou Espaço para atacar · K para esquivar |
| Usar habilidades | 1 a 3 · 4 para Replay · 5 para o Arsenal |
| Interagir | F |
| Abrir Arsenal e Crônicas | B e L |
| Despertar o machado equipado | R |
| Pausar | M ou Esc |

No celular, mova o analógico à esquerda e use as ações à direita. Você pode andar e atacar ao mesmo tempo. Use a pinça para ajustar o zoom.

Cada golpe escolhe o inimigo mais próximo ao alcance da arma, inclusive atrás do herói. Paredes bloqueiam a seleção. Se o alvo sair do alcance, o próximo golpe pode atingir outro inimigo.

## Parte II · O Eco sob as Cinzas

![Ponte Velha](hinaria/studio/scenery/02-ponte-velha.png)

1. Derrote o Rei dos Orcs na missão **A Coroa dos Quebra-Presas**.
2. Volte à vila e entregue a missão a **Bram**. Essa entrega libera a continuação.
3. Fale com **Yoki** e aceite **A Passagem das Brumas**.

A trilha começa na fronteira sul e termina no Santuário da Última Voz. Consulte o [guia das três missões](hinaria/docs/BETA_PARTE_II.md) para ver as coordenadas e os objetivos.

## Rodar pelo código-fonte

Com Node.js 22+ e Git, execute no terminal

```bash
git clone https://github.com/YokiPJ/Yk.git
cd Yk
npm run setup
npm start
```

Abra o [jogo](http://localhost:8080/) ou o [Studio](http://localhost:8080/studio/) para explorar cenários, modelos e animações.

[Guia de desenvolvimento](hinaria/docs/DESENVOLVIMENTO.md) · [Índice técnico](hinaria/docs/README.md) · [Créditos das músicas](hinaria/CREDITOS_MUSICAS_BOSS.md)

## Contato

Fale comigo no TikTok [**@yokinoirj**](https://www.tiktok.com/@yokinoirj). Se encontrar um bug, conte qual versão estava jogando, em qual aparelho e o que aconteceu antes da falha.
