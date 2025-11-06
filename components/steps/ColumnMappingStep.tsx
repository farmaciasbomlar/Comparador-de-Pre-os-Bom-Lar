import React, { useState, useEffect, useMemo } from 'react';
import { UploadedFile, ColumnMapping } from '../../types';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/Card';
import { AlertTriangle, Info } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface ColumnMappingStepProps {
  files: UploadedFile[];
  onComplete: (files: UploadedFile[]) => void;
}

const MappingFieldCard: React.FC<{
    file: UploadedFile;
    field: keyof ColumnMapping;
    title: string;
    onMappingChange: (fileId: string, field: keyof ColumnMapping, index: number) => void;
    colorClass: string;
}> = ({ file, field, title, onMappingChange, colorClass }) => {
    
    const selectedIndex = file.mapping[field];
    const columns = file.parsedData?.headers || [];

    return (
        <Card className="flex flex-col">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle className={`text-base font-bold flex items-center gap-2 ${colorClass}`}>
                        {title}
                    </CardTitle>
                    <span className="text-xs font-semibold text-muted-foreground">Obrigatório</span>
                </div>
                <CardDescription className="text-xs h-4">
                    {selectedIndex !== undefined ? `Coluna selecionada` : 'Nenhuma coluna selecionada'}
                </CardDescription>
            </CardHeader>
            <CardContent className="flex-grow flex flex-col">
                <div className="text-sm font-semibold text-muted-foreground mb-2">ESCOLHA A COLUNA:</div>
                <div className="flex-grow border rounded-md max-h-48 overflow-y-auto">
                    {columns.map(col => (
                        <div
                            key={col.index}
                            onClick={() => onMappingChange(file.id, field, col.index)}
                            className={`flex items-center gap-3 p-2 cursor-pointer hover:bg-muted transition-colors border-l-4 ${selectedIndex === col.index ? `${colorClass} bg-primary/10 font-semibold border-current` : 'border-transparent'}`}
                        >
                            <span className="text-xs text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded-sm">{col.index + 1}</span>
                            <span className="flex-grow truncate" title={`${col.name} > ${col.sample[0] || ''}`}>{col.name}</span>
                        </div>
                    ))}
                </div>
                <div className="mt-4 text-sm">
                    <h4 className="font-semibold mb-2 text-muted-foreground text-xs">PREVIEW DOS DADOS:</h4>
                    {selectedIndex !== undefined && columns[selectedIndex] ? (
                        <div className="text-xs text-muted-foreground space-y-1 bg-muted/50 p-2 rounded-md">
                            {columns[selectedIndex].sample.slice(0, 3).map((s, i) => (
                                <p key={i} className="truncate" title={s}>• {s || 'vazio'}</p>
                            ))}
                            {columns[selectedIndex].sample.length === 0 && <p className="truncate">• (sem dados de amostra)</p>}
                        </div>
                    ) : (
                        <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md h-[58px] flex items-center">
                            <p>Selecione uma coluna para ver a amostra.</p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

export const ColumnMappingStep: React.FC<ColumnMappingStepProps> = ({ files, onComplete }) => {
  const [mappedFiles, setMappedFiles] = useState<UploadedFile[]>([]);

  useEffect(() => {
    setMappedFiles(files);
  }, [files]);

  const handleMappingChange = (fileId: string, field: keyof ColumnMapping, value: number) => {
    setMappedFiles(prev =>
      prev.map(f =>
        f.id === fileId ? { ...f, mapping: { ...f.mapping, [field]: value } } : f
      )
    );
  };

  const isMappingComplete = (file: UploadedFile) => {
      if (file.status !== 'parsed') return true;
      const { ean, descricao, preco } = file.mapping;
      return ean !== undefined && descricao !== undefined && preco !== undefined;
  };
  
  const allMappingsComplete = mappedFiles.every(isMappingComplete);
  
  const getMappingInfoForColumn = (mapping: ColumnMapping, index: number) => {
    if (mapping.ean === index) return { type: 'EAN', colorClass: 'text-primary' };
    if (mapping.descricao === index) return { type: 'DESCRIÇÃO', colorClass: 'text-accent' };
    if (mapping.preco === index) return { type: 'PREÇO', colorClass: 'text-sky-500' };
    return null;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
        <div className="space-y-8">
            {mappedFiles.map(file => (
                <Card key={file.id} className="overflow-hidden">
                    <CardHeader>
                        <CardTitle className="truncate" title={file.file.name}>{file.file.name}</CardTitle>
                        <CardDescription>Distribuidora: {file.distribuidora}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {file.status === 'parsed' && file.parsedData && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                    <MappingFieldCard file={file} field="ean" title="EAN/Código" onMappingChange={handleMappingChange} colorClass="text-primary"/>
                                    <MappingFieldCard file={file} field="descricao" title="Descrição do Produto" onMappingChange={handleMappingChange} colorClass="text-accent"/>
                                    <MappingFieldCard file={file} field="preco" title="Preço Final" onMappingChange={handleMappingChange} colorClass="text-sky-500"/>
                                </div>

                                <div>
                                    <h3 className="text-base font-semibold mb-2 flex items-center gap-2">
                                        <Info className="h-5 w-5 text-muted-foreground"/>
                                        Prévia da Planilha
                                    </h3>
                                    <div className="overflow-x-auto border rounded-lg max-h-96">
                                        <table className="w-full text-sm">
                                            <thead className="sticky top-0 bg-background z-10">
                                                <tr className="border-b">
                                                    {file.parsedData.headers.map(header => {
                                                        const mappingInfo = getMappingInfoForColumn(file.mapping, header.index);
                                                        return (
                                                            <th key={header.index} className={`p-2 text-left font-bold transition-colors whitespace-nowrap ${mappingInfo ? `${mappingInfo.colorClass} bg-primary/10` : 'text-foreground bg-muted/50'}`}>
                                                                <div className="flex items-center gap-2">
                                                                    <span>{header.name}</span>
                                                                    {mappingInfo && <Badge className={`${mappingInfo.colorClass === 'text-primary' ? 'bg-primary' : mappingInfo.colorClass === 'text-accent' ? 'bg-accent' : 'bg-sky-500' } text-white`}>{mappingInfo.type}</Badge>}
                                                                </div>
                                                            </th>
                                                        )
                                                    })}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {file.parsedData.rows.slice(0, 10).map((row, rowIndex) => (
                                                    <tr key={rowIndex} className="border-b last:border-b-0 hover:bg-muted/50">
                                                         {file.parsedData.headers.map((header, cellIndex) => {
                                                            const mappingInfo = getMappingInfoForColumn(file.mapping, header.index);
                                                            return (
                                                                <td key={cellIndex} className={`p-2 border-r last:border-r-0 whitespace-nowrap transition-colors text-foreground ${mappingInfo ? 'bg-primary/5' : ''}`}>
                                                                    {row[cellIndex] ?? ''}
                                                                </td>
                                                            );
                                                         })}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    {file.parsedData.rows.length > 10 && <p className="text-xs text-muted-foreground mt-2">Mostrando as primeiras 10 linhas de dados.</p>}
                                </div>
                                {!isMappingComplete(file) && (
                                   <p className="text-sm text-accent font-semibold text-center p-2 bg-accent/10 rounded-md">
                                       Por favor, mapeie as colunas EAN, Descrição e Preço para este arquivo.
                                   </p>
                                )}
                            </div>
                        )}
                        {file.status === 'error' && (
                            <div className="flex items-center gap-2 text-destructive p-4 bg-destructive/10 rounded-md">
                                <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                                <span><strong>Erro ao processar o arquivo:</strong> {file.error}</span>
                            </div>
                        )}
                        
                    </CardContent>
                </Card>
            ))}
        </div>
        <div className="flex justify-end mt-6">
            <Button onClick={() => onComplete(mappedFiles)} disabled={!allMappingsComplete} size="lg">
                Consolidar Dados e Comparar Preços
            </Button>
      </div>
    </div>
  );
};