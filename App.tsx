
import React, { useState, useCallback, useMemo } from 'react';
import { useAuth } from './hooks/useAuth';
import { LoginScreen } from './components/LoginScreen';
import { UploadedFile, ProductData, Distribuidora } from './types';
import { parseFile } from './services/fileParser';
import { KEYWORD_MAPPINGS } from './constants';
import { FileUploadStep } from './components/steps/FileUploadStep';
import { ColumnMappingStep } from './components/steps/ColumnMappingStep';
import { PriceComparisonStep } from './components/steps/PriceComparisonStep';
import { Spinner } from './components/ui/Spinner';
// FIX: Imported Button component to resolve 'Cannot find name' errors.
import { Button } from './components/ui/Button';
import { Gem, LogOut, ArrowLeft } from 'lucide-react';

type AppStep = 'upload' | 'mapping' | 'comparison';

export default function App() {
    const { isAuthenticated, isLoading, login, logout } = useAuth();
    const [step, setStep] = useState<AppStep>('upload');
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [processedProducts, setProcessedProducts] = useState<ProductData[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [processingMessage, setProcessingMessage] = useState('');

    const handleFileUploads = useCallback(async (uploadedFiles: UploadedFile[]) => {
        setFiles(uploadedFiles);
        setIsProcessing(true);
        setProcessingMessage('Processando arquivos...');

        const processedFiles = await Promise.all(
            uploadedFiles.map(async (uf) => {
                try {
                    setProcessingMessage(`Analisando ${uf.file.name}...`);
                    const parsedData = await parseFile(uf.file);
                    
                    // Auto-mapping logic
                    const autoMapping: { [key: string]: number } = {};
                    parsedData.headers.forEach(header => {
                        const headerName = header.name.toLowerCase().trim();
                        for (const key in KEYWORD_MAPPINGS) {
                            if (KEYWORD_MAPPINGS[key as keyof typeof KEYWORD_MAPPINGS].some(kw => headerName.includes(kw))) {
                                if (!autoMapping[key]) {
                                    autoMapping[key] = header.index;
                                }
                            }
                        }
                    });

                    return { 
                        ...uf, 
                        status: 'parsed' as const, 
                        parsedData,
                        mapping: { ean: autoMapping.ean, descricao: autoMapping.descricao, preco: autoMapping.preco }
                    };
                } catch (error) {
                    console.error('Error parsing file:', uf.file.name, error);
                    return { ...uf, status: 'error' as const, error: (error as Error).message };
                }
            })
        );

        setFiles(processedFiles);
        setIsProcessing(false);
        setStep('mapping');
    }, []);

    const handleMappingComplete = useCallback((mappedFiles: UploadedFile[]) => {
        setIsProcessing(true);
        setProcessingMessage('Consolidando dados...');
        setFiles(mappedFiles);

        const produtosPorEan = new Map<string, ProductData>();

        mappedFiles.forEach(file => {
            if (file.status === 'parsed' && file.parsedData) {
                const { ean, descricao, preco } = file.mapping;
                if (ean === undefined || descricao === undefined || preco === undefined) return;

                file.parsedData.rows.forEach(row => {
                    const eanValue = row[ean]?.toString().trim();
                    if (!eanValue) return;

                    const descricaoValue = row[descricao]?.toString() || 'N/A';
                    const precoStr = row[preco]?.toString().replace(',', '.') || '0';
                    const precoValue = parseFloat(precoStr);

                    if (isNaN(precoValue)) return;
                    
                    if (!produtosPorEan.has(eanValue)) {
                        produtosPorEan.set(eanValue, {
                            ean: eanValue,
                            descricao: descricaoValue,
                            precos: {}
                        });
                    }
                    
                    const produto = produtosPorEan.get(eanValue)!;
                    // Keep the longest description
                    if(descricaoValue.length > produto.descricao.length) {
                        produto.descricao = descricaoValue;
                    }
                    produto.precos[file.distribuidora] = precoValue;
                });
            }
        });

        produtosPorEan.forEach(produto => {
            const precos = Object.entries(produto.precos).filter(([, p]) => p !== undefined && p !== null) as [Distribuidora, number][];
            if (precos.length > 0) {
                const [fornecedor, menor] = precos.reduce((min, curr) => 
                    curr[1] < min[1] ? curr : min
                );
                produto.melhorPreco = menor;
                produto.fornecedorIdeal = fornecedor;
            }
        });

        setProcessedProducts(Array.from(produtosPorEan.values()));
        setIsProcessing(false);
        setStep('comparison');
    }, []);

    const reset = () => {
        setStep('upload');
        setFiles([]);
        setProcessedProducts([]);
    };
    
    const handleBack = () => {
        if (step === 'comparison') setStep('mapping');
        else if (step === 'mapping') setStep('upload');
    };

    const headerTitle = useMemo(() => {
        switch (step) {
            case 'upload': return 'Etapa 1: Upload de Arquivos';
            case 'mapping': return 'Etapa 2: Mapeamento de Colunas';
            case 'comparison': return 'Etapa 3: Comparação de Preços';
            default: return 'Comparador de Preços';
        }
    }, [step]);


    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <Spinner className="w-12 h-12" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <LoginScreen onLogin={login} />;
    }

    if (isProcessing) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-gray-700">
                <Spinner className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium">{processingMessage}</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen w-full bg-gradient-to-br from-background via-background to-primary/5 text-foreground">
            <header className="sticky top-0 z-10 flex items-center justify-between p-4 bg-background/80 backdrop-blur-sm border-b">
                <div className="flex items-center gap-4">
                     {step !== 'upload' && (
                        <Button variant="ghost" size="icon" onClick={handleBack}>
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    )}
                    <Gem className="h-8 w-8 text-primary" />
                    <div>
                        <h1 className="text-xl font-bold">Price Comparator Pro</h1>
                        <p className="text-sm text-muted-foreground">{headerTitle}</p>
                    </div>
                </div>
                <Button variant="ghost" onClick={logout}>
                    Sair
                    <LogOut className="ml-2 h-4 w-4" />
                </Button>
            </header>
            <main className="p-4 md:p-8">
                {step === 'upload' && <FileUploadStep onProcess={handleFileUploads} />}
                {step === 'mapping' && <ColumnMappingStep files={files} onComplete={handleMappingComplete} />}
                {step === 'comparison' && <PriceComparisonStep products={processedProducts} onReset={reset} />}
            </main>
        </div>
    );
}
