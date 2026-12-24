import type { Dispatch, SetStateAction } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { CsvColumnMapping } from '../../types';

const MAPPING_FIELD_LABELS: Array<{ key: keyof CsvColumnMapping; label: string; required?: boolean }> = [
  { key: 'date', label: 'Data *', required: true },
  { key: 'description', label: 'Descrição *', required: true },
  { key: 'amount', label: 'Valor único' },
  { key: 'incomeAmount', label: 'Coluna Entrada' },
  { key: 'expenseAmount', label: 'Coluna Saída' },
  { key: 'type', label: 'Tipo (Entrada/Saída)' },
  { key: 'category', label: 'Categoria' },
  { key: 'paymentMethod', label: 'Forma de pagamento' },
];


interface Props {
  headers: string[];
  showColumnMapping: boolean;
  setShowColumnMapping: Dispatch<SetStateAction<boolean>>;
  mappingDraft: CsvColumnMapping;
  setMappingDraft: Dispatch<SetStateAction<CsvColumnMapping>>;
  isBusy: boolean;
  isAnalyzing: boolean;
  handleReprocessWithMapping: () => void;
}

export function ColumnMapping({
  headers,
  showColumnMapping,
  setShowColumnMapping,
  mappingDraft,
  setMappingDraft,
  isBusy,
  isAnalyzing,
  handleReprocessWithMapping,
}: Props) {
  return (
    <div className="rounded-lg border border-gray-200">
      <button
        type="button"
        onClick={() => setShowColumnMapping((open) => !open)}
        aria-expanded={showColumnMapping}
        className="flex min-h-11 w-full items-center justify-between px-3.5 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal size={16} aria-hidden="true" />
          Ajustar mapeamento de colunas
        </span>
        <span className="text-xs text-gray-500">{showColumnMapping ? 'Ocultar' : 'Exibir'}</span>
      </button>

      {showColumnMapping && (
        <div className="space-y-3 border-t border-gray-200 bg-gray-50/70 p-3.5">
          <p className="text-xs text-gray-600">
            Mapeie <strong>Valor único</strong> ou as colunas separadas <strong>Entrada</strong> e <strong>Saída</strong>.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MAPPING_FIELD_LABELS.map(({ key, label }) => (
              <label key={key} className="min-w-0">
                <span className="mb-1 block text-xs font-medium text-gray-700">{label}</span>
                <select
                  value={mappingDraft[key] ?? ''}
                  onChange={(event) =>
                    setMappingDraft((current) => ({
                      ...current,
                      [key]: event.target.value || null,
                    }))
                  }
                  className="input-field min-h-10 py-1.5 text-xs"
                >
                  <option value="">Não usar</option>
                  {headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleReprocessWithMapping}
              className="btn-secondary min-h-10 text-xs"
            >
              {isAnalyzing ? 'Reprocessando...' : 'Reprocessar CSV'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
