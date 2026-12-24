import { ColumnMapping } from './imports/ColumnMapping';
import { CsvFileUpload } from './imports/CsvFileUpload';
import { ImportCategories } from './imports/ImportCategories';
import { ImportSummary } from './imports/ImportSummary';
import { ImportPreviewTable } from './imports/ImportPreviewTable';
import { useTransactionImport } from './imports/useTransactionImport';
import { InterSelection } from './InterSelection';
import { Modal } from './Modal';
import type { Category, CsvImportResponse } from '../types';
import type { CategoryInput } from '../services/category.service';

export interface CsvImportModalProps {
  isOpen: boolean;
  categories: Category[];
  onClose: () => void;
  onCreateCategory: (input: CategoryInput) => Promise<Category>;
  onImported: (result: CsvImportResponse, importedDates: string[]) => Promise<void> | void;
}

function formatDelimiterLabel(delimiter: string): string {
  if (delimiter === ';') return 'ponto e vírgula (;)';
  if (delimiter === ',') return 'vírgula (,)';
  if (delimiter === '\t') return 'tabulação (TAB)';
  return delimiter;
}

export function CsvImportModal({
  isOpen,
  categories,
  onClose,
  onCreateCategory,
  onImported,
}: CsvImportModalProps) {
  const {
    inter, setInter, sourceType, fileName, preview, previewInter,
    mappingDraft, setMappingDraft, showColumnMapping, setShowColumnMapping,
    showErrorsList, setShowErrorsList, summary, total, table,
    defaultIncomeCategoryId, defaultExpenseCategoryId,
    handleDefaultCategoryChange, handleInvertAllTypes, handleCategoryCreated,
    isAnalyzing, isImporting, isBusy, errorMessage, setErrorMessage,
    handleFile, handleSourceTypeChange, handleReprocessWithMapping,
    resetToFileSelection, handleConfirmImport,
  } = useTransactionImport({ isOpen, categories, onClose, onImported });

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Importar extrato ou fatura"
      accessible
      dismissible={!isBusy}
      maxWidthClassName="max-w-5xl"
    >
      {!preview ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {[false, true].map(bank => (
              <button type="button" key={String(bank)} disabled={isBusy} aria-pressed={bank === inter}
                className={bank === inter ? 'btn-primary' : 'btn-secondary'}
                onClick={() => { setInter(bank); setErrorMessage(''); }}>
                {bank ? 'Sincronizar com Banco Inter' : 'Arquivo CSV'}
              </button>
            ))}
          </div>
          <div>
            <span className="label-field">Tipo de documento</span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Tipo de documento">
              {([
                {
                  id: 'STATEMENT',
                  title: 'Extrato bancário (Conta / Débito)',
                  description: inter ? 'Escolha o período da conta corrente.' : 'Valores positivos entram como Receita; negativos como Despesa no débito.',
                },
                {
                  id: 'INVOICE',
                  title: 'Fatura de cartão de crédito',
                  description: inter ? 'Selecione a fatura pelo vencimento.' : 'Valores positivos entram como Despesa no crédito; negativos como estorno/Entrada.',
                },
              ] as const).map((option) => {
                const active = sourceType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isBusy}
                    onClick={() => handleSourceTypeChange(option.id)}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-primary-600 bg-primary-50/70 ring-2 ring-primary-100'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-gray-900">{option.title}</p>
                    <p className="mt-1 text-xs leading-5 text-gray-600">{option.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {inter ? (
            <InterSelection source={sourceType} busy={isBusy} onPreview={previewInter} />
          ) : (
            <CsvFileUpload
              isBusy={isBusy}
              isAnalyzing={isAnalyzing}
              setErrorMessage={setErrorMessage}
              onFile={handleFile}
            />
          )}

          {errorMessage && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMessage}
            </p>
          )}

          <div className="flex justify-end">
            <button type="button" onClick={onClose} disabled={isBusy} className="btn-secondary min-h-11">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">{fileName}</p>
              <p className="mt-0.5 text-xs text-gray-600">
                {inter ? 'Revise os lançamentos antes de confirmar.' : <>Delimitador detectado: <strong>{formatDelimiterLabel(preview.detectedDelimiter)}</strong></>}
                {' · '}
                {preview.summary.totalRows} {preview.summary.totalRows === 1 ? 'lançamento válido' : 'lançamentos válidos'}
                {preview.summary.duplicateCount > 0 && ` · ${preview.summary.duplicateCount} possível(is) duplicado(s)`}
                {preview.summary.errorCount > 0 && ` · ${preview.summary.errorCount} linha(s) ignorada(s)`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!inter && (
                <div className="inline-flex rounded-lg bg-gray-200/80 p-0.5" role="group" aria-label="Modo de interpretação">
                  {([
                    ['STATEMENT', 'Extrato'],
                    ['INVOICE', 'Fatura'],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSourceTypeChange(value)}
                      className={`min-h-9 rounded-md px-3 text-xs font-medium transition-colors ${
                        sourceType === value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={resetToFileSelection}
                className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
              >
                {inter ? 'Alterar seleção' : 'Trocar arquivo'}
              </button>
            </div>
          </div>

          <ImportSummary total={total} summary={summary} />
          {!inter && (
            <ColumnMapping
              headers={preview.headers}
              showColumnMapping={showColumnMapping}
              setShowColumnMapping={setShowColumnMapping}
              mappingDraft={mappingDraft}
              setMappingDraft={setMappingDraft}
              isBusy={isBusy}
              isAnalyzing={isAnalyzing}
              handleReprocessWithMapping={handleReprocessWithMapping}
            />
          )}
          <ImportCategories
            categories={categories}
            defaultIncomeCategoryId={defaultIncomeCategoryId}
            defaultExpenseCategoryId={defaultExpenseCategoryId}
            handleDefaultCategoryChange={handleDefaultCategoryChange}
            onCreateCategory={onCreateCategory}
            onCreated={handleCategoryCreated}
            hasRows={total > 0}
            isBusy={isBusy}
            handleInvertAllTypes={handleInvertAllTypes}
          />

          {total > 0 ? (
            <ImportPreviewTable categories={categories} selection={table} />
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {inter ? 'Nenhum lançamento novo para importar nesta seleção.' : <>Nenhum lançamento válido foi identificado com o mapeamento atual. Ajuste as colunas acima e clique em <strong>Reprocessar CSV</strong>.</>}
            </div>
          )}

          {preview.errors.length > 0 && (
            <div className="rounded-lg border border-gray-200">
              <button
                type="button"
                onClick={() => setShowErrorsList((open) => !open)}
                aria-expanded={showErrorsList}
                className="flex min-h-10 w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                <span>Linhas ignoradas ou com erro ({preview.errors.length})</span>
                <span className="text-gray-500">{showErrorsList ? 'Ocultar' : 'Ver detalhes'}</span>
              </button>
              {showErrorsList && (
                <ul className="max-h-36 divide-y divide-gray-100 overflow-y-auto border-t border-gray-200 px-3.5 py-1 text-xs text-gray-600">
                  {preview.errors.map((err) => (
                    <li key={`${err.lineNumber}-${err.reason}`} className="py-2">
                      <span className="font-medium text-gray-800">Linha {err.lineNumber}:</span> {err.reason}
                      {err.rawText && <span className="block truncate text-gray-400">{err.rawText}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {errorMessage && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMessage}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} disabled={isBusy} className="btn-secondary min-h-11">
              Cancelar
            </button>
            <button
              type="button"
              disabled={isBusy || summary.selectedCount === 0 || summary.missingCategoryCount > 0}
              onClick={() => void handleConfirmImport()}
              className="btn-primary min-h-11"
            >
              {isImporting
                ? 'Importando...'
                : `Importar ${summary.selectedCount} ${summary.selectedCount === 1 ? 'lançamento' : 'lançamentos'}`}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
