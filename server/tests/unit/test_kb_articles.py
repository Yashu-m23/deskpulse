from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.enums import Category
from app.db.base import Base
from app.db.models import KbArticle
from app.services import kb_articles


def _setup_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autocommit=False, autoflush=False)


def _seed_article(db, **kwargs) -> KbArticle:
    article = KbArticle(
        title=kwargs.get("title", "Default"),
        content=kwargs.get("content", "Default content"),
        category=kwargs.get("category", Category.HARDWARE),
        search_keywords=kwargs.get("search_keywords"),
        search_vector=None,
        is_published=kwargs.get("is_published", True),
        created_by=1,
    )
    db.add(article)
    db.commit()
    return article


def test_suggest_title_scores_highest():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        _seed_article(db, title="Reset VPN", content="Network steps", search_keywords="vpn")
        _seed_article(db, title="Printer issue", content="Reset vpn in steps")

        results = kb_articles.suggest_articles(db, query="vpn", category=None)
        assert results
        assert results[0].title == "Reset VPN"
    finally:
        db.close()


def test_suggest_filters_by_category():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        _seed_article(db, title="Laptop fix", category=Category.HARDWARE)
        _seed_article(db, title="VPN fix", category=Category.NETWORK)

        results = kb_articles.suggest_articles(db, query="fix", category=Category.NETWORK)
        assert len(results) == 1
        assert results[0].category == Category.NETWORK
    finally:
        db.close()


def test_suggest_published_only():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        _seed_article(db, title="Published", is_published=True)
        _seed_article(db, title="Draft", is_published=False)

        results = kb_articles.suggest_articles(db, query="draft", category=None)
        assert len(results) == 0
    finally:
        db.close()


def test_suggest_empty_query_returns_empty():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        _seed_article(db, title="Anything", is_published=True)

        assert kb_articles.suggest_articles(db, query="", category=None) == []
        assert kb_articles.suggest_articles(db, query=" ", category=None) == []
        assert kb_articles.suggest_articles(db, query="a", category=None) == []
    finally:
        db.close()


def test_list_articles_search_and_pagination():
    SessionLocal = _setup_db()
    db = SessionLocal()
    try:
        _seed_article(db, title="VPN Reset", content="network steps", search_keywords="vpn")
        _seed_article(db, title="Laptop Fix", content="hardware steps", search_keywords="laptop")

        items, total = kb_articles.list_articles(db, query="steps", limit=1, offset=0)
        assert total == 2
        assert len(items) == 1
    finally:
        db.close()
