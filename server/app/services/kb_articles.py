from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.auth import AuthContext
from app.core.enums import Category, Role
from app.core.schemas import KbArticleCreate, KbArticleUpdate
from app.db.models import KbArticle


class KbArticleNotFoundError(Exception):
    pass


class KbArticleAccessDeniedError(Exception):
    pass


@dataclass
class ScoredArticle:
    article: KbArticle
    score: float


def _authorize(auth_context: AuthContext | None) -> None:
    if auth_context is None:
        raise KbArticleAccessDeniedError("KB access denied")
    if auth_context.active_role is not Role.IT_ADMIN:
        raise KbArticleAccessDeniedError("KB access denied")


def _validate_required_text(value: str, field: str) -> None:
    if not value or not value.strip():
        raise ValueError(f"{field} must not be empty")


def _get_article(db: Session, article_id: int) -> KbArticle:
    article = db.get(KbArticle, article_id)
    if article is None:
        raise KbArticleNotFoundError(f"KB article {article_id} not found")
    return article


def create_article(
    db: Session, payload: KbArticleCreate, auth_context: AuthContext | None = None
) -> KbArticle:
    _authorize(auth_context)
    if auth_context is None:
        raise KbArticleAccessDeniedError("KB access denied")
    _validate_required_text(payload.title, "Title")
    _validate_required_text(payload.content, "Content")
    article = KbArticle(
        title=payload.title,
        content=payload.content,
        category=payload.category,
        search_keywords=payload.search_keywords,
        search_vector=payload.search_vector,
        is_published=payload.is_published,
        created_by=auth_context.user_id,
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return article


def list_articles(
    db: Session,
    category: Category | None = None,
    is_published: bool | None = None,
    query: str | None = None,
    limit: int | None = None,
    offset: int | None = None,
) -> tuple[list[KbArticle], int]:
    filters = []
    if category is not None:
        filters.append(KbArticle.category == category)
    if is_published is not None:
        filters.append(KbArticle.is_published == is_published)
    if query:
        normalized = _normalize_query(query)
        if normalized:
            pattern = f"%{normalized}%"
            filters.append(
                or_(
                    KbArticle.title.ilike(pattern),
                    KbArticle.content.ilike(pattern),
                    KbArticle.search_keywords.ilike(pattern),
                )
            )

    count_stmt = select(func.count()).select_from(KbArticle).where(*filters)
    total = db.execute(count_stmt).scalar_one()

    stmt = select(KbArticle).where(*filters)
    stmt = stmt.order_by(KbArticle.updated_at.desc(), KbArticle.id.desc())
    if offset:
        stmt = stmt.offset(offset)
    if limit:
        stmt = stmt.limit(limit)
    items = list(db.execute(stmt).scalars())
    return items, total


def get_article(db: Session, article_id: int) -> KbArticle:
    return _get_article(db, article_id)


def update_article(
    db: Session,
    article_id: int,
    payload: KbArticleUpdate,
    auth_context: AuthContext | None = None,
) -> KbArticle:
    _authorize(auth_context)
    article = _get_article(db, article_id)

    if payload.title is not None:
        _validate_required_text(payload.title, "Title")
        article.title = payload.title
    if payload.content is not None:
        _validate_required_text(payload.content, "Content")
        article.content = payload.content
    if payload.category is not None:
        article.category = payload.category
    if payload.search_keywords is not None:
        article.search_keywords = payload.search_keywords
    if payload.search_vector is not None:
        article.search_vector = payload.search_vector
    if payload.is_published is not None:
        article.is_published = payload.is_published

    db.commit()
    db.refresh(article)
    return article


def _normalize_query(query: str) -> str:
    return " ".join(query.strip().lower().split())


def _tokenize(query: str) -> list[str]:
    return [token for token in query.split(" ") if token]


def _score_text(haystack: str | None, query: str, tokens: list[str]) -> float:
    if not haystack:
        return 0.0
    text = haystack.lower()
    score = 0.0
    if query in text:
        score += 1.0
    for token in tokens:
        if token in text:
            score += 1.0
    return score


def suggest_articles(
    db: Session, query: str, category: Category | None = None, limit: int = 5
) -> list[KbArticle]:
    normalized = _normalize_query(query)
    if len(normalized) < 2:
        return []
    tokens = _tokenize(normalized)
    if not tokens:
        return []

    stmt = select(KbArticle).where(KbArticle.is_published.is_(True))
    if category is not None:
        stmt = stmt.where(KbArticle.category == category)

    articles = list(db.execute(stmt).scalars())
    scored: list[ScoredArticle] = []
    for article in articles:
        title_score = _score_text(article.title, normalized, tokens)
        keyword_score = _score_text(article.search_keywords, normalized, tokens)
        content_score = _score_text(article.content, normalized, tokens)
        score = title_score * 3 + keyword_score * 2 + content_score
        if score <= 0:
            continue
        scored.append(ScoredArticle(article=article, score=score))

    scored.sort(key=lambda item: (-item.score, item.article.id))
    return [item.article for item in scored[:limit]]
