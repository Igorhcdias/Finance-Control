from sqlalchemy import func, select
from ..models import Category, Transaction


def category_expenses(db, user_id, start, end):
    amount = func.sum(Transaction.amount)
    return db.execute(select(Category.id, Category.name, Category.color, amount).join(Transaction, Transaction.categoryId == Category.id).where(Transaction.userId == user_id, Transaction.type == "EXPENSE", Transaction.date >= start, Transaction.date <= end).group_by(Category.id, Category.name, Category.color).order_by(amount.desc())).all()


def budget_categories(db, user_id):
    return db.scalars(select(Category).where(Category.userId == user_id, Category.budgetLimit > 0).order_by(Category.name)).all()
