import React, { useState, useMemo } from 'react';
import { ProductData, Distribuidora } from '../../types';
import { Button } from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { exportToXLSX, exportPurchaseOrderToXLSX } from '../../utils/excelExporter';
import { Download, RotateCcw, Search, Box, DollarSign, ArrowDownUp, ShoppingCart } from 'lucide-react';
import { Badge } from '../ui/Badge';

interface PriceComparisonStepProps {
  products: ProductData[];
  onReset: () => void;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
    <Card className="flex-1">
        <CardContent className="p-6 flex flex-col items-center justify-center text-center">
            <div className={`p-3 rounded-lg mb-4`} style={{ backgroundColor: `${color}1A`}}>
                 {React.cloneElement(icon as React.ReactElement, { style: { color } })}
            </div>
            <p className="text-sm text-muted-foreground mb-1">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
        </CardContent>
    </Card>
);

const COMPANIES = [
  { id: 'BH1', label: 'BEN HUR J OLIVEIRA E CIA LTDA 1 - 01.741.616/0002-67', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA 1', cnpj: '01.741.616/0002-67', empresaColumn: 'BEN HUR J OLIVEIRA E CIA LTDA 1' },
  { id: 'BH2', label: 'BEN HUR J OLIVEIRA E CIA LTDA 2 - 01.741.616/0001-86', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA 2', cnpj: '01.741.616/0001-86', empresaColumn: 'BEN HUR J OLIVEIRA E CIA LTDA 2' },
  { id: 'BH3', label: 'BEN HUR J OLIVEIRA E CIA LTDA 3 - 01.741.616/0005-00', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA 3', cnpj: '01.741.616/0005-00', empresaColumn: 'BEN HUR J OLIVEIRA E CIA LTDA 3' },
  { id: 'BH4', label: 'BEN HUR J OLIVEIRA E CIA LTDA 4 - 01.741.616/0004-29', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA 4', cnpj: '01.741.616/0004-29', empresaColumn: 'BEN HUR J OLIVEIRA E CIA LTDA 4' },
  { id: 'BH6', label: 'BEN HUR J OLIVEIRA E CIA LTDA 6 - 01.741.616/0006-90', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA 6', cnpj: '01.741.616/0006-90', empresaColumn: 'BEN HUR J OLIVEIRA E CIA LTDA 6' },
  { id: 'CD', label: 'CD - 01.741.616/0001-86', headerName: 'BEN HUR J OLIVEIRA E CIA LTDA', cnpj: '01.741.616/0001-86', empresaColumn: 'CD' }
];

export const PriceComparisonStep: React.FC<PriceComparisonStepProps> = ({ products, onReset }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');

  const activeDistribuidoras = useMemo(() => {
    const distribuidoras = new Set<Distribuidora>();
    products.forEach(p => {
        Object.keys(p.precos).forEach(d => distribuidoras.add(d as Distribuidora));
    });
    return Array.from(distribuidoras).sort();
  }, [products]);


  const filteredProducts = useMemo(() => {
    if (!searchTerm) return products;
    const lowerCaseSearchTerm = searchTerm.toLowerCase();
    return products.filter(p =>
      p.ean.toLowerCase().includes(lowerCaseSearchTerm) ||
      p.descricao.toLowerCase().includes(lowerCaseSearchTerm)
    );
  }, [products, searchTerm]);
  
  const stats = useMemo(() => {
    const produtosCompativeis = products.filter(p => Object.keys(p.precos).length >= 2);
    let somaEconomias = 0;

    produtosCompativeis.forEach(produto => {
        const precos = Object.values(produto.precos).filter(p => p !== undefined && p !== null) as number[];
        if(precos.length < 2) return;
        const precoMaximo = Math.max(...precos);
        const precoMinimo = Math.min(...precos);
        somaEconomias += (precoMaximo - precoMinimo);
    });

    const economiaMedia = produtosCompativeis.length > 0
      ? somaEconomias / produtosCompativeis.length
      : 0;
      
    return {
        totalProdutos: products.length,
        totalDistribuidoras: activeDistribuidoras.length,
        economiaMedia: economiaMedia.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    };
  }, [products, activeDistribuidoras]);

  const handleExport = () => {
      exportToXLSX(filteredProducts, activeDistribuidoras);
  };
  
  const handleGeneratePurchaseOrder = () => {
    if (!selectedCompanyId) return;
    const companyInfo = COMPANIES.find(c => c.id === selectedCompanyId);
    if (!companyInfo) return;

    const productsByDistributor = filteredProducts.reduce((acc, product) => {
      const distributor = product.fornecedorIdeal;
      if (distributor) {
        if (!acc[distributor]) {
          acc[distributor] = [];
        }
        acc[distributor].push(product);
      }
      return acc;
    }, {} as Record<Distribuidora, ProductData[]>);

    for (const distributor in productsByDistributor) {
      const distributorProducts = productsByDistributor[distributor as Distribuidora];
      exportPurchaseOrderToXLSX(distributorProducts, distributor as Distribuidora, companyInfo);
    }

    setIsModalOpen(false);
    setSelectedCompanyId('');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
        <div>
            <h2 className="text-3xl font-bold tracking-tight">Resultados da Comparação</h2>
            <p className="text-muted-foreground">Análise consolidada de todos os fornecedores.</p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4">
            <StatCard title="Total de Produtos" value={stats.totalProdutos} icon={<Box className="h-6 w-6" />} color="#00b5ac" />
            <StatCard title="Distribuidoras" value={stats.totalDistribuidoras} icon={<DollarSign className="h-6 w-6" />} color="#00b5ac" />
            <StatCard title="Economia Média" value={stats.economiaMedia} icon={<ArrowDownUp className="h-6 w-6" />} color="#f36e21" />
        </div>

        <Card>
            <CardHeader className="flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                    <CardTitle>Tabela de Preços</CardTitle>
                    <CardDescription>Encontrados {filteredProducts.length} de {products.length} produtos. A célula verde indica o melhor preço.</CardDescription>
                </div>
                 <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button onClick={() => setIsModalOpen(true)}>
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Gerar Ordem de Compra
                    </Button>
                    <Button onClick={handleExport} variant="secondary">
                        <Download className="mr-2 h-4 w-4" />
                        Exportar Relatório
                    </Button>
                    <Button onClick={onReset} variant="outline">
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Nova Comparação
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                    type="text"
                    placeholder="Buscar por EAN ou Descrição..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-full md:w-2/5"
                    />
                </div>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr className="border-b">
                                <th className="p-3 text-left font-semibold text-foreground">EAN</th>
                                <th className="p-3 text-left font-semibold text-foreground">Descrição</th>
                                {activeDistribuidoras.map(d => (
                                    <th key={d} className="p-3 text-right font-semibold text-foreground">{d}</th>
                                ))}
                                <th className="p-3 text-right font-semibold text-primary">Melhor Preço</th>
                                <th className="p-3 text-center font-semibold text-primary">Fornecedor Ideal</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map(product => (
                            <tr key={product.ean} className="border-b last:border-b-0 hover:bg-muted/50">
                                <td className="p-3 font-mono text-foreground">{product.ean}</td>
                                <td className="p-3 text-foreground">{product.descricao}</td>
                                {activeDistribuidoras.map(d => {
                                    const price = product.precos[d as Distribuidora];
                                    const isBestPrice = price !== undefined && price === product.melhorPreco;
                                    return (
                                        <td key={d} className={`p-3 text-right font-mono transition-colors ${isBestPrice ? 'bg-primary/10 font-bold text-primary' : 'text-foreground'}`}>
                                            {price !== undefined ? price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'N/A'}
                                        </td>
                                    )
                                })}
                                <td className="p-3 text-right font-mono font-bold text-primary bg-primary/10">
                                    {product.melhorPreco !== undefined ? product.melhorPreco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'N/A'}
                                </td>
                                <td className="p-3 text-center">
                                    {product.fornecedorIdeal ? (
                                        <Badge variant="outline" className="font-semibold bg-primary/20 text-foreground border-primary/30">
                                           {product.fornecedorIdeal}
                                        </Badge>
                                    ) : 'N/A'}
                                </td>
                            </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {filteredProducts.length === 0 && (
                    <div className="text-center p-8 text-muted-foreground">
                        <p>{searchTerm ? 'Nenhum produto encontrado com os filtros atuais.' : 'Nenhum produto para exibir.'}</p>
                    </div>
                )}
            </CardContent>
        </Card>

        {isModalOpen && (
            <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" aria-modal="true">
                <Card className="w-full max-w-md animate-in fade-in-90 slide-in-from-bottom-10">
                    <CardHeader>
                        <CardTitle>Gerar Ordem de Compra</CardTitle>
                        <CardDescription>Selecione a empresa para gerar os pedidos. Será criado um arquivo Excel para cada fornecedor ideal.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                             <label htmlFor="company-select" className="text-sm font-medium">Empresa / CNPJ</label>
                             <Select
                                id="company-select"
                                value={selectedCompanyId}
                                onChange={e => setSelectedCompanyId(e.target.value)}
                             >
                                <option value="" disabled>Selecione uma opção</option>
                                {COMPANIES.map(company => (
                                    <option key={company.id} value={company.id}>{company.label}</option>
                                ))}
                             </Select>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end gap-2">
                         <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
                         <Button onClick={handleGeneratePurchaseOrder} disabled={!selectedCompanyId}>
                             Gerar Arquivos
                         </Button>
                    </CardFooter>
                </Card>
            </div>
        )}
    </div>
  );
};