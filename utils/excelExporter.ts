import XLSX from 'xlsx-js-style';
import { ProductData, Distribuidora } from '../types';

export function exportToXLSX(products: ProductData[], distribuidoras: Distribuidora[]) {
  // Cabeçalhos
  const headers = ['EAN', 'DESCRIÇÃO', ...distribuidoras, 'MELHOR PREÇO', 'FORNECEDOR IDEAL'];
  
  // Dados
  const data = products.map(product => [
    product.ean,
    product.descricao,
    ...distribuidoras.map(dist => product.precos[dist] ?? ''),
    product.melhorPreco ?? '',
    product.fornecedorIdeal ?? ''
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  
  // FORMATAÇÃO DO CABEÇALHO
  const headerRange = XLSX.utils.decode_range(ws['!ref'] || 'A1');
  for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
    if (ws[cellAddress]) {
      ws[cellAddress].s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '00b5ac' } }, // Brand Green
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top: { style: 'thin', color: { rgb: '000000' } },
          bottom: { style: 'thin', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } }
        }
      };
    }
  }
  
  // FORMATAÇÃO DAS CÉLULAS DE DADOS
  data.forEach((rowData, rowIndex) => {
    const product = products[rowIndex];
    const row = rowIndex + 1;

    // Colunas das distribuidoras
    distribuidoras.forEach((_, distIndex) => {
      const col = 2 + distIndex;
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
      
      if (ws[cellAddress] && typeof ws[cellAddress].v === 'number') {
        ws[cellAddress].t = 'n';
        ws[cellAddress].z = 'R$ #,##0.00';
        
        // DESTACAR MENOR PREÇO EM VERDE CLARO
        if (ws[cellAddress].v === product.melhorPreco) {
          ws[cellAddress].s = {
            fill: { fgColor: { rgb: 'D1FAE5' } }, 
            font: { color: { rgb: '065F46' }, bold: true },
            alignment: { horizontal: 'right' }
          };
        } else {
          ws[cellAddress].s = {
            alignment: { horizontal: 'right' }
          };
        }
      }
    });
    
    // Coluna MELHOR PREÇO
    const melhorPrecoCol = 2 + distribuidoras.length;
    const melhorPrecoCellAddress = XLSX.utils.encode_cell({ r: row, c: melhorPrecoCol });
    if (ws[melhorPrecoCellAddress] && typeof ws[melhorPrecoCellAddress].v === 'number') {
      ws[melhorPrecoCellAddress].t = 'n';
      ws[melhorPrecoCellAddress].z = 'R$ #,##0.00';
      ws[melhorPrecoCellAddress].s = {
        fill: { fgColor: { rgb: '00b5ac' } }, // Brand Green
        font: { color: { rgb: 'FFFFFF' }, bold: true },
        alignment: { horizontal: 'right' }
      };
    }
    
    // Coluna FORNECEDOR IDEAL
    const fornecedorCol = 2 + distribuidoras.length + 1;
    const fornecedorCellAddress = XLSX.utils.encode_cell({ r: row, c: fornecedorCol });
    if (ws[fornecedorCellAddress]) {
      ws[fornecedorCellAddress].s = {
        font: { bold: true, color: { rgb: '008078' } }, // Darker brand green
        alignment: { horizontal: 'center' }
      };
    }
  });
  
  // LARGURAS DAS COLUNAS
  ws['!cols'] = [
    { wch: 15 },  // EAN
    { wch: 40 },  // DESCRIÇÃO
    ...distribuidoras.map(() => ({ wch: 12 })),
    { wch: 15 },  // MELHOR PREÇO
    { wch: 18 }   // FORNECEDOR IDEAL
  ];
  
  // CONGELAR PRIMEIRA LINHA
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
  
  // CRIAR WORKBOOK
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Comparação');
  
  const now = new Date();
  const fileName = `comparacao-${now.getDate().toString().padStart(2, '0')}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getFullYear()}.xlsx`;
  
  // GERAR BUFFER E CRIAR DOWNLOAD (MÉTODO SEGURO PARA NAVEGADOR)
  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blobData = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });

  const url = window.URL.createObjectURL(blobData);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function exportPurchaseOrderToXLSX(
  products: ProductData[],
  distributorName: Distribuidora,
  companyInfo: { headerName: string; cnpj: string; empresaColumn: string }
) {
  const headers = ['Codigo', 'Cod.Ean', 'Nome Produto', 'Fabricante', 'Grupo', 'Empresa', 'Quantid', 'Custo'];
  const ws_data = [];

  // Row 1
  ws_data.push([`${companyInfo.headerName} CNPJ: ${companyInfo.cnpj}`]);

  // Row 2
  const secondRow = ['Sugestão de Compra'];
  // Add empty cells to push "Pag: 1" to the last column
  for (let i = 1; i < headers.length - 1; i++) secondRow.push('');
  secondRow.push('Pag: 1');
  ws_data.push(secondRow);

  // Row 3
  ws_data.push([]); // Empty row for spacing

  // Row 4 - Table Headers
  ws_data.push(headers);
  
  // Add data rows
  products.forEach(product => {
    ws_data.push([
      '', // Codigo
      product.ean,
      product.descricao,
      product.fornecedorIdeal, // Fabricante
      '', // Grupo
      companyInfo.empresaColumn, // Empresa
      '', // Quantid
      product.melhorPreco ?? '' // Custo
    ]);
  });
  
  const ws = XLSX.utils.aoa_to_sheet(ws_data);
  
  // Merge cells
  const merge_A1 = { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } };
  const merge_A2 = { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 2 } };
  ws['!merges'] = [merge_A1, merge_A2];
  
  // Apply styles
  ws['A1'].s = { font: { bold: true }, alignment: { horizontal: 'left' } };
  ws['A2'].s = { font: { bold: true }, alignment: { horizontal: 'left' } };
  ws[XLSX.utils.encode_cell({r: 1, c: headers.length - 1})].s = { font: { bold: true }, alignment: { horizontal: 'right' } };

  // Table header
  for (let col = 0; col < headers.length; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: 3, c: col });
    if(ws[cellAddress]) {
      ws[cellAddress].s = {
        font: { bold: true },
        border: { bottom: { style: 'thin', color: { rgb: '000000' } } }
      };
    }
  }

  // Data rows formatting
  products.forEach((_, rowIndex) => {
    const row = rowIndex + 4;
    const custoCellAddress = XLSX.utils.encode_cell({ r: row, c: 7 });
    if (ws[custoCellAddress] && typeof ws[custoCellAddress].v === 'number') {
      ws[custoCellAddress].t = 'n';
      ws[custoCellAddress].z = '#,##0.00'; // Format without currency symbol
    }
    const eanCellAddress = XLSX.utils.encode_cell({r: row, c: 1});
    if(ws[eanCellAddress]) {
        ws[eanCellAddress].t = 's'; // Treat EAN as text to prevent scientific notation
    }
  });

  // Set column widths
  ws['!cols'] = [
    { wch: 8 },  // Codigo
    { wch: 15 }, // Cod.Ean
    { wch: 50 }, // Nome Produto
    { wch: 15 }, // Fabricante
    { wch: 8 },  // Grupo
    { wch: 40 }, // Empresa
    { wch: 8 },  // Quantid
    { wch: 12 }  // Custo
  ];
  
  // Create workbook and download
  const wb = XLSX.utils.book_new();
  const ws_name = distributorName.substring(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, ws_name);
  
  const fileName = `Ordem_de_Compra_${distributorName}_${companyInfo.empresaColumn.replace(/ /g, '_')}.xlsx`;

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blobData = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });

  const url = window.URL.createObjectURL(blobData);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
