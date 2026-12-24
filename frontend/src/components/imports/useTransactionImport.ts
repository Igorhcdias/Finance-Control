import { useEffect, useState } from 'react';
import { useImportSelection } from './useImportSelection';
import { editableRows, toTransaction } from './importRows';
import { transactionService, type InterQuery } from '../../services/transaction.service';
import { getApiErrorMessage } from '../../services/api';
import type { Category, CsvColumnMapping, CsvPreviewResponse, CsvSourceType } from '../../types';
import type { CsvImportModalProps } from '../CsvImportModal';

const EMPTY_MAPPING: CsvColumnMapping = {
  date: null,
  description: null,
  amount: null,
  incomeAmount: null,
  expenseAmount: null,
  type: null,
  category: null,
  paymentMethod: null,
};

export function useTransactionImport({
  isOpen, categories, onClose, onImported,
}: Omit<CsvImportModalProps, 'onCreateCategory'>) {
  const [inter, setInter] = useState(false);
  const [sourceType, setSourceType] = useState<CsvSourceType>('STATEMENT');
  const [fileName, setFileName] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [preview, setPreview] = useState<CsvPreviewResponse | null>(null);
  const [mappingDraft, setMappingDraft] = useState<CsvColumnMapping>(EMPTY_MAPPING);
  const [showColumnMapping, setShowColumnMapping] = useState(false);
  const [showErrorsList, setShowErrorsList] = useState(false);
  const {
    rows, setRows, summary, setTypeFilter, table,
    defaultIncomeCategoryId, defaultExpenseCategoryId,
    setDefaultIncomeCategoryId, setDefaultExpenseCategoryId,
    handleDefaultCategoryChange, handleInvertAllTypes,
  } = useImportSelection(sourceType);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const firstCat = categories[0]?.id ?? '';
    setInter(false);
    setSourceType('STATEMENT');
    setFileName('');
    setCsvContent('');
    setPreview(null);
    setRows([]);
    setMappingDraft(EMPTY_MAPPING);
    setShowColumnMapping(false);
    setShowErrorsList(false);
    setTypeFilter('ALL');
    setDefaultIncomeCategoryId(firstCat);
    setDefaultExpenseCategoryId(firstCat);
    setIsAnalyzing(false);
    setIsImporting(false);
    setErrorMessage('');
  }, [isOpen]);

  useEffect(() => {
    if (inter || !isOpen || categories.length === 0) return;
    const firstCat = categories[0].id;
    setDefaultIncomeCategoryId((current) => current || firstCat);
    setDefaultExpenseCategoryId((current) => current || firstCat);
  }, [isOpen, categories, inter]);

  async function runPreview(
    content: string,
    targetSourceType: CsvSourceType,
    columnMapping?: CsvColumnMapping,
    incomeFallback = defaultIncomeCategoryId || categories[0]?.id || '',
    expenseFallback = defaultExpenseCategoryId || categories[0]?.id || '',
  ) {
    setIsAnalyzing(true);
    setErrorMessage('');
    try {
      const response = await transactionService.previewCsv({
        csvContent: content,
        sourceType: targetSourceType,
        columnMapping,
      });
      applyPreview(response, incomeFallback, expenseFallback);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Não foi possível processar o arquivo CSV.'));
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function previewInter(query: InterQuery, label: string) {
    setIsAnalyzing(true);
    setErrorMessage('');
    try {
      const response = await transactionService.previewInter(query);
      setFileName(label);
      setDefaultIncomeCategoryId('');
      setDefaultExpenseCategoryId('');
      applyPreview(response, '', '');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Não foi possível consultar o Inter.'));
    } finally {
      setIsAnalyzing(false);
    }
  }

  function applyPreview(response: CsvPreviewResponse, incomeFallback: string, expenseFallback: string) {
    setPreview(response);
    setMappingDraft(response.detectedMapping);
    setShowColumnMapping(response.rows.length === 0 && response.headers.length > 0);
    setShowErrorsList(false);
    setTypeFilter('ALL');
    setRows(editableRows(response, incomeFallback, expenseFallback));
  }

  async function handleFile(name: string, content: string) {
    setFileName(name);
    setCsvContent(content);
    await runPreview(content, sourceType);
  }

  function handleSourceTypeChange(nextType: CsvSourceType) {
    if (nextType === sourceType || isAnalyzing || isImporting) return;
    setSourceType(nextType);
    if (preview && csvContent) {
      void runPreview(csvContent, nextType);
    }
  }

  function handleReprocessWithMapping() {
    if (!csvContent) return;
    if (!mappingDraft.date || !mappingDraft.description || (!mappingDraft.amount && !mappingDraft.incomeAmount && !mappingDraft.expenseAmount)) {
      setErrorMessage('Mapeie Data, Descrição e Valor (ou Entrada/Saída) para reprocessar o arquivo.');
      return;
    }
    void runPreview(csvContent, sourceType, mappingDraft);
  }

  function resetToFileSelection() {
    setPreview(null);
    setRows([]);
    setCsvContent('');
    setFileName('');
    setErrorMessage('');
    setShowColumnMapping(false);
    setShowErrorsList(false);
  }

  function handleCategoryCreated(created: Category) {
    setDefaultIncomeCategoryId((current) => current || created.id);
    setDefaultExpenseCategoryId((current) => current || created.id);
    setRows((current) =>
      current.map((row) => (row.categoryId ? row : { ...row, categoryId: created.id })),
    );
  }

  async function handleConfirmImport() {
    const selectedRows = rows.filter((row) => row.selected);
    if (selectedRows.length === 0) {
      setErrorMessage('Selecione ao menos um lançamento para importar.');
      return;
    }
    if (summary.missingCategoryCount > 0) {
      setErrorMessage('Defina uma categoria para todos os lançamentos selecionados.');
      return;
    }

    setIsImporting(true);
    setErrorMessage('');
    try {
      const items = selectedRows.map(toTransaction);
      const result = await transactionService.importTransactions(items);
      await onImported(
        result,
        selectedRows.map((row) => row.date),
      );
      onClose();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Não foi possível importar os lançamentos.'));
    } finally {
      setIsImporting(false);
    }
  }

  const isBusy = isAnalyzing || isImporting;

  return {
    inter, setInter, sourceType, fileName, preview, previewInter,
    mappingDraft, setMappingDraft, showColumnMapping, setShowColumnMapping,
    showErrorsList, setShowErrorsList, summary, total: rows.length, table,
    defaultIncomeCategoryId, defaultExpenseCategoryId,
    handleDefaultCategoryChange, handleInvertAllTypes, handleCategoryCreated,
    isAnalyzing, isImporting, isBusy, errorMessage, setErrorMessage,
    handleFile, handleSourceTypeChange, handleReprocessWithMapping,
    resetToFileSelection, handleConfirmImport,
  };
}
