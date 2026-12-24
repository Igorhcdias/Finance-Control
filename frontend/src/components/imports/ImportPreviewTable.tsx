import { AlertTriangle, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import type { Category, PaymentMethod } from '../../types';
import type { useImportSelection } from './useImportSelection';
import { formatCurrency, formatDate } from '../../utils/format';

interface Props {
  categories: Category[];
  selection: ReturnType<typeof useImportSelection>['table'];
}

export function ImportPreviewTable({
  categories,
  selection,
}: Props) {
  const {
    countsByType, typeFilter, setTypeFilter, visibleRows, allVisibleSelected,
    toggleSelectAllVisible, toggleRowSelection, handleToggleRowType,
    handleRowCategoryChange, handleRowPaymentChange,
  } = selection;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-gray-100 p-1" role="tablist" aria-label="Filtrar prévia por tipo">
          {([
            ['ALL', `Todos (${countsByType.all})`],
            ['INCOME', `Entradas (${countsByType.income})`],
            ['EXPENSE', `Saídas (${countsByType.expense})`],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={typeFilter === value}
              onClick={() => setTypeFilter(value)}
              className={`min-h-9 rounded-md px-3 text-xs font-medium transition-colors ${
                typeFilter === value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            onChange={toggleSelectAllVisible}
            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          Selecionar todos visíveis
        </label>
      </div>

      <div className="max-h-80 overflow-y-auto rounded-xl border border-gray-200 bg-white">
        <div className="hidden md:block">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50 text-gray-600">
              <tr>
                <th className="w-10 px-3 py-2.5 text-center">
                  <span className="sr-only">Selecionar</span>
                </th>
                <th className="px-3 py-2.5 font-medium">Data</th>
                <th className="px-3 py-2.5 font-medium">Descrição</th>
                <th className="px-3 py-2.5 font-medium">Tipo</th>
                <th className="px-3 py-2.5 font-medium">Categoria</th>
                <th className="px-3 py-2.5 font-medium">Pagamento</th>
                <th className="px-3 py-2.5 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRows.map((row) => (
                <tr key={row.rowKey} className={row.selected ? 'bg-white' : 'bg-gray-50/70 opacity-70'}>
                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={() => toggleRowSelection(row.rowKey)}
                      aria-label={`Selecionar ${row.description}`}
                      className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-gray-600">{formatDate(row.date)}</td>
                  <td className="max-w-xs px-3 py-2.5">
                    <p className="break-words font-medium text-gray-900">{row.description}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {row.isDuplicate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          <AlertTriangle size={11} aria-hidden="true" /> Possível duplicado
                        </span>
                      )}
                      {row.suggestedCategoryName && !row.categoryEditedManually && !row.categoryId && (
                        <span className="text-[11px] text-gray-500">
                          Sugestão: {row.suggestedCategoryName}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRowType(row.rowKey)}
                      title="Clique para alternar entre Entrada e Saída"
                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        row.type === 'INCOME'
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {row.type === 'INCOME' ? (
                        <>
                          <ArrowUpCircle size={12} aria-hidden="true" /> Entrada
                        </>
                      ) : (
                        <>
                          <ArrowDownCircle size={12} aria-hidden="true" /> Saída
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      aria-label={`Categoria de ${row.description}`}
                      value={row.categoryId}
                      onChange={(event) => handleRowCategoryChange(row.rowKey, event.target.value)}
                      className={`input-field min-h-9 min-w-[140px] py-1 text-xs ${
                        row.selected && !row.categoryId ? 'border-amber-400 bg-amber-50/40' : ''
                      }`}
                    >
                      <option value="">Selecione</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    {row.type === 'EXPENSE' ? (
                      <select
                        aria-label={`Pagamento de ${row.description}`}
                        value={row.paymentMethod}
                        onChange={(event) =>
                          handleRowPaymentChange(row.rowKey, event.target.value as PaymentMethod | '')
                        }
                        className="input-field min-h-9 min-w-[110px] py-1 text-xs"
                      >
                        <option value="">Não informado</option>
                        <option value="DEBIT">Débito</option>
                        <option value="CREDIT">Crédito</option>
                      </select>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-3 py-2.5 text-right font-semibold ${
                      row.type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {row.type === 'INCOME' ? '+' : '−'} {formatCurrency(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-gray-100 md:hidden">
          {visibleRows.map((row) => (
            <div key={row.rowKey} className={`space-y-2.5 p-3 ${row.selected ? 'bg-white' : 'bg-gray-50/70 opacity-70'}`}>
              <div className="flex items-start justify-between gap-2">
                <label className="flex min-w-0 items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={row.selected}
                    onChange={() => toggleRowSelection(row.rowKey)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-primary-600"
                  />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-gray-900">{row.description}</p>
                    <p className="text-xs text-gray-500">{formatDate(row.date)}</p>
                  </div>
                </label>
                <span
                  className={`shrink-0 text-sm font-semibold ${
                    row.type === 'INCOME' ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {row.type === 'INCOME' ? '+' : '−'} {formatCurrency(row.amount)}
                </span>
              </div>

              {row.isDuplicate && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  <AlertTriangle size={11} aria-hidden="true" /> Possível duplicado
                </span>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleToggleRowType(row.rowKey)}
                  className={`inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium ${
                    row.type === 'INCOME' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {row.type === 'INCOME' ? 'Entrada (alterar)' : 'Saída (alterar)'}
                </button>
                <select
                  aria-label={`Categoria de ${row.description}`}
                  value={row.categoryId}
                  onChange={(event) => handleRowCategoryChange(row.rowKey, event.target.value)}
                  className={`input-field min-h-9 py-1 text-xs ${
                    row.selected && !row.categoryId ? 'border-amber-400 bg-amber-50/40' : ''
                  }`}
                >
                  <option value="">Categoria</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {row.type === 'EXPENSE' && (
                  <select
                    aria-label={`Pagamento de ${row.description}`}
                    value={row.paymentMethod}
                    onChange={(event) =>
                      handleRowPaymentChange(row.rowKey, event.target.value as PaymentMethod | '')
                    }
                    className="input-field min-h-9 py-1 text-xs"
                  >
                    <option value="">Não informado</option>
                    <option value="DEBIT">Débito</option>
                    <option value="CREDIT">Crédito</option>
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
