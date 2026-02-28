"""
app.py

Main Flask application factory for PREE AI / PREE AI.

Step 1 of the transition (Demo UI -> Real Project):
- Keep the UI working exactly like your screenshot session (static /pages and /assets still served)
- Make the real backend endpoints reachable by registering blueprints
- Improve error handling so API requests get JSON errors, and browser page requests get an error page
"""

import os
from urllib.parse import urlencode

from flask import Flask, jsonify, redirect, request, send_from_directory
from flask_cors import CORS
from flask_migrate import Migrate

from models import db


def create_app(config_name: str | None = None) -> Flask:
    """Application factory."""

    base_dir = os.path.dirname(os.path.abspath(__file__))

    # Serve frontend assets under /assets/* exactly as your logs show
    app = Flask(
        __name__,
        static_folder=os.path.join(base_dir, "assets"),
        static_url_path="/assets",
    )

    # DEV convenience: allow frontend JS to call Flask APIs without CORS issues.
    # Configure CORS for allowed origins (Requirement 12.12)
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:5000", "http://127.0.0.1:5000"],
            "methods": ["GET", "POST", "PUT", "DELETE"],
            "allow_headers": ["Content-Type"]
        }
    })

    # Determine configuration
    if config_name is None:
        config_name = os.environ.get("FLASK_ENV", "development")

    from config import config
    app.config.from_object(config.get(config_name, config["default"]))

    # Ensure required directories exist
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(app.config["FAISS_INDEX_DIR"], exist_ok=True)
    os.makedirs(app.config["MODEL_DIR"], exist_ok=True)
    os.makedirs(app.config.get("CHROMA_PERSIST_DIR", "./chroma_db"), exist_ok=True)

    # Ensure instance folder exists (SQLite db lives here)
    instance_dir = os.path.join(base_dir, "instance")
    os.makedirs(instance_dir, exist_ok=True)

    # Init DB
    db.init_app(app)
    
    # Initialize Flask-Migrate
    migrate = Migrate(app, db)
    
    # Configure logging
    from utils.logging_config import setup_logging
    setup_logging(app)

    with app.app_context():
        # Import models so SQLAlchemy sees them
        from models import (  # noqa: F401
            user_models,
            chat_models,
            lumina_models,
            beacon_models,
            engagement_models,
            pree_models,
        )
        db.create_all()
        print(f"Database initialized at: {app.config['SQLALCHEMY_DATABASE_URI']}")

    # ------------------------------------------------------------
    # Register API blueprints (MAIN FIX in Step 1)
    # ------------------------------------------------------------
    # Import inside factory to avoid circular imports.
    from routes.auth_routes import auth_bp
    from routes.student_routes import student_bp
    from routes.teacher_routes import teacher_bp
    from routes.lumina_routes import lumina_bp
    from routes.beacon_routes import beacon_bp
    from routes.pree_routes import pree_bp
    from routes.admin_routes import admin_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(teacher_bp)
    app.register_blueprint(lumina_bp)
    app.register_blueprint(beacon_bp)
    app.register_blueprint(pree_bp)
    app.register_blueprint(admin_bp)

    # ------------------------------------------------------------
    # Health check (useful for debugging + future deployment)
    # Requirements: 36.1
    # ------------------------------------------------------------
    from services.health_check_service import get_health_check_service
    
    @app.route("/health")
    def health():
        """
        Comprehensive health check endpoint.
        
        Checks:
        - Database connection status
        - Ollama service availability
        - Chroma service status
        - Disk space availability
        
        Returns:
            JSON with status of each component
            HTTP 200 if all healthy, HTTP 503 if any unhealthy
            
        Requirements: 36.1
        """
        health_service = get_health_check_service(app)
        health_status = health_service.get_overall_health()
        
        # Return 503 if any component is unhealthy, 200 if all healthy
        status_code = 200 if health_status['healthy'] else 503
        
        return jsonify(health_status), status_code

    # ------------------------------------------------------------
    # Security headers middleware (Requirement 12.13)
    # ------------------------------------------------------------
    @app.after_request
    def add_security_headers(response):
        """Add security headers to all responses"""
        # Content Security Policy
        response.headers['Content-Security-Policy'] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
            "img-src 'self' data: https:; "
            "font-src 'self' https://cdn.jsdelivr.net; "
            "connect-src 'self' http://localhost:11434 https://cdn.jsdelivr.net;"
        )
        # Prevent clickjacking
        response.headers['X-Frame-Options'] = 'SAMEORIGIN'
        # XSS Protection
        response.headers['X-XSS-Protection'] = '1; mode=block'
        # Prevent MIME sniffing
        response.headers['X-Content-Type-Options'] = 'nosniff'
        return response

    # ------------------------------------------------------------
    # API request logging middleware (Requirement 18.3)
    # ------------------------------------------------------------
    @app.before_request
    def log_request():
        """Log all API requests with method and path"""
        if request.path.startswith('/api/'):
            # Store request start time for duration calculation
            request.start_time = __import__('time').time()
            app.logger.info(f'API Request: {request.method} {request.path}')
    
    @app.after_request
    def log_response(response):
        """Log API response status codes and request duration"""
        if request.path.startswith('/api/') and hasattr(request, 'start_time'):
            duration = __import__('time').time() - request.start_time
            app.logger.info(f'API Response: {request.method} {request.path} - Status: {response.status_code} - Duration: {duration:.3f}s')
        return response

    # ------------------------------------------------------------
    # Error handling: API => JSON, Browser pages => error.html
    # ------------------------------------------------------------
    def _wants_json() -> bool:
        # Any path containing /api/ should be treated as JSON.
        if "/api/" in request.path:
            return True
        # If client explicitly accepts JSON, return JSON.
        best = request.accept_mimetypes.best
        if best == "application/json":
            return True
        return False

    def _error_response(code: int, message: str):
        if _wants_json():
            return jsonify({"status": "error", "code": code, "message": message}), code

        error_page = os.path.join(base_dir, "pages", "error.html")
        if os.path.exists(error_page) and not request.path.startswith("/pages/error.html"):
            params = urlencode({"code": str(code), "message": message})
            return redirect(f"/pages/error.html?{params}")

        # Final fallback (prevents infinite redirect loops)
        return (
            f"<h1>{code}</h1><p>{message}</p><p>Path: {request.path}</p>",
            code,
            {"Content-Type": "text/html; charset=utf-8"},
        )

    @app.errorhandler(404)
    def not_found_error(error):
        app.logger.info(f'404 error: {request.path}')
        return _error_response(404, "Page not found")

    @app.errorhandler(500)
    def internal_error(error):
        app.logger.error(f'500 error: {str(error)}')
        db.session.rollback()
        return _error_response(500, "Internal server error")
    
    @app.errorhandler(Exception)
    def handle_exception(error):
        """Global exception handler for all unhandled exceptions"""
        from utils.logging_config import log_exception, safe_error_message
        
        # Log the exception with full details
        log_exception(app.logger, request.path, error, include_traceback=True)
        
        # Rollback any pending database transactions
        db.session.rollback()
        
        # Return safe error message to user
        safe_msg = safe_error_message(error)
        return _error_response(500, safe_msg)

    # ------------------------------------------------------------
    # Static UI routes (KEEP behavior from your screenshot run)
    # ------------------------------------------------------------
    @app.route("/")
    def index():
        return send_from_directory(base_dir, "index.html")

    @app.route("/pages/<path:filename>")
    def serve_page(filename):
        return send_from_directory(os.path.join(base_dir, "pages"), filename)

    @app.route("/components/<path:filename>")
    def serve_component(filename):
        return send_from_directory(os.path.join(base_dir, "components"), filename)

    # You technically don't need this because Flask already serves /assets via static_url_path.
    # Keeping it so behavior stays consistent with your current setup.
    @app.route("/assets/<path:filepath>")
    def serve_asset(filepath):
        return send_from_directory(os.path.join(base_dir, "assets"), filepath)

    @app.route("/favicon.ico")
    def favicon():
        """Serve favicon to prevent 404 errors in browser"""
        # Return a 204 No Content response - browsers will use default icon
        return '', 204

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)