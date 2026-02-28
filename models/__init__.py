"""
Database models initialization.
Configures SQLAlchemy instance for PREE AI Flask backend.
"""

from flask_sqlalchemy import SQLAlchemy

# Initialize SQLAlchemy instance
db = SQLAlchemy()


def init_db(app):
    """
    Initialize database with Flask app.
    
    Args:
        app: Flask application instance
    """
    db.init_app(app)
    
    with app.app_context():
        # Import all models to ensure they're registered
        from . import user_models
        from . import chat_models
        from . import lumina_models
        from . import beacon_models
        from . import engagement_models
        from . import pree_models
        
        # Create all tables
        db.create_all()
