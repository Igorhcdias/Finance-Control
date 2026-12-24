from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from ..common.months import MONTHS, period
from . import repository

ZERO = Decimal(0)


def rounded(value):
    return float(value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def category_expenses(db, user_id, start, end):
    rows = repository.category_expenses(db, user_id, start, end)
    overall = sum((r[3] for r in rows), ZERO)
    return [
        {
            "categoryId": category_id,
            "categoryName": name,
            "categoryColor": color,
            "amount": amount,
            "percentage": rounded(amount / overall * 100) if overall else 0,
        }
        for category_id, name, color, amount in rows
    ]


def budget_progress(db, user_id, start, end, expenses=None):
    categories = repository.budget_categories(db, user_id)
    if expenses is None:
        expenses = category_expenses(db, user_id, start, end)
    spent = {c["categoryId"]: c["amount"] for c in expenses}
    result = []
    for c in categories:
        amount = spent.get(c.id, ZERO)
        status = "normal"
        if amount >= c.budgetLimit:
            status = "exceeded"
        elif amount >= c.budgetLimit * Decimal("0.8"):
            status = "warning"
        result.append({
            "categoryId": c.id,
            "categoryName": c.name,
            "categoryColor": c.color,
            "budgetLimit": c.budgetLimit,
            "amountSpent": amount,
            "spentPercentage": rounded(amount / c.budgetLimit * 100),
            "status": status,
        })
    return result


def _format_currency_brl(value):
    return "R$\xa0" + f"{value:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")


def spending_warnings(db, user_id, categories_by_month):
    warnings = []
    for (year, month), category_ids in sorted(categories_by_month.items()):
        start, end = period(date(year, month, 1))
        for category in budget_progress(db, user_id, start, end):
            if category["categoryId"] not in category_ids:
                continue
            if category["amountSpent"] > category["budgetLimit"]:
                warnings.append(
                    f"O orçamento de {category['categoryName']} em {MONTHS[month - 1]} de {year} foi ultrapassado: "
                    f"{_format_currency_brl(category['amountSpent'])} gastos para um limite de {_format_currency_brl(category['budgetLimit'])}."
                )
    return warnings
