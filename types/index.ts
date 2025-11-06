
export const DISTRIBUIDORAS = ['GAM', 'SC', 'ANB', 'PROFARMA', 'NILO TOZZO'] as const;
export type Distribuidora = typeof DISTRIBUIDORAS[number];

export interface ProductData {
  ean: string;
  descricao: string;
  precos: Partial<Record<Distribuidora, number>>;
  melhorPreco?: number;
  fornecedorIdeal?: Distribuidora;
}

export interface ParsedColumn {
  index: number;
  name: string;
  sample: string[];
}

export interface ColumnMapping {
  ean?: number;
  descricao?: number;
  preco?: number;
}

export interface UploadedFile {
    id: string;
    file: File;
    distribuidora: Distribuidora;
    status: 'pending' | 'parsing' | 'parsed' | 'error';
    parsedData?: {
        headers: ParsedColumn[];
        rows: string[][];
    };
    error?: string;
    mapping: ColumnMapping;
}
