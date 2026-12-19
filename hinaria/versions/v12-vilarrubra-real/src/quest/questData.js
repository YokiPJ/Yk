/**
 * HINÁRIA — dados das missões (Capítulo 1: "A Noite Sem Grilos").
 * Para criar uma missão nova basta adicionar um objeto aqui; o motor (questSystem.js) não muda.
 * Passos: { type:'kill'|'discover'|'talk', target, count, npc, text, say, give }
 */
export const CHAPTER_1 = { id: 'c1', title: 'Capítulo 1 — A Noite Sem Grilos' };

export const QUESTS = [
  {
    id: 'c1_ratos', main: true, chapter: 1, giver: 'bram', featured: true,
    title: 'Ratos Inquietos',
    hint: 'Fale com Bram, o Ferreiro',
    desc: 'Os grilos calaram e os ratos do campo fogem para a vila. Bram quer saber o que os assusta.',
    offer: 'Salve, forasteiro! Eu sou Bram, ferreiro de Vilarrubra. Chegou numa noite esquisita: faz três dias que os grilos calaram e os ratos do campo vêm correndo pra vila, assustados, como se algo os empurrasse. Preciso de alguém que dê um jeito neles e descubra o que os espanta. Topa? Diga <b>sim</b>.',
    accept: 'Bom! Os campos ficam a leste e ao sul da vila. Derrote <b>4 ratos</b> e volte aqui. E olhe bem o que eles carregam.',
    steps: [
      { type: 'kill', target: 'rat', count: 4, text: 'Derrote 4 Ratos nos Campos de Vilarrubra',
        give: 'estilhaco', say: 'Um dos ratos largou um <b>Estilhaço de Sonho</b>: um caco azul que pulsa como um coração. Leve-o a Bram.' },
      { type: 'talk', npc: 'bram', text: 'Mostre o Estilhaço de Sonho a Bram',
        say: 'Por todos os martelos... isto brilha igual ao espelho do Yoki! Fique com estas moedas pelo trabalho. Mostre isso ao velho Olho-Parado, no canto noroeste da vila. Se alguém sabe o que é isto, é ele.' },
    ],
    reward: { gold: 40, xp: 60 },
  },
  {
    id: 'c1_espelho', main: true, chapter: 1, giver: 'yoki', pre: ['c1_ratos'], featured: true,
    title: 'O Brilho no Espelho',
    hint: 'Leve o Estilhaço a Yoki',
    desc: 'O Estilhaço de Sonho reage ao espelho de Yoki. Algo desperta no leste.',
    offer: 'Hm. Tu trouxe algo que canta. Mostra... (o espelho acende em verde) Estilhaço de Sonho. Pedaço do que dorme sob as ruínas de Ardu. Quando ele se mexe, os bichos fogem. Diga <b>sim</b> se quiser enxergar o que eu enxergo.',
    accept: 'Sobe ao <b>Mirante do Vale</b>, a colina a leste da vila. Depois vai até a <b>Ponte Velha</b>. Olha pro leste e volta me contar o que viu.',
    steps: [
      { type: 'discover', target: 'Mirante do Vale', text: 'Suba ao Mirante do Vale (colina a leste da vila)' },
      { type: 'discover', target: 'Ponte Velha', text: 'Chegue à Ponte Velha e olhe para o leste' },
      { type: 'talk', npc: 'yoki', text: 'Conte a Yoki o que viu',
        say: '...Luz azul nas ruínas. Então já começou. Os Quebra-Presas que destruíram minha tribo também ouvem esse canto. Fica forte, forasteiro: quando chegar ao <b>nível 5</b>, cruze a ponte e entre nas <b>Ruínas de Ardu</b>. O próximo capítulo te espera.' },
    ],
    takes: 'estilhaco',
    reward: { gold: 80, xp: 90 },
    after: 'Capítulo 1 concluído! As Ruínas de Ardu, a nordeste, guardam a origem do canto.',
  },
  {
    id: 's1_minerio', main: false, giver: 'bram', pre: ['c1_ratos'], featured: false,
    title: 'O Minério Perdido',
    desc: 'O carregamento de minério de Bram sumiu perto do Acampamento Abandonado, na floresta ao sul.',
    offer: 'Aproveitando: meu último carregamento de minério sumiu perto do Acampamento Abandonado, na floresta ao sul. Bandidos, certeza. Vá até lá, dê uma lição em <b>2 bandidos</b> e traga notícias. Diga <b>sim</b>. (Recomendo nível 3.)',
    accept: 'Siga a estrada ao sul até a clareira. Cuidado: a floresta é densa e eles são traiçoeiros.',
    steps: [
      { type: 'discover', target: 'Acampamento Abandonado', text: 'Encontre o Acampamento Abandonado (floresta ao sul)' },
      { type: 'kill', target: 'bandit', count: 2, text: 'Derrote 2 Bandidos na floresta' },
      { type: 'talk', npc: 'bram', text: 'Volte a Bram com as notícias',
        say: 'Ha! Sem minério, mas com o respeito de volta. Os bandidos usavam caixas com um sinal estranho... o mesmo das ruínas. Tome estas moedas.' },
    ],
    reward: { gold: 70, xp: 70 },
  },
];

export const NPC_IDS = { bram: 'N', yoki: 'Y' };
