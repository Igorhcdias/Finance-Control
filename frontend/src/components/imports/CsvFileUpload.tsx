import { useState, useRef, type ChangeEvent, type DragEvent } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { buildCsvTemplate, decodeCsvBytes, validateCsvFile } from '../../utils/csv';

interface Props {
  isBusy: boolean;
  isAnalyzing: boolean;
  setErrorMessage: (message: string) => void;
  onFile: (name: string, content: string) => Promise<void>;
}

export function CsvFileUpload({
  isBusy,
  isAnalyzing,
  setErrorMessage,
  onFile,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  async function processFile(file: File) {
    const validationError = validateCsvFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage('');
    try {
      const buffer = await file.arrayBuffer();
      const decoded = decodeCsvBytes(buffer);
      await onFile(file.name, decoded);
    } catch {
      setErrorMessage('Não foi possível ler o arquivo selecionado.');
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void processFile(file);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleDownloadTemplate() {
    const content = buildCsvTemplate();
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'modelo-lancamentos.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!isBusy) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          isDragging ? 'border-primary-500 bg-primary-50/50' : 'border-gray-300 bg-gray-50/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileInputChange}
          className="sr-only"
          aria-label="Selecionar arquivo CSV"
        />
        <FileSpreadsheet size={34} className="mx-auto text-primary-600" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-gray-900">
          {isAnalyzing ? 'Analisando arquivo CSV...' : 'Arraste seu arquivo .csv aqui ou clique para selecionar'}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Aceita arquivos .csv até 2 MB (máximo 1.000 lançamentos), separador vírgula, ponto e vírgula ou TAB.
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInputRef.current?.click()}
          className="btn-primary mt-4 min-h-11"
        >
          <Upload size={16} /> {isAnalyzing ? 'Processando...' : 'Selecionar arquivo CSV'}
        </button>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3.5 sm:flex-row sm:items-center">
        <p className="text-xs leading-5 text-gray-600">
          O sistema separa automaticamente <strong>Entradas</strong> e <strong>Saídas</strong> por colunas divididas, coluna Tipo ou sinal do valor, e ignora linhas de saldo.
        </p>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="btn-secondary min-h-11 shrink-0 text-xs"
        >
          <Download size={15} /> Baixar modelo CSV
        </button>
      </div>
    </>
  );
}
