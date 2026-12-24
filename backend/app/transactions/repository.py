from sqlalchemy.exc import IntegrityError
from ..errors import AppError
from sqlalchemy import select, func
from ..models import Transaction


def transaction_query(user_id, filters):
    query = select(Transaction).where(Transaction.userId == user_id)
    for name in ("type", "categoryId"):
        value = getattr(filters, name, None)
        if value is not None:
            query = query.where(getattr(Transaction, name) == str(value))
    if filters.search:
        # Escape wildcard characters: Prisma contains uses literal substrings.
        text = filters.search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(Transaction.description.ilike(f"%{text}%", escape="\\"))
    if filters.startDate:
        query = query.where(Transaction.date >= filters.startDate)
    if filters.endDate:
        query = query.where(Transaction.date <= filters.endDate)
    return query


def list_page(db, user_id, filters):
    query = transaction_query(user_id, filters)
    total = db.scalar(select(func.count()).select_from(query.subquery()))
    items = db.scalars(query.order_by(Transaction.date.desc()).offset((filters.page - 1) * filters.pageSize).limit(filters.pageSize)).all()
    return total, items


def find_signatures_in_range(db, user_id, start_date, end_date):
    query = select(Transaction.date, Transaction.amount, Transaction.type, Transaction.description).where(
        Transaction.userId == user_id,
        Transaction.date >= start_date,
        Transaction.date <= end_date,
    )
    return list(db.execute(query).all())


def find_existing_ids(db, user_id, keys):
    if not keys:
        return set()
    return set(db.scalars(select(Transaction.id).where(
        Transaction.userId == user_id, Transaction.id.in_(keys)
    )))


def save_batch(db, records, has_external_ids):
    db.add_all(records)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if has_external_ids and (
            getattr(exc.orig, "sqlstate", None) == "23505"
            or "UNIQUE constraint failed: transactions.id" in str(exc.orig)
        ):
            raise AppError("Movimentação já importada. Atualize a prévia.", 409) from None
        raise
