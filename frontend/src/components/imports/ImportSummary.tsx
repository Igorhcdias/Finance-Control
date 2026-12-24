import { ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import type { summarizeSelectedRows } from '../../utils/csv';

interface Props {
  total: number;
  summary: ReturnType<typeof summarizeSelectedRows>;
}

export function ImportSummary({
  total,
  summary,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
          <ArrowUpCircle size={16} aria-hidden="true" />
          Entradas selecionadas ({summary.incomeCount})
        </div>
        <p className="mt-1 text-lg font-semibold text-emerald-700">{formatCurrency(summary.incomeTotal)}</p>
      </div>
      <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
        <div className="flex items-center gap-2 text-xs font-medium text-red-800">
          <ArrowDownCircle size={16} aria-hidden="true" />
          Saídas selecionadas ({summary.expenseCount})
        </div>
        <p className="mt-1 text-lg font-semibold text-red-600">{formatCurrency(summary.expenseTotal)}</p>
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-3.5">
        <p className="text-xs font-medium text-gray-600">Lançamentos a importar</p>
        <p className="mt-1 text-lg font-semibold text-gray-900">
          {summary.selectedCount} <span className="text-sm font-normal text-gray-500">de {total}</span>
        </p>
        {summary.missingCategoryCount > 0 && (
          <p className="mt-0.5 text-xs text-amber-700">
            {summary.missingCategoryCount} selecionado(s) sem categoria
          </p>
        )}
      </div>
    </div>
  );
}
