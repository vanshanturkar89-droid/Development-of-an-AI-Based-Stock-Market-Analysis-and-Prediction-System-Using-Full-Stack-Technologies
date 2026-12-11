import pytest

from app import create_app, db


@pytest.fixture()
def app(tmp_path):
    application = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
        "JWT_SECRET_KEY": "test-key-with-at-least-thirty-two-characters",
        "CORS_ORIGINS": ["http://localhost:5173"],
        "SERVICE_KEY": "test-service-key",
        "MODEL_DIR": str(tmp_path / "models"),
    })
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def auth_headers(client):
    response = client.post("/api/auth/register", json={
        "username": "sample-user",
        "email": "sample@example.com",
        "password": "a-secure-password",
    })
    return {"Authorization": f"Bearer {response.json['token']}"}


@pytest.fixture()
def admin_client(tmp_path):
    application = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
        "JWT_SECRET_KEY": "test-key-with-at-least-thirty-two-characters",
        "CORS_ORIGINS": ["http://localhost:5173"],
        "MODEL_DIR": str(tmp_path / "admin-models"),
        "ADMIN_USERNAME": "configured-admin",
        "ADMIN_PASSWORD": "configured-admin-password",
    })
    with application.test_client() as test_client:
        yield test_client
    with application.app_context():
        db.session.remove()
        db.drop_all()
