"""
Logging Configuration for PREE AI Backend
Implements comprehensive logging with rotation as per requirements.

Requirements: 26.1, 26.2, 26.3, 26.4, 26.5, 26.6, 26.7, 26.8, 26.9, 26.10, 26.11, 26.12
"""

import logging
import os
from logging.handlers import RotatingFileHandler


def setup_logging(app):
    """
    Configure logging for the Flask application.
    Sets up RotatingFileHandler with 10MB rotation and 5 backup files.
    
    Args:
        app: Flask application instance
        
    Requirements: 26.7, 26.8, 26.9, 26.10
    """
    # Get log file path from config or use default
    log_file = app.config.get('LOG_FILE', 'backend.log')
    log_max_bytes = app.config.get('LOG_MAX_BYTES', 10 * 1024 * 1024)  # 10MB
    log_backup_count = app.config.get('LOG_BACKUP_COUNT', 5)
    
    # Ensure log file directory exists
    log_dir = os.path.dirname(log_file)
    if log_dir and not os.path.exists(log_dir):
        os.makedirs(log_dir, exist_ok=True)
    
    # Create rotating file handler
    file_handler = RotatingFileHandler(
        log_file,
        maxBytes=log_max_bytes,
        backupCount=log_backup_count
    )
    
    # Set log level based on environment
    if app.config.get('DEBUG'):
        file_handler.setLevel(logging.DEBUG)
        app.logger.setLevel(logging.DEBUG)
    else:
        file_handler.setLevel(logging.INFO)
        app.logger.setLevel(logging.INFO)
    
    # Create formatter with timestamp, level, and message
    formatter = logging.Formatter(
        '[%(asctime)s] %(levelname)s in %(module)s: %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    file_handler.setFormatter(formatter)
    
    # Add handler to app logger
    app.logger.addHandler(file_handler)
    
    # Also log to console in development
    if app.config.get('DEBUG'):
        console_handler = logging.StreamHandler()
        console_handler.setLevel(logging.DEBUG)
        console_handler.setFormatter(formatter)
        app.logger.addHandler(console_handler)
    
    app.logger.info('Logging configured successfully')


def log_validation_error(logger, route, field, error_message):
    """
    Log validation failure with details.
    
    Args:
        logger: Logger instance
        route: Route where validation failed
        field: Field that failed validation
        error_message: Error message
        
    Requirement: 26.4
    """
    logger.info(f'Validation error in {route}: Field "{field}" - {error_message}')


def log_database_error(logger, route, operation, error):
    """
    Log database error with query and error message.
    Redacts sensitive data from error messages.
    
    Args:
        logger: Logger instance
        route: Route where error occurred
        operation: Database operation attempted
        error: Exception object
        
    Requirements: 26.5, 18.1, 18.4, 18.7
    """
    import re
    
    error_msg = f'Database error in {route}: Operation "{operation}" failed - {str(error)}'
    
    # Redact sensitive data patterns
    sensitive_patterns = [
        (r'password["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'password=***REDACTED***'),
        (r'token["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'token=***REDACTED***'),
        (r'api[_-]?key["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'api_key=***REDACTED***'),
    ]
    
    for pattern, replacement in sensitive_patterns:
        error_msg = re.sub(pattern, replacement, error_msg, flags=re.IGNORECASE)
    
    logger.error(error_msg)


def log_service_error(logger, route, service_name, error):
    """
    Log external service call failure.
    
    Args:
        logger: Logger instance
        route: Route where error occurred
        service_name: Name of the service (Ollama, RAG, Beacon, etc.)
        error: Exception object
        
    Requirement: 26.6
    """
    logger.error(f'Service error in {route}: {service_name} failed - {str(error)}')


def log_exception(logger, route, error, include_traceback=True):
    """
    Log exception with timestamp, route, and stack trace.
    Automatically redacts sensitive data from error messages.
    
    Args:
        logger: Logger instance
        route: Route where exception occurred
        error: Exception object
        include_traceback: Whether to include full stack trace
        
    Requirements: 26.1, 26.2, 18.1, 18.4, 18.7
    """
    import traceback
    import re
    
    error_msg = f'Exception in {route}: {type(error).__name__} - {str(error)}'
    
    # Redact sensitive data patterns (passwords, tokens, API keys)
    # Requirements: 18.7 - Redact sensitive data (passwords, tokens)
    sensitive_patterns = [
        (r'password["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'password=***REDACTED***'),
        (r'token["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'token=***REDACTED***'),
        (r'api[_-]?key["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'api_key=***REDACTED***'),
        (r'secret["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'secret=***REDACTED***'),
        (r'authorization["\']?\s*[:=]\s*["\']?([^"\'&\s]+)', 'authorization=***REDACTED***'),
    ]
    
    for pattern, replacement in sensitive_patterns:
        error_msg = re.sub(pattern, replacement, error_msg, flags=re.IGNORECASE)
    
    if include_traceback:
        stack_trace = traceback.format_exc()
        # Redact sensitive data from stack trace as well
        for pattern, replacement in sensitive_patterns:
            stack_trace = re.sub(pattern, replacement, stack_trace, flags=re.IGNORECASE)
        error_msg += f'\nStack trace:\n{stack_trace}'
    
    logger.error(error_msg)


def safe_error_message(error):
    """
    Generate user-friendly error message without exposing sensitive information.
    
    Args:
        error: Exception object
        
    Returns:
        User-safe error message
        
    Requirements: 26.11, 26.12
    """
    # Map exception types to user-friendly messages
    error_type = type(error).__name__
    
    safe_messages = {
        'ValidationError': str(error),  # Validation errors are safe to show
        'IntegrityError': 'This data already exists or conflicts with existing data',
        'OperationalError': 'Database error occurred. Please try again',
        'ConnectionError': 'Service unavailable. Please try again later',
        'TimeoutError': 'Request timed out. Please try again',
        'FileNotFoundError': 'Required file not found',
        'PermissionError': 'Permission denied',
    }
    
    # Return safe message or generic error
    return safe_messages.get(error_type, 'An error occurred. Please try again')
