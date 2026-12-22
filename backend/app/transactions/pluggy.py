"""Read-only access to the configured personal MeuPluggy connection."""
from datetime import date
from decimal import Decimal
from uuid import UUID

import httpx

from ..config import get_settings
from ..errors import AppError
from .csv_parser import normalize_text


def pages(client, path, **params):
    url = path
    for page in range(1, 101):
        payload = client.get(url, params=params or None).raise_for_status().json()
        yield from payload["results"]
        if path == "/v2/transactions":
            cursor = payload.get("next")
            if not cursor:
                return
            if not cursor.startswith("?"):
                raise ValueError()
            url, params = path + cursor, {}
        elif page < payload.get("totalPages", 1):
            params["page"] = page + 1
        else:
            return
    raise AppError("Consulta extensa demais para uma prévia.", 422)


def fetch(user, query=None):
    settings = get_settings()
    if not settings.pluggy_owner_id:
        raise AppError("Configure PLUGGY_OWNER_ID no backend e reinicie o servidor.", 503)
    if settings.pluggy_owner_id != user:
        raise AppError("Conexão bancária indisponível para este usuário.", 403)
    if query and query.sourceType == "STATEMENT":
        if not query.startDate or not query.endDate or not 0 <= (query.endDate - query.startDate).days < 366:
            raise AppError("Informe um período válido de até 366 dias.", 422)
    elif query and not query.billId:
        raise AppError("Escolha uma fatura.", 422)
    try:
        with httpx.Client(base_url="https://api.pluggy.ai", timeout=12) as client:
            auth = client.post("/auth", json={
                "clientId": settings.pluggy_client_id.get_secret_value(),
                "clientSecret": settings.pluggy_client_secret.get_secret_value(),
            }).raise_for_status().json()
            client.headers["X-API-KEY"] = auth["apiKey"]
            return read_inter(client, str(UUID(settings.pluggy_item_id)), query)
    except httpx.HTTPStatusError as exc:
        raise AppError(f"Pluggy respondeu HTTP {exc.response.status_code}. Verifique a conexão.", 502) from None
    except (httpx.HTTPError, KeyError, ValueError, TypeError, ArithmeticError, AttributeError):
        raise AppError("Não foi possível ler os dados da Pluggy. Tente novamente.", 502) from None


def read_inter(client, item, query):
    invoice = not query or query.sourceType == "INVOICE"
    kind = "CREDIT" if invoice else "BANK"
    accounts = [a for a in pages(client, "/accounts", itemId=item)
                if a["itemId"] == item and a["type"] == kind]
    if not accounts:
        raise AppError("Conta ou cartão Inter não encontrado nessa conexão.", 404)
    if invoice:
        bills = {b["id"]: (a["id"], b["dueDate"][:10]) for a in accounts
                 for b in pages(client, "/bills", accountId=a["id"])}
        if not query:
            return sorted([{"id": key, "due": due} for key, (_, due) in bills.items()],
                          key=lambda b: b["due"], reverse=True)
        bill = str(query.billId)
        if bill not in bills:
            raise AppError("Fatura não encontrada.", 404)
        sources = [bills[bill][0]]
        filters = {}
    else:
        sources = [a["id"] for a in accounts]
        filters = {"dateFrom": query.startDate.isoformat(), "dateTo": query.endDate.isoformat()}

    rows, errors, seen = [], [], set()
    for account in sources:
        for tx in pages(client, "/v2/transactions", accountId=account, **filters):
            if tx["accountId"] != account or tx["id"] in seen:
                continue
            if invoice and (tx.get("creditCardMetadata") or {}).get("billId") != bill:
                continue
            day = date.fromisoformat(tx["date"][:10])
            if not invoice and not query.startDate <= day <= query.endDate:
                continue
            seen.add(tx["id"])
            row, reason = convert(tx, day, invoice, len(seen))
            if reason:
                errors.append({"lineNumber": len(seen), "reason": reason, "rawText": ""})
            else:
                rows.append(row)
    if len(rows) > 1000:
        raise AppError("Mais de 1.000 lançamentos. Reduza o período.", 422)
    return dict(rows=rows, errors=errors, headers=[], detectedMapping={}, detectedDelimiter="")


def convert(tx, day, invoice, number):
    description = (tx.get("description") or "").strip()[:255]
    text = normalize_text(description)
    category = tx.get("category") or ""
    amount = abs(Decimal(str(tx["amount"]))).quantize(Decimal("0.01"))
    if tx.get("currencyCode") != "BRL" or not amount or tx["type"] not in ("DEBIT", "CREDIT"):
        return None, "Moeda, tipo ou valor incompatível."
    if tx.get("status") == "PENDING":
        return None, "Movimentação pendente."
    operation = normalize_text(tx.get("operationType") or "")
    if (operation in ("credit card payment", "pagamento fatura", "pagamento de fatura")
            or normalize_text(category) in ("credit card payment", "pagamento de cartao de credito")
            or ("fatura" in text and any(word in text for word in ("pag", "pgto", "pgt")))
            or (invoice and tx["type"] == "CREDIT" and text in ("pagamento recebido", "pagamento efetuado", "pagamento"))):
        return None, "Pagamento de fatura ignorado para evitar dupla contagem."
    expense = tx["type"] == "DEBIT"
    suggestions = {"groceries": "Alimentação", "restaurants": "Alimentação",
                   "transportation": "Transporte", "salary": "Salário", "pharmacy": "Saúde"}
    return dict(pluggyId=str(UUID(tx["id"])), lineNumber=number, date=day,
                description=description if len(description) >= 2 else "Banco Inter",
                amount=amount, type="EXPENSE" if expense else "INCOME",
                paymentMethod=("CREDIT" if invoice else "DEBIT") if expense else None,
                suggestedCategoryName=suggestions.get(normalize_text(category), category or None)), None
