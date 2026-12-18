# Arquitetura — Rede Labirinto

## C4 nível 1 — contexto
Rede Labirinto — puzzle de roteamento em pt-BR: conecte a origem ao destino desviando de nós comprometidos e aprenda conceitos reais de redes (roteamento, latência, DNS, firewall, BGP) jogando. 100% local, offline, sem conta. atende a persona de `docs/PRODUTO.md`. Fronteiras:
usuário/navegador ou cliente da API de um lado; este repositório do
outro; serviços externos só os declarados no README, nenhum implícito.

## C4 nível 2 — contêineres
- Interface/serviço deste repositório (código-fonte na raiz/`src/`).
- Testes automatizados no CI como contêiner de verificação.
- Release fechada (tag SemVer → SBOM + atestação) como entrega.

## Regras (fitness)
Núcleo de regra puro e testável; borda (UI/rede/disco) depende do
núcleo. Timeout e erro genérico em toda chamada externa; idempotência
onde há escrita repetível. Decisões novas viram ADR em `docs/adr/`.
