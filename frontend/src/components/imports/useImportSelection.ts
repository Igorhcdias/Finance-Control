import { useMemo, useState } from 'react';
import type { CsvSourceType, PaymentMethod, TransactionType } from '../../types';
import { summarizeSelectedRows } from '../../utils/csv';
import { flipRowType, type EditableCsvRow } from './importRows';

type PreviewTypeFilter = 'ALL' | TransactionType;

export function useImportSelection(sourceType: CsvSourceType) {
  const [rows, setRows] = useState<EditableCsvRow[]>([]);
  const [typeFilter, setTypeFilter] = useState<PreviewTypeFilter>('ALL');

  const [defaultIncomeCategoryId, setDefaultIncomeCategoryId] = useState('');
  const [defaultExpenseCategoryId, setDefaultExpenseCategoryId] = useState('');
  const summary = useMemo(() => summarizeSelectedRows(rows), [rows]);

  const countsByType = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const row of rows) {
      if (row.type === 'INCOME') income += 1;
      else expense += 1;
    }
    return { all: rows.length, income, expense };
  }, [rows]);

  const visibleRows = useMemo(
    () => (typeFilter === 'ALL' ? rows : rows.filter((row) => row.type === typeFilter)),
    [rows, typeFilter],
  );

  const allVisibleSelected = visibleRows.length > 0 && visibleRows.every((row) => row.selected);

  function handleDefaultCategoryChange(targetType: TransactionType, nextCategoryId: string) {
    if (targetType === 'INCOME') setDefaultIncomeCategoryId(nextCategoryId);
    else setDefaultExpenseCategoryId(nextCategoryId);

    setRows((current) =>
      current.map((row) => {
        if (row.type === targetType && !row.categoryEditedManually) {
          return { ...row, categoryId: nextCategoryId };
        }
        return row;
      }),
    );
  }

  function toggleRowSelection(rowKey: string) {
    setRows((current) =>
      current.map((row) => (row.rowKey === rowKey ? { ...row, selected: !row.selected } : row)),
    );
  }

  function toggleSelectAllVisible() {
    const nextValue = !allVisibleSelected;
    const visibleKeys = new Set(visibleRows.map((row) => row.rowKey));
    setRows((current) =>
      current.map((row) => (visibleKeys.has(row.rowKey) ? { ...row, selected: nextValue } : row)),
    );
  }

  function flip(row: EditableCsvRow) {
    return flipRowType(row, sourceType, defaultIncomeCategoryId, defaultExpenseCategoryId);
  }

  function handleToggleRowType(rowKey: string) {
    setRows((current) => current.map((row) => (row.rowKey === rowKey ? flip(row) : row)));
  }

  function handleInvertAllTypes() {
    setRows((current) => current.map(flip));
  }

  function handleRowCategoryChange(rowKey: string, categoryId: string) {
    setRows((current) =>
      current.map((row) =>
        row.rowKey === rowKey ? { ...row, categoryId, categoryEditedManually: true } : row,
      ),
    );
  }

  function handleRowPaymentChange(rowKey: string, paymentMethod: PaymentMethod | '') {
    setRows((current) =>
      current.map((row) => (row.rowKey === rowKey ? { ...row, paymentMethod } : row)),
    );
  }

  return {
    rows, setRows, summary, setTypeFilter,
    defaultIncomeCategoryId, defaultExpenseCategoryId,
    setDefaultIncomeCategoryId, setDefaultExpenseCategoryId,
    handleDefaultCategoryChange, handleInvertAllTypes,
    table: {
      countsByType, typeFilter, setTypeFilter, visibleRows, allVisibleSelected,
      toggleSelectAllVisible, toggleRowSelection, handleToggleRowType,
      handleRowCategoryChange, handleRowPaymentChange,
    },
  };
}
