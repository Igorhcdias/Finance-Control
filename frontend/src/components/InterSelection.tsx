import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService, type InterQuery } from '../services/transaction.service';
import { getApiErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';

interface Props {
  source: InterQuery['sourceType'];
  busy: boolean;
  onPreview: (query: InterQuery, label: string) => Promise<void>;
}

export function InterSelection({ source, busy, onPreview }: Props) {
  const { user } = useAuth();
  const today = new Date().toLocaleDateString('sv-SE');
  const [start, setStart] = useState(today.slice(0, 8) + '01');
  const [end, setEnd] = useState(today);
  const [bills, setBills] = useState<{ id: string; due: string }[]>([]);
  const [billId, setBillId] = useState('');
  const [notice, setNotice] = useState('');
  const invoice = source === 'INVOICE';
  const bill = bills.find(b => b.id === billId);

  useEffect(() => {
    if (!invoice) return;
    let active = true;
    setNotice('Consultando faturas…');
    setBillId('');
    transactionService.interBills().then(items => {
      if (!active) return;
      setBills(items);
      setNotice(items.length ? '' : 'Nenhuma fatura disponível.');
    }).catch(error => {
      if (active) setNotice(getApiErrorMessage(error, 'Falha ao consultar faturas.'));
    });
    return () => { active = false; };
  }, [invoice]);

  function preview() {
    if (!invoice) {
      void onPreview({ sourceType: 'STATEMENT', startDate: start, endDate: end },
        'Inter · Extrato de ' + formatDate(start) + ' a ' + formatDate(end));
    } else if (bill) {
      void onPreview({ sourceType: 'INVOICE', billId }, 'Inter · Fatura de ' + formatDate(bill.due));
    }
  }

  return (
    <fieldset disabled={busy} className="space-y-4 rounded-xl border border-gray-200 p-4">
      {invoice ? notice ? <p role="status">{notice}</p> : (
        <label className="block">Vencimento da fatura
          <select className="input-field" value={billId} onChange={e => setBillId(e.target.value)}>
            <option value="">Escolha uma fatura</option>
            {bills.map(b => <option key={b.id} value={b.id}>{formatDate(b.due)}</option>)}
          </select>
        </label>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label>De<input className="input-field" type="date" value={start} max={end} onChange={e => setStart(e.target.value)} /></label>
          <label>Até<input className="input-field" type="date" value={end} min={start} onChange={e => setEnd(e.target.value)} /></label>
        </div>
      )}
      <p className="text-sm text-gray-600">Consulta os dados disponíveis no Meu Pluggy. Revise as categorias antes de salvar. Pagamentos de fatura identificados e lançamentos pendentes ficam fora da seleção.</p>
      <button type="button" className="btn-primary" onClick={preview}
        disabled={busy || (invoice ? !bill : !start || !end || start > end)}>
        {busy ? 'Consultando…' : 'Revisar lançamentos'}
      </button>
      <details className="text-xs text-gray-600">
        <summary className="cursor-pointer">Configurar acesso pessoal</summary>
        No backend/.env, defina o usuário autorizado e reinicie o backend.
        <code className="block break-all">PLUGGY_OWNER_ID={user?.id}</code>
      </details>
    </fieldset>
  );
}
