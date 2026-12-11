from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.exc import SQLAlchemyError

from config import Config
from app.extra import init_extra

db = SQLAlchemy()
jwt = JWTManager()


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    db.init_app(app)
    jwt.init_app(app)
    CORS(app, origins=app.config["CORS_ORIGINS"])

    from app.models import ChatMessage, Prediction, User, Watchlist
    from app.routes import register_routes

    register_routes(app)
    init_extra(app, db)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.errorhandler(SQLAlchemyError)
    def handle_database_error(error):
        db.session.rollback()
        app.logger.exception("Database operation failed", exc_info=error)
        return jsonify({"error": "A database operation failed."}), 500

    with app.app_context():
        db.create_all()
        seed_admin(app)

    return app


def seed_admin(app):
    username = app.config.get("ADMIN_USERNAME")
    password = app.config.get("ADMIN_PASSWORD")
    if not username or not password:
        return
    from app.models import User

    existing = User.query.filter_by(username=username).first()
    if existing is None:
        existing = User(username=username, email=f"{username}@admin.local", is_admin=True)
    existing.set_password(password)
    existing.is_admin = True
    db.session.add(existing)
    db.session.commit()
