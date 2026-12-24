from uuid import NAMESPACE_URL, uuid5

from .. import pluggy
from ..csv_parser import parse_csv_transactions
from ..schemas import BankPreview, CsvPreviewRequest
from .contracts import ExternalIdentity, PreviewBatch


def extract_identity(user_id, values):
    external_id = values.pop("pluggyId", None)
    if external_id:
        key = str(uuid5(NAMESPACE_URL, f"pluggy:{user_id}:{external_id}"))
        return ExternalIdentity(key, {"pluggyId": external_id}, "Já importado pelo Inter.")


def csv_source(user_id: str, data: CsvPreviewRequest) -> PreviewBatch:
    return PreviewBatch(**parse_csv_transactions(
        data.csvContent,
        data.sourceType,
        data.columnMapping.model_dump() if data.columnMapping else None,
    ))


def inter_source(user_id: str, data: BankPreview) -> PreviewBatch:
    parsed = pluggy.fetch(user_id, data)
    rows = [dict(row) for row in parsed["rows"]]
    for row in rows:
        identity = extract_identity(user_id, row)
        if identity:
            row["identity"] = identity
    return PreviewBatch(**{**parsed, "rows": rows})
