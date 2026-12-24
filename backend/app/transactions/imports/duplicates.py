from collections import Counter

from ...common.values import money
from ..csv_parser import normalize_text


def signature(day, amount, kind, description):
    return day, money(amount), kind, normalize_text(description)


def classify(rows, imported, existing):
    remaining = Counter(signature(*record) for record in existing)

    def exact(row):
        identity = row.get("identity")
        return identity is not None and identity.key in imported

    # Reserve exact matches before assigning similar purchases by signature.
    for row in sorted(rows, key=lambda row: not exact(row)):
        key = signature(row["date"], row["amount"], row["type"], row["description"])
        matched = exact(row)
        duplicate = remaining[key] > 0
        if duplicate:
            remaining[key] -= 1
        yield row, matched, duplicate
