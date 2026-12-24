from collections.abc import Callable
from decimal import Decimal

from ...categories import repository as category_repository
from .. import repository
from ..csv_parser import normalize_text
from .duplicates import classify
from .contracts import PreviewBatch


def review[T](db, user_id, data: T, source: Callable[[str, T], PreviewBatch]):
    parsed = source(user_id, data)
    keys = [row["identity"].key for row in parsed.rows if row.get("identity")]
    imported = repository.find_existing_ids(db, user_id, keys)
    categories = category_repository.list_for_user(db, user_id)
    category_map = {normalize_text(cat.name): cat.id for cat in categories}

    existing = []
    if parsed.rows:
        dates = [row["date"] for row in parsed.rows]
        existing = repository.find_signatures_in_range(db, user_id, min(dates), max(dates))

    preview_rows = []
    income_count = 0
    expense_count = 0
    income_total = Decimal("0.00")
    expense_total = Decimal("0.00")
    duplicate_count = 0

    for row, matched, is_duplicate in classify(parsed.rows, imported, existing):
        suggested = row["suggestedCategoryName"]
        matched_category_id = category_map.get(normalize_text(suggested)) if suggested else None
        identity = row.get("identity")
        if matched and identity:
            parsed.errors.append({"lineNumber": row["lineNumber"], "reason": identity.duplicate_reason, "rawText": ""})
            continue
        if is_duplicate:
            duplicate_count += 1

        if row["type"] == "INCOME":
            income_count += 1
            income_total += row["amount"]
        else:
            expense_count += 1
            expense_total += row["amount"]

        preview_rows.append(
            {
                **(identity.fields if identity else {}),
                "lineNumber": row["lineNumber"],
                "date": row["date"].isoformat(),
                "description": row["description"],
                "amount": float(row["amount"]),
                "type": row["type"],
                "paymentMethod": row["paymentMethod"],
                "suggestedCategoryName": suggested,
                "categoryId": matched_category_id,
                "isDuplicate": is_duplicate,
            }
        )

    return {
        "sourceType": data.sourceType,
        "detectedDelimiter": parsed.detectedDelimiter,
        "headers": parsed.headers,
        "detectedMapping": parsed.detectedMapping,
        "rows": preview_rows,
        "errors": parsed.errors,
        "summary": {
            "totalRows": len(preview_rows),
            "incomeCount": income_count,
            "expenseCount": expense_count,
            "incomeTotal": float(income_total),
            "expenseTotal": float(expense_total),
            "duplicateCount": duplicate_count,
            "errorCount": len(parsed.errors),
        },
    }
