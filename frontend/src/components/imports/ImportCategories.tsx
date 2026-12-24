import { useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { Category, TransactionType } from '../../types';
import type { CategoryInput } from '../../services/category.service';
import { getApiErrorMessage } from '../../services/api';
import { categoryNameSchema } from '../../schemas/category.schema';

interface Props {
  categories: Category[];
  defaultIncomeCategoryId: string;
  defaultExpenseCategoryId: string;
  handleDefaultCategoryChange: (type: TransactionType, id: string) => void;
  onCreateCategory: (input: CategoryInput) => Promise<Category>;
  onCreated: (created: Category) => void;
  hasRows: boolean;
  isBusy: boolean;
  handleInvertAllTypes: () => void;
}

export function ImportCategories({
  categories,
  defaultIncomeCategoryId,
  defaultExpenseCategoryId,
  handleDefaultCategoryChange,
  onCreateCategory,
  onCreated,
  hasRows,
  isBusy,
  handleInvertAllTypes,
}: Props) {
  const isCreatingCategoryRef = useRef(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [quickCategoryName, setQuickCategoryName] = useState('');
  const [quickCategoryError, setQuickCategoryError] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);

  async function saveQuickCategory() {
    if (isCreatingCategoryRef.current) return;
    const parsedName = categoryNameSchema.safeParse(quickCategoryName);
    if (!parsedName.success) {
      setQuickCategoryError(parsedName.error.issues[0]?.message ?? 'Informe um nome válido.');
      return;
    }

    isCreatingCategoryRef.current = true;
    setIsCreatingCategory(true);
    setQuickCategoryError('');
    try {
      const created = await onCreateCategory({
        name: parsedName.data,
        color: '#2563eb',
        budgetLimit: null,
      });
      onCreated(created);
      setQuickCategoryName('');
      setIsQuickCreateOpen(false);
    } catch (error) {
      setQuickCategoryError(getApiErrorMessage(error, 'Não foi possível cadastrar a categoria.'));
    } finally {
      isCreatingCategoryRef.current = false;
      setIsCreatingCategory(false);
    }
  }

  function handleQuickCategoryKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveQuickCategory();
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50/70 p-3.5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="min-w-0">
          <span className="mb-1 block text-xs font-medium text-emerald-800">Categoria padrão para Entradas</span>
          <select
            value={defaultIncomeCategoryId}
            onChange={(event) => handleDefaultCategoryChange('INCOME', event.target.value)}
            className="input-field min-h-10 bg-white py-1.5 text-sm"
          >
            <option value="">Selecione uma categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-xs font-medium text-red-800">Categoria padrão para Saídas</span>
          <select
            value={defaultExpenseCategoryId}
            onChange={(event) => handleDefaultCategoryChange('EXPENSE', event.target.value)}
            className="input-field min-h-10 bg-white py-1.5 text-sm"
          >
            <option value="">Selecione uma categoria</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setQuickCategoryName('');
            setQuickCategoryError('');
            setIsQuickCreateOpen((open) => !open);
          }}
          aria-expanded={isQuickCreateOpen}
          className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-primary-700 hover:bg-primary-50"
        >
          + Nova categoria
        </button>

        {hasRows && (
          <button
            type="button"
            disabled={isBusy}
            onClick={handleInvertAllTypes}
            className="btn-secondary min-h-9 px-3 py-1.5 text-xs"
          >
            <ArrowLeftRight size={14} /> Inverter entradas/saídas
          </button>
        )}
      </div>

      {categories.length === 0 && (
        <p className="text-xs text-amber-800">
          Você ainda não possui categorias cadastradas. Crie ao menos uma categoria acima antes de confirmar a importação.
        </p>
      )}

      {isQuickCreateOpen && (
        <div className="rounded-lg border border-gray-200 bg-white p-3">
          <label className="label-field text-xs" htmlFor="csv-quick-category-name">
            Nome da nova categoria
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="csv-quick-category-name"
              type="text"
              maxLength={50}
              value={quickCategoryName}
              onChange={(event) => {
                setQuickCategoryName(event.target.value);
                if (quickCategoryError) setQuickCategoryError('');
              }}
              onKeyDown={handleQuickCategoryKeyDown}
              disabled={isCreatingCategory}
              placeholder="Ex: Moradia"
              className="input-field min-h-10 flex-1 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isCreatingCategory}
                onClick={() => setIsQuickCreateOpen(false)}
                className="btn-secondary min-h-10 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isCreatingCategory}
                onClick={() => void saveQuickCategory()}
                className="btn-primary min-h-10 text-xs"
              >
                {isCreatingCategory ? 'Salvando...' : 'Salvar categoria'}
              </button>
            </div>
          </div>
          {quickCategoryError && (
            <p role="alert" className="error-text">
              {quickCategoryError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
