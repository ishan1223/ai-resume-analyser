import os

os.environ["DATABASE_URL"] = "sqlite:///./test_db.db"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine, get_db, SessionLocal
from app.main import app


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_db.db"):
        try:
            os.remove("./test_db.db")
        except Exception:
            pass


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def _override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
