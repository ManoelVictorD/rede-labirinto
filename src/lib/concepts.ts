/**
 * Conceitos do modo Aprender — explicações em linguagem simples, em pt-BR,
 * sem jargão sem explicação. Cada conceito tem o "no jogo" (como a mecânica
 * representa o conceito real) e o "na vida real" (onde isso aparece de verdade).
 * Nenhum número aqui é inventado: latências e custos do jogo são valores de
 * jogo, ditos como tais — nunca apresentados como medição real.
 */

export interface Concept {
  id: string;
  title: string;
  short: string;
  explanation: string;
  inGame: string;
  realLife: string;
}

export const CONCEPTS: Concept[] = [
  {
    id: 'roteamento',
    title: 'Roteamento',
    short: 'Escolher por onde o pacote vai.',
    explanation:
      'Quando você abre um site, seus dados não voam em linha reta: eles viajam em pacotes que passam por vários roteadores até o destino. Roteamento é a decisão de qual caminho cada pacote segue. Cada roteador olha o endereço de destino e decide o próximo salto.',
    inGame:
      'Você monta a rota clicando nos nós. O jogo soma a latência de cada enlace — igual a um roteador somando o custo de cada salto antes de encaminhar.',
    realLife:
      'É o que o protocolo BGP faz entre provedores e o que o OSPF faz dentro de uma empresa: tabelas de rotas que dizem "para chegar lá, passe por aqui".',
  },
  {
    id: 'latencia',
    title: 'Latência',
    short: 'O tempo que o pacote leva para chegar.',
    explanation:
      'Latência é o atraso entre enviar e receber — medido em milissegundos (ms). Ela vem da distância, do meio físico (fibra, rádio, cabo) e das filas em cada equipamento. Menos saltos nem sempre significam menos latência: um salto pode estar congestionado.',
    inGame:
      'Cada enlace mostra sua latência em ms. A rota vencedora é a de menor soma — e às vezes ela tem mais saltos que a rota mais curta no mapa.',
    realLife:
      'É o "ping" que você vê num jogo online ou numa chamada de vídeo: 20 ms é ótimo, 300 ms trava tudo. Operadoras e data centers brigam por cada milissegundo.',
  },
  {
    id: 'no-comprometido',
    title: 'Nó comprometido',
    short: 'Um equipamento que o atacante controla.',
    explanation:
      'Um nó comprometido é um roteador, servidor ou computador invadido: quem o controla pode ler, copiar ou alterar o que passa por ele — é o chamado ataque "homem no meio". Por isso redes sérias monitoram equipamentos e tiram os suspeitos de circulação.',
    inGame:
      'Nós vermelhos com caveira são invadidos: qualquer rota que passe por eles é recusada. O atalho por eles é sempre o mais barato — e sempre uma armadilha.',
    realLife:
      'É o motivo de existir monitoramento de rede e de se trocar senha e firmware de roteador: um equipamento invadido na sua casa espiona tudo o que passa por ele.',
  },
  {
    id: 'firewall',
    title: 'Firewall',
    short: 'O porteiro que inspeciona cada pacote.',
    explanation:
      'Firewall é o equipamento (ou programa) que decide o que entra e o que sai de uma rede, seguindo regras: bloqueia portas, endereços e tipos de tráfego suspeitos e deixa passar o legítimo. Inspecionar leva tempo — segurança tem custo, e o custo aparece como latência.',
    inGame:
      'Atravessar um firewall soma 15 ms à rota. Às vezes é o único corredor seguro — e aí o custo vale a pena.',
    realLife:
      'Toda empresa tem firewall na borda da rede, e o seu roteador de casa tem um embutido. Regra mal feita bloqueia o trabalho; regra frouxa deixa o atacante entrar.',
  },
  {
    id: 'dns',
    title: 'DNS',
    short: 'A lista telefônica da internet.',
    explanation:
      'DNS (Sistema de Nomes de Domínio) traduz nomes que a gente lembra — como exemplo.com — em endereços IP que os computadores usam. Sem ele, você teria que decorar números. O resultado da consulta fica guardado em cache por um tempo, e a próxima vez é instantânea.',
    inGame:
      'Passar pelo DNS dá 10 ms de economia: é o cache funcionando — o nome já foi resolvido uma vez e não precisa consultar de novo.',
    realLife:
      'Quando um site "não abre", às vezes o problema é o DNS: o nome não resolveu. É também por isso que existe DNS falso em ataque: ele manda você para o site do golpista.',
  },
  {
    id: 'ttl',
    title: 'TTL — tempo de vida',
    short: 'O contador que impede o pacote de andar em círculos para sempre.',
    explanation:
      'TTL (Time To Live) é um contador dentro de cada pacote: cada roteador diminui 1 ao encaminhar. Quando chega a zero, o pacote é descartado. Sem isso, um pacote com rota errada ficaria circulando na rede para sempre.',
    inGame:
      'Alguns níveis têm TTL: o número máximo de saltos. Passe dele e o pacote "morre" antes de chegar.',
    realLife:
      'É o TTL que faz o comando "traceroute" funcionar: ele manda pacotes com TTL 1, 2, 3... e descobre cada roteador do caminho pelo aviso de "pacote descartado".',
  },
  {
    id: 'bgp',
    title: 'BGP — o acordo entre provedores',
    short: 'Como as redes combinam o caminho entre si.',
    explanation:
      'BGP (Border Gateway Protocol) é o protocolo que faz a internet funcionar como uma rede só: cada provedor anuncia quais endereços alcança, e os vizinhos escolhem rotas por política — nem sempre a mais curta, às vezes a mais barata ou a de um parceiro confiável. Um anúncio errado no BGP já tirou países inteiros do ar.',
    inGame:
      'No nível dos dois provedores, o caminho mais barato no primeiro salto é o mais caro no total. O BGP escolhe por política — você também precisa.',
    realLife:
      'Quando um grande serviço "cai no mundo inteiro", muitas vezes a causa é um anúncio BGP errado: os pacotes passam a ir para o lugar errado.',
  },
  {
    id: 'redundancia',
    title: 'Redundância',
    short: 'Ter outro caminho quando um falha.',
    explanation:
      'Redundância é ter mais de um caminho, mais de um equipamento, mais de um link — para que a falha de um só não derrube o serviço. É o princípio por trás de "alta disponibilidade": nada que seja único pode ser essencial.',
    inGame:
      'Na malha, há vários caminhos até o destino. Se o centro está comprometido, a redundância é o que salva: desvie por cima ou por baixo.',
    realLife:
      'Data centers têm dois links de internet, dois roteadores, duas fontes de energia. Quando um cai, o outro assume — e ninguém percebe.',
  },
  {
    id: 'congestionamento',
    title: 'Congestionamento',
    short: 'Quando o enlace está cheio, todo mundo espera.',
    explanation:
      'Enlace congestionado é enlace com mais pacotes querendo passar do que ele aguenta: os pacotes entram numa fila e a latência dispara. É o mesmo efeito de um engarrafamento — a rua existe, mas ninguém anda.',
    inGame:
      'O enlace do norte marca 40 ms: está congestionado. O desvio pelo sul tem mais saltos, mas chega antes.',
    realLife:
      'É por isso que a internet "fica lenta" à noite no seu bairro: muita gente usando o mesmo enlace ao mesmo tempo. Operadoras dimensionam enlaces para o pico.',
  },
];

export function conceptById(id: string): Concept | undefined {
  return CONCEPTS.find((c) => c.id === id);
}
