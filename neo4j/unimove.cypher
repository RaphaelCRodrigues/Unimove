// ==========================================
// 1. CRIAÇÃO DOS VÉRTICES (NÓS)
// ==========================================
CREATE (l1:Linha {
  nome: "Linha 1 - Santa Mônica / Educa",
  origem: "Campus Santa Mônica",
  destino: "Campus Educa",
  ativa: true
})
CREATE (l2:Linha {
  nome: "Linha 2 - Santa Mônica / Umuarama",
  origem: "Campus Santa Mônica",
  destino: "Campus Umuarama",
  ativa: true
})

CREATE (v1:Veiculo {
  placa: "ABC1D23",
  modelo: "Volare W9",
  capacidade: 45,
  estadoOperacional: "Operacional"
})
CREATE (v2:Veiculo {
  placa: "MNO1P23",
  modelo: "Marcopolo Torino",
  capacidade: 40,
  estadoOperacional: "Operacional"
})
CREATE (v3:Veiculo {
  placa: "IJK7L89",
  modelo: "Marcopolo Torino",
  capacidade: 42,
  estadoOperacional: "Manutenção"
})

CREATE (o1:Ocorrencia {
  tipo: "Atraso",
  descricao: "Lentidão no trajeto no horário de pico",
  status: "Aberta"
})
CREATE (o2:Ocorrencia {
  tipo: "Lotado",
  descricao: "Capacidade máxima atingida no embarque",
  status: "Em análise"
})
CREATE (o3:Ocorrencia {
  tipo: "Avaria",
  descricao: "Falha elétrica leve em revisão",
  status: "Resolvida"
})

// ==========================================
// 2. CRIAÇÃO DOS RELACIONAMENTOS (ARESTAS)
// ==========================================
CREATE (v1)-[:ATENDE {turno: "Manhã/Noite"}]->(l1)
CREATE (v2)-[:ATENDE {turno: "Tarde/Noite"}]->(l1)
CREATE (v3)-[:ATENDE {turno: "Manhã/Tarde"}]->(l2)

CREATE (v1)-[:REGISTROU]->(o1)
CREATE (o1)-[:NA_LINHA]->(l1)

CREATE (v2)-[:REGISTROU]->(o2)
CREATE (o2)-[:NA_LINHA]->(l1)

CREATE (v3)-[:REGISTROU]->(o3)
CREATE (o3)-[:NA_LINHA]->(l2);