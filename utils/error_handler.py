"""
Error Handler Utilities
Provides comprehensive error handling for backend operations
"""

from flask import current_app, redirect
from urllib.parse import urlencode
from functools import wraps
import traceback
from sqlalchemy.exc import IntegrityError, OperationalError
from werkzeug.exceptions import HTTPException


class ValidationError(Exception):
    """Custom exception for validation errors"""
    def __init__(self, message, field=None):
        self.message = message
        self.field = field
        super().__init__(self.message)


class ServiceError(Exception):
    """Custom exception for service errors (AI, ML, etc.)"""
    def __init__(self, message, service_name=None):
        self.message = message
        self.service_name = service_name
        super().__init__(self.message)


def handle_route_errors(redirect_url=None):
    """
    Decorator for handling errors in route handlers
    
    Args:
        redirect_url: URL to redirect to on error (if None, uses error.html)
    
    Usage:
        @handle_route_errors(redirect_url='/pages/dashboard.html')
        def my_route():
            # route logic
    """
    def decorator(f):
        @wraps(f)
        def wrapped(*args, **kwargs):
            try:
                return f(*args, **kwargs)
            except ValidationError as e:
                # Validation errors - user-friendly message
                current_app.logger.warning(f'Validation error in {f.__name__}: {e.message}')
                params = urlencode({
                    'status': 'error',
                    'message': e.message,
                    'field': e.field or ''
                })
                url = redirect_url or '/pages/error.html'
                return redirect(f'{url}?{params}')
            
            except IntegrityError as e:
                # Database integrity errors
                current_app.logger.error(f'Database integrity error in {f.__name__}: {str(e)}')
                from models import db
                db.session.rollback()
                params = urlencode({
                    'status': 'error',
                    'message': 'A database error occurred. This data may already exist.'
                })
                url = redirect_url or '/pages/error.html'
                return redirect(f'{url}?{params}')
            
            except OperationalError as e:
                # Database operational errors
                current_app.logger.error(f'Database operational error in {f.__name__}: {str(e)}')
                from models import db
                db.session.rollback()
                params = urlencode({
                    'status': 'error',
                    'message': 'A database error occurred. Please try again.'
                })
                url = redirect_url or '/pages/error.html'
                return redirect(f'{url}?{params}')
            
            except ServiceError as e:
                # AI/ML service errors
                current_app.logger.error(f'Service error in {f.__name__}: {e.message}')
                params = urlencode({
                    'status': 'error',
                    'message': f'The {e.service_name or "service"} is currently unavailable. Please try again later.'
                })
                url = redirect_url or '/pages/error.html'
                return redirect(f'{url}?{params}')
            
            except HTTPException as e:
                # HTTP exceptions (404, 403, etc.)
                current_app.logger.warning(f'HTTP exception in {f.__name__}: {e.code} - {e.description}')
                raise  # Let Flask handle these
            
            except Exception as e:
                # Unexpected errors
                current_app.logger.error(
                    f'Unexpected error in {f.__name__}: {str(e)}\n{traceback.format_exc()}'
                )
                from models import db
                db.session.rollback()
                params = urlencode({
                    'status': 'error',
                    'message': 'An unexpected error occurred. Please try again.'
                })
                url = redirect_url or '/pages/error.html'
                return redirect(f'{url}?{params}')
        
        return wrapped
    return decorator


def safe_db_operation(operation, rollback_on_error=True):
    """
    Execute a database operation with error handling
    
    Args:
        operation: Callable that performs database operations
        rollback_on_error: Whether to rollback on error
    
    Returns:
        dict: {'success': bool, 'result': any, 'error': str}
    """
    from models import db
    
    try:
        result = operation()
        db.session.commit()
        return {'success': True, 'result': result, 'error': None}
    
    except IntegrityError as e:
        if rollback_on_error:
            db.session.rollback()
        current_app.logger.error(f'Database integrity error: {str(e)}')
        return {
            'success': False,
            'result': None,
            'error': 'Data integrity error. This record may already exist.'
        }
    
    except OperationalError as e:
        if rollback_on_error:
            db.session.rollback()
        current_app.logger.error(f'Database operational error: {str(e)}')
        return {
            'success': False,
            'result': None,
            'error': 'Database error. Please try again.'
        }
    
    except Exception as e:
        if rollback_on_error:
            db.session.rollback()
        current_app.logger.error(f'Database error: {str(e)}\n{traceback.format_exc()}')
        return {
            'success': False,
            'result': None,
            'error': 'An unexpected database error occurred.'
        }


def call_service_safely(service_func, *args, **kwargs):
    """
    Call an AI/ML service with error handling
    
    Args:
        service_func: Service function to call
        *args, **kwargs: Arguments to pass to service
    
    Returns:
        dict: Service result or error response
    """
    try:
        result = service_func(*args, **kwargs)
        return result
    
    except ConnectionError as e:
        current_app.logger.error(f'Service connection error: {str(e)}')
        return {
            'success': False,
            'error': 'Service unavailable',
            'response': 'The service is currently unavailable. Please try again later.',
            'confidence_score': 0.0
        }
    
    except TimeoutError as e:
        current_app.logger.error(f'Service timeout error: {str(e)}')
        return {
            'success': False,
            'error': 'Service timeout',
            'response': 'The request timed out. Please try again.',
            'confidence_score': 0.0
        }
    
    except Exception as e:
        current_app.logger.error(f'Service error: {str(e)}\n{traceback.format_exc()}')
        return {
            'success': False,
            'error': 'Service error',
            'response': 'An error occurred while processing your request. Please try again.',
            'confidence_score': 0.0
        }


def validate_required_fields(data, required_fields):
    """
    Validate that required fields are present and non-empty
    
    Args:
        data: dict or form data
        required_fields: list of field names
    
    Raises:
        ValidationError: If validation fails
    """
    for field in required_fields:
        value = data.get(field)
        if not value or (isinstance(value, str) and not value.strip()):
            raise ValidationError(
                f'{field.replace("_", " ").title()} is required',
                field=field
            )


def validate_file_upload(file, allowed_extensions=None, max_size_mb=10):
    """
    Validate uploaded file
    
    Args:
        file: FileStorage object
        allowed_extensions: list of allowed extensions (e.g., ['pdf', 'txt'])
        max_size_mb: Maximum file size in MB
    
    Raises:
        ValidationError: If validation fails
    """
    if not file or not file.filename:
        raise ValidationError('No file selected', field='file')
    
    # Check file extension
    if allowed_extensions:
        ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
        if ext not in allowed_extensions:
            raise ValidationError(
                f'Invalid file type. Allowed types: {", ".join(allowed_extensions)}',
                field='file'
            )
    
    # Check file size (if we can)
    if hasattr(file, 'content_length') and file.content_length:
        max_size_bytes = max_size_mb * 1024 * 1024
        if file.content_length > max_size_bytes:
            raise ValidationError(
                f'File too large. Maximum size: {max_size_mb}MB',
                field='file'
            )


def log_error(context, error, additional_info=None):
    """
    Log error with context and additional information
    
    Args:
        context: String describing where error occurred
        error: Exception object
        additional_info: dict of additional debug information
    """
    error_log = {
        'context': context,
        'error_type': type(error).__name__,
        'error_message': str(error),
        'traceback': traceback.format_exc()
    }
    
    if additional_info:
        error_log.update(additional_info)
    
    current_app.logger.error(f'Error in {context}: {error_log}')


def create_error_response(message, code='error', status_code=400):
    """
    Create standardized error response for API endpoints
    
    Args:
        message: Error message
        code: Error code
        status_code: HTTP status code
    
    Returns:
        tuple: (response_dict, status_code)
    """
    return {
        'success': False,
        'error': {
            'code': code,
            'message': message
        }
    }, status_code


def create_success_response(data=None, message=None):
    """
    Create standardized success response for API endpoints
    
    Args:
        data: Response data
        message: Success message
    
    Returns:
        dict: Response dictionary
    """
    response = {'success': True}
    
    if data is not None:
        response['data'] = data
    
    if message:
        response['message'] = message
    
    return response
