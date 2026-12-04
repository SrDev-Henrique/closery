// Os textos do mundo inventado: ocorrências, recados para o próximo turno, observações, motivos e comentários.
// Tudo escrito para a demo, sem nome de gente, sem número de voo ou de matrícula e sem trecho da planilha original.

/** Ocorrências do turno, por setor (a passagem sorteia uma pelo índice do turno). */
export const OCCURRENCES: Readonly<Record<string, readonly string[]>> = {
  uld: [
    "Turno tranquilo. As ULDs do voo da manhã saíram montadas e conferidas, sem pendência.",
    "Uma rede rasgou na desmontagem; ficou separada e identificada para descarte.",
    "Chuva forte no meio do turno: a montagem na rampa parou por cerca de 30 minutos por segurança.",
    "Faltou stretch na bancada 2 até a reposição chegar; trabalhamos com o que sobrou na bancada 1.",
    "Duas ULDs chegaram com a base empenada e foram separadas para a manutenção.",
    "Fila grande de ULDs vazias na posição 4. Liberamos metade para o próximo voo.",
    "Cinta rompida na montagem de uma ULD; trocada na hora, sem atraso no voo.",
    "Inventário de lacres feito no começo do turno. A contagem bateu com o sistema.",
    "Atraso de 20 minutos na entrega das ULDs da doca por causa de um equipamento parado.",
    "Voo extra no fim do turno: montamos três ULDs a mais e usamos parte do estoque de stretch.",
  ],
  doca: [
    "Recebimento dentro do normal. Todos os volumes conferidos na entrada e liberados para a esteira.",
    "Três volumes chegaram com a embalagem amassada; fotografados e informados ao supervisor.",
    "Esteira 2 parada por 40 minutos para ajuste. Os volumes foram direcionados para a esteira 3.",
    "Faltou etiqueta de volume no meio do turno; a reposição veio do armazém em seguida.",
    "Caminhão atrasado: o descarregamento começou depois do horário combinado e terminou no limite.",
    "Dois paletes trocados por estarem com a base quebrada. Os danificados ficaram na área de descarte.",
    "Conferência de importação sem divergência. Documentação entregue no balcão.",
    "Movimento baixo na primeira metade do turno e pico no final, com duas docas ao mesmo tempo.",
    "Um volume ficou retido para inspeção. Está identificado e guardado na área reservada.",
    "Limpeza da doca 3 feita no meio do turno, sem impacto na operação.",
  ],
  patio: [
    "Pátio sem ocorrência. Equipamentos conferidos na saída e no retorno de cada rodada.",
    "Um trator ficou parado por falha na partida e foi levado para a oficina.",
    "Vento forte no fim da tarde: a movimentação de carrinhos foi reduzida por segurança.",
    "Dois calços danificados foram substituídos e os antigos descartados.",
    "Rebocador em manutenção preventiva; trabalhamos com os outros dois.",
    "Área de lavagem interditada por 1 hora por causa de um vazamento já corrigido.",
    "Troca de cabo de reboque no meio do turno, sem atraso nas operações.",
    "Movimento intenso entre 15h e 17h, com todos os carrinhos em uso.",
    "Sinalização do pátio refeita em dois pontos. Cones recolhidos no fim do turno.",
    "Contagem de calços e cabos feita no início do turno, tudo conforme o esperado.",
  ],
};

/** Recados "fica para o próximo turno", por setor. */
export const NEXT_SHIFT: Readonly<Record<string, readonly string[]>> = {
  uld: [
    "Conferir as ULDs aguardando na posição 4 antes do fechamento do voo.",
    "Repor stretch na bancada 2 logo no começo do turno.",
    "Duas ULDs com a base empenada seguem separadas; aguardar a avaliação da manutenção.",
    "Pedir lacres ao armazém, o estoque está no limite.",
    "Nada pendente. Bancadas limpas e ULDs liberadas.",
    "Finalizar a montagem das duas ULDs do voo extra.",
    "Conferir a capa plástica rasgada separada na posição 6.",
    "Levar as redes descartadas para a área de resíduos.",
  ],
  doca: [
    "Terminar o descarregamento do segundo caminhão, falta cerca de um terço.",
    "Repor etiquetas de volume na esteira 3.",
    "Acompanhar o volume retido para inspeção e avisar o supervisor quando liberar.",
    "Esteira 2 volta a operar depois do ajuste; testar no começo do turno.",
    "Nada pendente. Docas livres e documentação entregue.",
    "Separar os paletes danificados para o descarte da manhã.",
    "Conferir a carga de importação que chega no começo do turno.",
    "Pedir filme plástico, só restam poucos rolos.",
  ],
  patio: [
    "Acompanhar o trator na oficina e avisar quando voltar.",
    "Recolher os cones da área de lavagem assim que ela for liberada.",
    "Repor calços no posto da posição 12.",
    "Nada pendente. Equipamentos recolhidos e pátio limpo.",
    "Conferir o rebocador que passou pela manutenção preventiva.",
    "Pedir sacos de areia para a área de lavagem.",
    "Trocar o cabo de reboque reserva, já separado na bancada.",
    "Verificar a sinalização refeita depois da chuva.",
  ],
};

/** Observação de um item de controle com contagem acima de zero. */
export const ITEM_NOTES: readonly string[] = [
  "Uma com furo grande, separada para descarte",
  "Reposta pelo armazém no meio do turno",
  "Duas já estavam danificadas no recebimento",
  "Contagem conferida com o turno anterior",
  "Identificadas e guardadas na área reservada",
  "Trocadas na hora, sem impacto no voo",
];

/** Observação do recebimento (a pessoa que confirma). */
export const CONFIRMATION_NOTES: readonly string[] = [
  "Conferido com o turno anterior.",
  "Contagem bate com o que está na bancada.",
  "Recebido. Cuido do que ficou pendente.",
  "Tudo certo, sem divergência.",
  "Recebido, vou acompanhar o item danificado.",
];

/** O que uma correção acrescenta a um texto de ocorrências ou de recado. */
export const CORRECTION_ADDENDUMS: readonly string[] = [
  "Parada total de 40 minutos.",
  "Informado ao supervisor do turno.",
  "Responsável pela conferência: equipe da doca.",
  "Prazo combinado: até o fim do próximo turno.",
];

/**
 * Motivos de correção do administrador, na ordem das variantes de `applyCorrection` (handovers.ts): quantidade,
 * observação, ocorrências, recado, quantidade com observação e duas quantidades.
 */
export const CORRECTION_REASONS: readonly string[] = [
  "Contagem refeita com a doca",
  "Observação do item estava incompleta",
  "Faltou registrar o tempo de parada",
  "Texto sem a informação do supervisor",
  "Quantidade digitada errada na entrega",
  "Divergência encontrada na conferência do dia seguinte",
];
