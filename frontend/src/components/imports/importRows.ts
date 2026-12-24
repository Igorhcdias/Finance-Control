import type { CsvPreviewResponse, CsvSourceType, PaymentMethod, TransactionType } from '../../types';
import type { TransactionInput } from '../../services/transaction.service';

export interface EditableCsvRow {
  pluggyId?: string;
  rowKey: string;
  lineNumber: number;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  paymentMethod: PaymentMethod | '';
  suggestedCategoryName: string | null;
  categoryId: string;
  categoryEditedManually: boolean;
  isDuplicate: boolean;
  selected: boolean;
}

export function editableRows(response: CsvPreviewResponse, incomeFallback: string, expenseFallback: string): EditableCsvRow[] {
  return response.rows.map((row, index) => {
    const fallbackCategory = row.type === 'INCOME' ? incomeFallback : expenseFallback;
    return {
      pluggyId: row.pluggyId,
      rowKey: `${row.lineNumber}-${index}`,
      lineNumber: row.lineNumber,
      date: row.date,
      description: row.description,
      amount: row.amount,
      type: row.type,
      paymentMethod: row.type === 'EXPENSE' ? (row.paymentMethod ?? '') : '',
      suggestedCategoryName: row.suggestedCategoryName,
      categoryId: row.categoryId ?? fallbackCategory,
      categoryEditedManually: Boolean(row.categoryId),
      isDuplicate: row.isDuplicate,
      selected: !row.isDuplicate,
    };
  });
}

export function toTransaction(row: EditableCsvRow): TransactionInput {
  const payload: TransactionInput = {
    ...(row.pluggyId ? { pluggyId: row.pluggyId } : {}),
    description: row.description,
    amount: row.amount,
    type: row.type,
    date: row.date,
    categoryId: row.categoryId,
  };
  if (row.type === 'EXPENSE' && row.paymentMethod) {
    payload.paymentMethod = row.paymentMethod;
  }
  return payload;
}

export function flipRowType(
  row: EditableCsvRow,
  sourceType: CsvSourceType,
  defaultIncomeCategoryId: string,
  defaultExpenseCategoryId: string,
): EditableCsvRow {
  const nextType: TransactionType = row.type === 'INCOME' ? 'EXPENSE' : 'INCOME';
  const nextPayment: PaymentMethod | '' = nextType === 'EXPENSE'
    ? (row.paymentMethod || (sourceType === 'INVOICE' ? 'CREDIT' : 'DEBIT'))
    : '';
  let nextCategoryId = row.categoryId;
  if (!row.categoryEditedManually) {
    nextCategoryId = nextType === 'INCOME' ? defaultIncomeCategoryId : defaultExpenseCategoryId;
  }
  return {
    ...row,
    type: nextType,
    paymentMethod: nextPayment,
    categoryId: nextCategoryId,
  };
}
