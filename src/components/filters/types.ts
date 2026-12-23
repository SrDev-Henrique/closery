import type { SectorColor } from "@/features/sectors/colors";

/** Uma opção de filtro (chip, pílula ou linha da lista): o valor que vai à URL e o rótulo que a pessoa lê. */
export type FilterOption = {
  value: string;
  label: string;
  // Bolinha na cor do setor antes do rótulo (o campo Setor da nova solicitação).
  color?: SectorColor;
};
