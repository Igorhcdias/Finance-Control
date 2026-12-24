import assert from 'node:assert/strict';
import { test } from 'node:test';
import { editableRows, flipRowType, toTransaction } from '../src/components/imports/importRows.ts';

const purchase = {
  lineNumber: 1, date: '2026-12-01', description: 'Mercado', amount: 12,
  type: 'EXPENSE', paymentMethod: 'DEBIT', isDuplicate: false, categoryId: null,
};

test('duplicate rows start unchecked and keep distinct selection keys', () => {
  const [first, second] = editableRows({
    rows: [purchase, { ...purchase, isDuplicate: true }],
  }, 'income', 'expense');
  assert.equal(first.selected, true);
  assert.equal(second.selected, false);
  assert.notEqual(first.rowKey, second.rowKey);
  assert.equal(first.categoryId, 'expense');
});

test('changing type keeps the bank id and omits payment on income', () => {
  const [row] = editableRows({ rows: [{ ...purchase, pluggyId: 'bank-id' }] }, '', '');
  const income = flipRowType(row, 'STATEMENT', 'income', 'expense');
  assert.deepEqual(toTransaction(income), {
    pluggyId: 'bank-id', date: purchase.date, description: 'Mercado',
    type: 'INCOME', amount: 12, categoryId: 'income',
  });
  const manual = { ...income, categoryEditedManually: true, categoryId: 'custom' };
  const invoice = flipRowType(manual, 'INVOICE', 'income', 'expense');
  assert.equal(invoice.categoryId, 'custom');
  assert.equal(invoice.paymentMethod, 'CREDIT');
  assert.equal(flipRowType(income, 'STATEMENT', '', '').paymentMethod, 'DEBIT');
});
