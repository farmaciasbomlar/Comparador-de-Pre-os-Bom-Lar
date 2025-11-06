
import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadedFile, DISTRIBUIDORAS, Distribuidora } from '../../types';
import { ACCEPTED_FILE_TYPES } from '../../constants';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Select } from '../ui/Select';
import { UploadCloud, X, File as FileIcon } from 'lucide-react';

interface FileUploadStepProps {
  onProcess: (files: UploadedFile[]) => void;
}

export const FileUploadStep: React.FC<FileUploadStepProps> = ({ onProcess }) => {
  const [files, setFiles] = useState<UploadedFile[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      id: `${file.name}-${file.lastModified}`,
      file,
      distribuidora: DISTRIBUIDORAS[0],
      status: 'pending',
      mapping: {}
    }));
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_FILE_TYPES,
  });

  const updateDistribuidora = (id: string, distribuidora: Distribuidora) => {
    setFiles(prev => prev.map(f => (f.id === id ? { ...f, distribuidora } : f)));
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const canProcess = files.length > 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <CardContent className="p-6">
          <div
            {...getRootProps()}
            className={`flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
            }`}
          >
            <input {...getInputProps()} />
            <UploadCloud className="w-12 h-12 text-gray-400 mb-4" />
            {isDragActive ? (
              <p className="text-primary font-semibold">Solte os arquivos aqui...</p>
            ) : (
              <p className="text-center text-muted-foreground">
                Arraste e solte os arquivos aqui, ou <span className="text-primary font-semibold">clique para selecionar</span>.
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-2">Suporta: CSV, TXT, XLSX, PDF, DOCX, Imagens</p>
          </div>
        </CardContent>
      </Card>
      
      {files.length > 0 && (
        <div className="space-y-4">
            <h2 className="text-lg font-semibold">Arquivos Carregados</h2>
            {files.map(f => (
                <Card key={f.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-grow">
                        <FileIcon className="h-6 w-6 text-primary" />
                        <span className="font-medium truncate flex-shrink min-w-0" title={f.file.name}>{f.file.name}</span>
                    </div>
                    <div className="flex items-center gap-4 ml-4">
                        <Select
                        value={f.distribuidora}
                        onChange={e => updateDistribuidora(f.id, e.target.value as Distribuidora)}
                        className="w-40"
                        >
                        {DISTRIBUIDORAS.map(d => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                        </Select>
                        <Button variant="ghost" size="icon" onClick={() => removeFile(f.id)}>
                            <X className="h-5 w-5 text-red-500" />
                        </Button>
                    </div>
                </Card>
            ))}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={() => onProcess(files)} disabled={!canProcess} size="lg">
          Processar Arquivos
        </Button>
      </div>
    </div>
  );
};
