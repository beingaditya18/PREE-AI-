# Configuration Management
# Defines configuration classes for different environments

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    """Base configuration with common settings"""
    
    # Flask core settings
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    
    # Database settings - use absolute path for SQLite
    _base_dir = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URI', f'sqlite:///{os.path.join(_base_dir, "instance", "pree_ai.db")}')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # File upload settings - use absolute paths
    UPLOAD_FOLDER = os.environ.get('UPLOAD_FOLDER', os.path.join(_base_dir, 'uploads'))
    MAX_CONTENT_LENGTH = int(os.environ.get('MAX_CONTENT_LENGTH', 10 * 1024 * 1024))  # 10MB per spec
    ALLOWED_EXTENSIONS = {'pdf', 'txt', 'doc', 'docx'}
    
    # Chroma vector database settings
    CHROMA_PERSIST_DIR = os.environ.get('CHROMA_PERSIST_DIR', os.path.join(_base_dir, 'chroma_db'))
    
    # Ollama service settings
    OLLAMA_ENDPOINT = os.environ.get('OLLAMA_ENDPOINT', 'http://localhost:11434')
    
    # FAISS and model storage paths - use absolute paths
    FAISS_INDEX_DIR = os.environ.get('FAISS_INDEX_DIR', os.path.join(_base_dir, 'faiss_indexes'))
    MODEL_DIR = os.environ.get('MODEL_DIR', os.path.join(_base_dir, 'models'))
    
    # Session settings
    SESSION_COOKIE_SECURE = False  # Set to True in production with HTTPS
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    PERMANENT_SESSION_LIFETIME = 3600  # 1 hour (default session timeout)
    REMEMBER_ME_DURATION = 30 * 24 * 3600  # 30 days for "Remember Me"
    
    # Logging settings
    LOG_FILE = os.environ.get('LOG_FILE', os.path.join(_base_dir, 'backend.log'))
    LOG_MAX_BYTES = int(os.environ.get('LOG_MAX_BYTES', 10 * 1024 * 1024))  # 10MB
    LOG_BACKUP_COUNT = int(os.environ.get('LOG_BACKUP_COUNT', 5))

class DevelopmentConfig(Config):
    """Development environment configuration"""
    DEBUG = True
    TESTING = False
    ENV = 'development'
    
    # More verbose logging in development
    SQLALCHEMY_ECHO = False  # Set to True to see SQL queries

class ProductionConfig(Config):
    """Production environment configuration"""
    DEBUG = False
    TESTING = False
    ENV = 'production'
    
    # Production-specific settings
    SESSION_COOKIE_SECURE = True  # Require HTTPS
    
    # Override with production database if specified (use absolute path)
    _base_dir = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URI', f'sqlite:///{os.path.join(_base_dir, "instance", "pree_ai.db")}')

class TestingConfig(Config):
    """Testing environment configuration"""
    TESTING = True
    DEBUG = True
    ENV = 'testing'
    
    # Use separate test database with absolute path
    import os
    _base_dir = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = f'sqlite:///{os.path.join(_base_dir, "instance", "test_pree_ai.db")}'
    
    # Disable CSRF for testing
    WTF_CSRF_ENABLED = False
    
    # Use smaller file size limit for tests
    MAX_CONTENT_LENGTH = 1 * 1024 * 1024  # 1MB for tests

# Configuration dictionary for easy access
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
