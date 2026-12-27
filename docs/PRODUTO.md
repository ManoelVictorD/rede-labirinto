# Produto — Rede Labirinto

Rede Labirinto — puzzle de roteamento em pt-BR: conecte a origem ao destino desviando de nós comprometidos e aprenda conceitos reais de redes (roteamento, latência, DNS, firewall, BGP) jogando. 100% local, offline, sem conta.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas vigentes (passada de 27/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros. As oito práticas desta passada: feature toggles com ciclo de vida, árvore de oportunidade e solução com North Star, Kano, CD3, pré-mortem, mapeamento de suposições, mapa de impacto e teste de porta falsa.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| dica da rota ótima tracejada, custando pontos e uma estrela | liberação | mantenedor | remover se o modo Aprender passar a destravar sem custo de estrela | com dica e sem dica, a rota válida continua exigindo o clique nos nós |
| progresso local de estrelas e pontos no navegador | ops | mantenedor | sem remoção, é a memória do jogo revisada a cada formato | progresso gravado só local e recusado se adulterado |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): níveis concluídos com rota válida dentro do orçamento de latência e do TTL, e o cartão de conceito do nível lido ao concluir. Definição registrada sem telemetria coletada hoje; métrica como hipótese e instrumentação futura local, sem inventar dado.

Oportunidades a partir da dor real:
- roteamento, DNS e TTL são abstratos e ninguém vê o pacote andar
- simulador pesado em inglês exige instalação e conta
- conceito decorado sem custo de latência não vira intuição de rota
- nó comprometido no caminho é o erro que a teoria não faz sentir

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| puzzle de conectar origem a destino somando latência, com firewall, DNS, TTL e nó comprometido | adotada | o conceito é praticado no clique, em pt-BR e sem conta |
| aula em texto com os 9 conceitos | descartada | é o formato abstrato que já não ensina a ver |
| simulador de rede completo com configuração de equipamento | descartada | pesado para quem quer aprender jogando em minutos |

Hipótese e teste de suposição com limiar antes de construir: somar a latência de cada enlace faz a pessoa prever a rota boa antes de enviar. Teste: nível 1 com duas rotas possíveis; limiar hipotético de escolher a rota de 26 ms sem dica. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética com 10 itens, 2 por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| motor de rota ótima por enumeração exata, com bônus de DNS | obrigatória | rota ótima errada ensina o conceito errado |
| nó comprometido proibido na rota | obrigatória | passar pelo invadido é o erro que o jogo existe para evitar |
| 12 níveis com orçamento de latência, par de saltos e TTL | desempenho | quanto mais nível, mais conceito praticado junto |
| estrelas por rota ótima sem dica | desempenho | premia prever em vez de tentar até acertar |
| modo Aprender com no jogo e na vida real | atrativa | traduz o conceito para fora do mapa |
| cartão de conceito ao concluir o nível | atrativa | fecha a lição depois da prática |
| tema visual do mapa da rede | indiferente | não decide a rota; justificativa registrada |
| contador decorativo de pontos | indiferente | ajuda pouco além das estrelas; mantido só com custo baixo |
| conta para guardar progresso na nuvem | reversa | progresso sem necessidade de sair do navegador; recusada |
| pular o nível sem rota válida | reversa | conceito sem prática; recusado |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa própria deste repo, sem dado financeiro medido. Duração até resultado utilizável em semanas, também estimada. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão. Recalcular quando escopo ou prazo mudar.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas, estimativa) | CD3 |
|---|---:|---:|---:|
| nível novo de redundância com enlace que cai no meio | 13 | 2 | 6,5 |
| guia do professor para usar o jogo em aula de redes | 6 | 1 | 6 |
| conceito novo de anycast no modo Aprender com nível | 10,5 | 3 | 3,5 |
| revisão da rota enviada, salto a salto, no cartão final | 7 | 2 | 3,5 |
| desafio diário com mapa gerado e semente do dia | 8 | 4 | 2 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas escritas antes da discussão, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono da mitigação:

- Causa: jogador clica até acertar sem entender latência. Resposta: mitigação: estrelas só sem dica e cartão de conceito ao concluir; dono: mantenedor.
- Causa: bônus de DNS confunde a soma e parece erro do jogo. Resposta: mitigação: modo Aprender explica cache com no jogo e na vida real; dono: mantenedor.
- Causa: nível novo nasce sem rota ótima conferida. Resposta: sinal precoce: níveis como dados validados e motor exato em teste; decisão: nível só entra com ótimo provado; dono: mantenedor.
- Causa: progresso local adulterado infla estrela. Resposta: mitigação: validação na leitura do armazenamento local; dono: mantenedor.
- Causa: conceito do jogo é lido como regra de produção sem nuance. Resposta: mitigação: cartão separa no jogo de na vida real; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro pelo teste mais barato registrado; opinião sem observação conta como ausência de evidência. Decisão de perseverar, pivotar ou encerrar registrada com o resultado do teste.

| Suposição | Tipo | Importância | Evidência | Teste mais barato do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| estudante aprende roteamento vendo o pacote andar | desejabilidade | alta | baixa | nível 1 jogado sem ajuda e explicação da rota escolhida | perseverar se explicar o custo; reforçar o cartão se só clicar |
| pt-BR sem conta vence o simulador pesado em inglês | desejabilidade | alta | baixa | abrir o jogo e concluir o primeiro nível sem cadastro | perseverar leve; cortar atrito onde abandonar |
| enumeração exata aguenta o mapa maior do nível final | viabilidade | média | média | nível final resolvido em teste com tempo medido | perseverar exato; limitar o mapa se travar |
| dica com custo de estrela não vira muleta | desejabilidade | média | baixa | observar uso da dica nos primeiros níveis | perseverar com custo; ajustar o preço em pontos se abusar |
| nível novo entra como dado validado sem tocar o motor | factibilidade | média | média | adicionar nível de exemplo e rodar a suíte | perseverar se o ciclo for curto |
| progresso só local é entendido como privacidade | viabilidade | baixa | baixa | abrir o progresso e observar a reação ao aviso local | perseverar local; explicar melhor se gerar desconfiança |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: níveis concluídos com rota válida dentro do orçamento de latência e do TTL, e o cartão de conceito do nível lido ao concluir.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| estudante de redes | prevê a rota boa somando latência antes de enviar | nível de redundância com enlace que cai | o custo por salto vira intuição |
| professor de redes | usa o nível como prática depois da teoria | guia do professor para aula | o cartão de conceito fecha a aula |
| quem estuda para certificação | revisa DNS, firewall e TTL jogando | conceito novo com nível próprio | o modo Aprender traduz sem jargão |
| mantenedor | adiciona nível só com rota ótima provada | nível como dado validado | o ciclo nível mais prova é curto |

### Teste de porta falsa

Candidata ainda sem demanda provada: entrada para desafio diário com mapa do dia. Ponto de entrada real no lugar onde a necessidade aparece, sugerindo disponibilidade sem cobrar por algo inexistente. Fonte: Testing Business Ideas, seção 2.5 Fake Door.

- Hipótese declarada antes da exposição: quem concluiu os 12 níveis quer uma rota nova por dia.
- Limiar de decisão definido antes da exposição: limiar definido antes da exposição: construir só se os pedidos de aviso superarem os cliques sem pedido na janela registrada, com expostos, cliques e pedidos anotados antes da decisão.
- Registro do resultado e retirada do artefato: registro: hipótese, limiar e contagens anotados nesta seção ao fim da janela; sem exposição feita até 27/12/2026, nenhum número é afirmado. Clique leva a aviso honesto de que ainda não existe, sem conta e sem coletar progresso. Retirada: a porta sai ao fim da janela, construído ou não o desafio.
