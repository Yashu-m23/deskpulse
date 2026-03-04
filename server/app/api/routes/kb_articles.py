from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Category, Role
from app.core.schemas import (
    KbArticleCreate,
    KbArticleListResponse,
    KbArticleRead,
    KbArticleSuggestResponse,
    KbArticleUpdate,
)
from app.db.session import get_db
from app.services import kb_articles as kb_service

router = APIRouter(tags=["kb-articles"], prefix="/kb-articles")


def _handle_service_error(exc: Exception) -> HTTPException:
    if isinstance(exc, kb_service.KbArticleNotFoundError):
        return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    if isinstance(exc, kb_service.KbArticleAccessDeniedError):
        return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
    return HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("", response_model=KbArticleRead)
def create_article(
    payload: KbArticleCreate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> KbArticleRead:
    try:
        article = kb_service.create_article(db, payload, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return KbArticleRead.model_validate(article)


@router.get("", response_model=KbArticleListResponse)
def list_articles(
    category: Category | None = None,
    is_published: bool | None = None,
    query: str | None = None,
    limit: int | None = None,
    offset: int | None = None,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> KbArticleListResponse:
    try:
        effective_published = is_published if auth_context.active_role is Role.IT_ADMIN else True
        articles, total = kb_service.list_articles(
            db,
            category=category,
            is_published=effective_published,
            query=query,
            limit=limit,
            offset=offset,
        )
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items = [KbArticleRead.model_validate(article) for article in articles]
    resolved_limit = limit if limit is not None else len(items)
    resolved_offset = offset if offset is not None else 0
    return KbArticleListResponse(
        items=items, total=total, limit=resolved_limit, offset=resolved_offset
    )


@router.get("/suggest", response_model=KbArticleSuggestResponse)
def suggest_articles(
    query: str,
    category: Category | None = None,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> KbArticleSuggestResponse:
    del auth_context
    try:
        articles = kb_service.suggest_articles(db, query=query, category=category)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    items = [KbArticleRead.model_validate(article) for article in articles]
    return KbArticleSuggestResponse(items=items, total=len(items))


@router.get("/{article_id}", response_model=KbArticleRead)
def get_article(
    article_id: int,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(
        require_roles(Role.EMPLOYEE, Role.SUPPORT_AGENT, Role.TEAM_LEAD, Role.IT_ADMIN)
    ),
) -> KbArticleRead:
    try:
        article = kb_service.get_article(db, article_id)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    if not article.is_published and auth_context.active_role is not Role.IT_ADMIN:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="KB article not found")
    return KbArticleRead.model_validate(article)


@router.patch("/{article_id}", response_model=KbArticleRead)
def update_article(
    article_id: int,
    payload: KbArticleUpdate,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> KbArticleRead:
    try:
        article = kb_service.update_article(db, article_id, payload, auth_context=auth_context)
    except Exception as exc:  # noqa: BLE001
        raise _handle_service_error(exc) from exc
    return KbArticleRead.model_validate(article)
