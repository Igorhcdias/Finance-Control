import { api } from './api';
import {
  CsvImportResponse,
  CsvPreviewRequest,
  CsvPreviewResponse,
  PaginatedResponse,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';

export interface TransactionInput {
  paymentMethod?: PaymentMethod;
  description: string;
  amount: number;
  type: TransactionType;
  date: string;
  categoryId: string;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export type InterQuery =
  | { sourceType: 'INVOICE'; billId: string }
  | { sourceType: 'STATEMENT'; startDate: string; endDate: string };

export const transactionService = {
  async interBills() {
    return (await api.get<{ id: string; due: string }[]>('/transactions/inter/bills')).data;
  },

  async previewInter(query: InterQuery) {
    return (await api.post<CsvPreviewResponse>('/transactions/inter/preview', query, { timeout: 60000 })).data;
  },

  async list(filters: TransactionFilters = {}): Promise<PaginatedResponse<Transaction>> {
    const { data } = await api.get<PaginatedResponse<Transaction>>('/transactions', {
      params: filters,
    });
    return data;
  },

  async create(input: TransactionInput): Promise<Transaction> {
    const { data } = await api.post<Transaction>('/transactions', input);
    return data;
  },

  async update(id: string, input: Partial<TransactionInput>): Promise<Transaction> {
    const { data } = await api.put<Transaction>(`/transactions/${id}`, input);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/transactions/${id}`);
  },

  async previewCsv(payload: CsvPreviewRequest): Promise<CsvPreviewResponse> {
    const { data } = await api.post<CsvPreviewResponse>('/transactions/import/preview', payload);
    return data;
  },

  async importTransactions(items: TransactionInput[]): Promise<CsvImportResponse> {
    const { data } = await api.post<CsvImportResponse>('/transactions/import', { items });
    return data;
  },
};
