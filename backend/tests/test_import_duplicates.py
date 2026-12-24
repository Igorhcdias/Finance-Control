from datetime import date
from decimal import Decimal
from uuid import NAMESPACE_URL, uuid5

from app.transactions.imports.duplicates import classify
from app.transactions.imports.sources import extract_identity


def test_exact_match_reserves_signature_before_similar_purchase():
    purchase = dict(date=date(2026, 11, 1), amount=Decimal("12.50"), type="EXPENSE", description="Mercado")
    identity = extract_identity("owner", {"pluggyId": "bank-id"})
    known = dict(purchase, identity=identity)
    stored = [(purchase["date"], purchase["amount"], "EXPENSE", "MERCADO")]

    result = list(classify([purchase, known], {identity.key}, stored))

    assert result == [(known, True, True), (purchase, False, False)]


def test_legacy_identity_is_owner_scoped():
    identity = extract_identity("owner", {"pluggyId": "bank-id"})
    assert identity.key == str(uuid5(NAMESPACE_URL, "pluggy:owner:bank-id"))
    assert identity.key != extract_identity("other", {"pluggyId": "bank-id"}).key
    assert extract_identity("owner", {}) is None
