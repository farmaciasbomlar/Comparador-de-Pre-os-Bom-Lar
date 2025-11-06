import { ParsedColumn } from '../types';
import { KEYWORD_MAPPINGS } from '../constants';
import * as XLSX from 'xlsx';

declare const Tesseract: any;
declare const pdfjsLib: any;
declare const mammoth: any;

async function parseCsv(file: File): Promise<string[][]> {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');

    const delimiters = [',', ';', '\t', '|'];
    let bestDelimiter = ',';
    let maxCols = 0;

    for (const delimiter of delimiters) {
        const cols = lines[0].split(delimiter).length;
        if (cols > maxCols) {
            maxCols = cols;
            bestDelimiter = delimiter;
        }
    }

    return lines.map(line => line.split(bestDelimiter));
}

async function parseXlsx(file: File): Promise<string[][]> {
    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
}

async function parsePdf(file: File): Promise<string[][]> {
    // FIX: Moved worker configuration here to prevent race condition on app load.
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.5.136/pdf.worker.min.js`;

    const data = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        fullText += textContent.items.map((item: any) => item.str).join(' ') + '\n';
    }
    // Basic conversion from text to rows, doesn't handle columns well.
    return fullText.split('\n').map(line => line.split(/\s+/));
}

async function parseDocx(file: File): Promise<string[][]> {
    const data = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: data });
    const text = result.value;
    return text.split('\n').map(line => line.split(/\s+/));
}

async function parseImage(file: File): Promise<string[][]> {
    const worker = await Tesseract.createWorker('eng');
    const { data: { text } } = await worker.recognize(file);
    await worker.terminate();
    return text.split('\n').map(line => line.split(/\s+/));
}

export async function parseFile(file: File): Promise<{ headers: ParsedColumn[], rows: string[][] }> {
    let data: string[][] = [];

    if (file.type.includes('csv') || file.name.endsWith('.csv') || file.type.includes('plain') || file.name.endsWith('.txt')) {
        data = await parseCsv(file);
    } else if (file.type.includes('sheet') || file.name.endsWith('.xlsx') || file.type.includes('excel') || file.name.endsWith('.xls')) {
        data = await parseXlsx(file);
    } else if (file.type.includes('pdf')) {
        data = await parsePdf(file);
    } else if (file.type.includes('word') && file.name.endsWith('.docx')) {
        data = await parseDocx(file);
    } else if (file.type.startsWith('image')) {
        data = await parseImage(file);
    } else {
        throw new Error('Unsupported file type');
    }

    if (!data || data.length === 0) {
        return { headers: [], rows: [] };
    }

    let headerRowIndex = 0;
    const isSpreadsheet = file.type.includes('sheet') || file.name.endsWith('.xlsx') || file.type.includes('excel') || file.name.endsWith('.xls') || file.type.includes('csv') || file.name.endsWith('.csv');

    if (isSpreadsheet) {
        const keywords = [...KEYWORD_MAPPINGS.ean, ...KEYWORD_MAPPINGS.descricao, ...KEYWORD_MAPPINGS.preco];
        let bestHeaderIndex = 0;
        let maxScore = -1;

        const rowsToScan = Math.min(10, data.length);
        for (let i = 0; i < rowsToScan; i++) {
            const row = data[i];
            let currentScore = 0;
            let nonEmptyCells = 0;

            if (!row || row.length === 0) continue;

            row.forEach(cell => {
                const cellStr = cell ? String(cell) : '';
                if (cellStr.trim() !== '') {
                    nonEmptyCells++;
                    const lowerCell = cellStr.toLowerCase();
                    if (keywords.some(kw => lowerCell.includes(kw))) {
                        currentScore += 5; // High score for keyword match
                    }
                    if (isNaN(Number(cellStr.replace(',', '.')))) {
                        currentScore += 1; // Bonus for being text
                    }
                }
            });

            // A good header should have a decent number of columns filled
            if (nonEmptyCells < 2) {
                currentScore = 0;
            } else {
                currentScore += nonEmptyCells;
            }

            if (currentScore > maxScore) {
                maxScore = currentScore;
                bestHeaderIndex = i;
            }
        }
        headerRowIndex = bestHeaderIndex;
    }

    const headerRow = data[headerRowIndex] || [];
    const rows = data.slice(headerRowIndex + 1);
    
    const headers: ParsedColumn[] = headerRow.map((h, i) => ({
        index: i,
        name: h || `Coluna ${i + 1}`,
        sample: rows.slice(0, 5).map(r => (r && r[i]) ? String(r[i]) : '').filter(Boolean)
    }));

    // Filter out rows that are completely empty
    const filteredRows = rows.filter(row => row.some(cell => cell && String(cell).trim() !== ''));

    return { headers, rows: filteredRows };
}