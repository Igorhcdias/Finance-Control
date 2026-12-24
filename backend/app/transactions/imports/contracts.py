from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import NotRequired, TypedDict


@dataclass(frozen=True)
class ExternalIdentity:
    key: str
    fields: dict
    duplicate_reason: str


class PreviewRow(TypedDict):
    lineNumber: int
    date: date
    description: str
    amount: Decimal
    type: str
    paymentMethod: str | None
    suggestedCategoryName: str | None
    identity: NotRequired[ExternalIdentity]


@dataclass
class PreviewBatch:
    rows: list[PreviewRow]
    errors: list[dict]
    headers: list[str]
    detectedMapping: dict
    detectedDelimiter: str
