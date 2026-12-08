// ==========================================
// 1. Centralidade de Grau (linhas mais críticas por volume de conexões)
// ==========================================
MATCH (l:Linha)
OPTIONAL MATCH (v:Veiculo)-[:ATENDE]->(l)
OPTIONAL MATCH (o:Ocorrencia)-[:NA_LINHA]->(l)
WITH l,
count(DISTINCT v) AS totalVeiculos,
count(DISTINCT o) AS totalOcorrencias
RETURN l.nome AS linha,
totalVeiculos,
totalOcorrencias,
(totalVeiculos + totalOcorrencias) AS centralidadeGrau
ORDER BY centralidadeGrau DESC, totalOcorrencias DESC;

// ==========================================
// 2. Centralidade de Grau (linhas mais críticas por volume de conexões)
// ==========================================
MATCH (l:Linha)<-[:NA_LINHA]-(o:Ocorrencia)
WHERE o.tipo IN ["Lotado", "Atraso"]
WITH DISTINCT l
MATCH (v:Veiculo {estadoOperacional: "Operacional"})
WHERE NOT (v)-[:ATENDE]->(l)
RETURN l.nome AS linhaComDemanda,
v.placa AS veiculoRecomendado,
v.modelo AS modelo,
v.capacidade AS capacidade
ORDER BY v.capacidade DESC;