from collections import defaultdict
from decimal import Decimal

from ...budgets.service import spending_warnings
from ...categories import repository as category_repository
from ...common.values import data_dict
from ...errors import AppError
from ...models import Transaction
from .. import repository
from .sources import extract_identity


def import_transactions(db, user_id, data):
    category_ids = {str(item.categoryId) for item in data.items}
    owned_ids = category_repository.find_ids_for_user(db, category_ids, user_id)
    if owned_ids != category_ids:
        raise AppError("Categoria informada não existe ou não pertence a este usuário", 422)

    records = []
    income_count = 0
    expense_count = 0
    income_total = Decimal("0.00")
    expense_total = Decimal("0.00")
    expense_categories_by_month: dict[tuple[int, int], set[str]] = defaultdict(set)

    for item in data.items:
        values = data_dict(item)
        identity = extract_identity(user_id, values)
        if identity:
            values["id"] = identity.key
        if values["type"] == "INCOME":
            values["paymentMethod"] = None
            income_count += 1
            income_total += values["amount"]
        else:
            expense_count += 1
            expense_total += values["amount"]
            expense_categories_by_month[(values["date"].year, values["date"].month)].add(values["categoryId"])

        records.append(Transaction(userId=user_id, **values))

    repository.save_batch(db, records, any(record.id for record in records))

    budget_warnings: list[str] = []
    if expense_categories_by_month:
        try:
            budget_warnings = spending_warnings(db, user_id, expense_categories_by_month)
        except Exception:
            db.rollback()
            budget_warnings = [
                "Não foi possível consultar o orçamento das categorias agora. Confira o acompanhamento no dashboard."
            ]

    return {
        "importedCount": len(records),
        "incomeCount": income_count,
        "expenseCount": expense_count,
        "incomeTotal": float(income_total),
        "expenseTotal": float(expense_total),
        "budgetWarnings": budget_warnings,
    }
