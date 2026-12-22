from datetime import date
from uuid import uuid4

import httpx
import pytest

from app.errors import AppError
from app.transactions import pluggy
from app.transactions.schemas import BankPreview


def test_scope(monkeypatch):
    monkeypatch.setattr(pluggy.get_settings(), "pluggy_owner_id", "owner")
    with pytest.raises(AppError) as err:
        pluggy.fetch("someone-else")
    assert err.value.status == 403


def transaction(**kwargs):
    return dict({"id": str(uuid4()), "accountId": "card", "description": "Mercado",
                 "type": "DEBIT", "date": "2026-11-15", "amount": 11.20,
                 "currencyCode": "BRL", "category": "Groceries"}, **kwargs)


def test_card_cursor_and_filter():
    target = str(uuid4())

    def respond(req):
        params = req.url.params
        if req.url.path == "/accounts":
            data = {"results": [{"itemId": "mine", "type": "CREDIT", "id": "card"}]}
        elif req.url.path == "/bills":
            data = {"results": [{"id": target, "dueDate": "2026-12-10"}]}
        elif "after" not in params:
            data = {"results": [transaction()], "next": "?accountId=card&after=page2"}
        else:
            assert params["after"] == "page2"
            row = transaction(creditCardMetadata={"billId": target})
            data = {"results": [row, row, dict(row, id=str(uuid4()), description="Pagamento de fatura")]}
        return httpx.Response(200, json=data)

    with httpx.Client(transport=httpx.MockTransport(respond), base_url="https://example.org") as api:
        result = pluggy.read_inter(api, "mine", BankPreview(sourceType="INVOICE", billId=target))
    assert len(result["rows"]) == len(result["errors"]) == 1
    assert result["rows"][0]["paymentMethod"] == "CREDIT"
    assert result["rows"][0]["type"] == "EXPENSE"


def test_import_once(client, auth, category, monkeypatch):
    row, _ = pluggy.convert(transaction(), date(2026, 11, 15), False, 1)
    monkeypatch.setattr(pluggy, "fetch", lambda *_: dict(rows=[row], errors=[], headers=[],
                                                         detectedMapping={}, detectedDelimiter=""))
    def preview():
        return client.post("/api/transactions/inter/preview", headers=auth, json={
            "sourceType": "STATEMENT", "startDate": "2026-11-01", "endDate": "2026-11-30"
        }).json()["rows"]

    data = preview()[0]
    assert data["categoryId"] == category["id"]
    assert client.get("/api/transactions", headers=auth).json()["pagination"]["total"] == 0
    data["description"] = "Editada"
    for code in (201, 409):
        result = client.post("/api/transactions/import", headers=auth, json={"items": [data]})
        assert result.status_code == code, result.text
    assert preview() == []
    assert client.get("/api/transactions", headers=auth).json()["pagination"]["total"] == 1
