"""
Form validation utilities for PREE AI Flask backend.

Provides comprehensive server-side validation for all form inputs including:
- Required field validation
- File upload validation (type, size, content)
- User input range and format validation
- Error message generation

Requirement 12.5: Server-side form validation
"""

import os
import re
from typing import Dict, List, Optional, Tuple
from werkzeug.datastructures import FileStorage


class ValidationError(Exception):
    """Custom exception for validation errors."""
    pass


class FormValidator:
    """
    Comprehensive form validation utility.
    """
    
    # File upload constraints
    ALLOWED_EXTENSIONS = {'pdf', 'txt', 'doc', 'docx'}  # Requirements: 17.4
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB - Requirements: 17.4
    
    # Text input constraints
    MAX_TEXT_LENGTH = 10000  # Maximum characters for text inputs
    MAX_NAME_LENGTH = 200
    MAX_DESCRIPTION_LENGTH = 1000
    
    # Numeric constraints
    MIN_NOTEBOOK_ID = 1
    MIN_STUDENT_ID = 1
    MIN_TEACHER_ID = 1
    
    @staticmethod
    def validate_required_field(value: Optional[str], field_name: str) -> str:
        """
        Validate that a required field is present and non-empty.
        
        Args:
            value: Field value to validate
            field_name: Name of the field for error messages
        
        Returns:
            Stripped string value
        
        Raises:
            ValidationError: If field is missing or empty
        """
        if value is None:
            raise ValidationError(f"{field_name} is required.")
        
        value = value.strip()
        
        if not value:
            raise ValidationError(f"{field_name} cannot be empty.")
        
        return value
    
    @staticmethod
    def validate_text_length(value: str, field_name: str, 
                            max_length: int = MAX_TEXT_LENGTH,
                            min_length: int = 1) -> str:
        """
        Validate text length is within acceptable range.
        
        Args:
            value: Text value to validate
            field_name: Name of the field for error messages
            max_length: Maximum allowed length
            min_length: Minimum allowed length
        
        Returns:
            Validated string value
        
        Raises:
            ValidationError: If length is out of range
        """
        if len(value) < min_length:
            raise ValidationError(
                f"{field_name} must be at least {min_length} character(s) long."
            )
        
        if len(value) > max_length:
            raise ValidationError(
                f"{field_name} must not exceed {max_length} characters."
            )
        
        return value
    
    @staticmethod
    def validate_integer(value: any, field_name: str, 
                        min_value: Optional[int] = None,
                        max_value: Optional[int] = None) -> int:
        """
        Validate that a value is a valid integer within range.
        
        Args:
            value: Value to validate
            field_name: Name of the field for error messages
            min_value: Minimum allowed value (optional)
            max_value: Maximum allowed value (optional)
        
        Returns:
            Validated integer value
        
        Raises:
            ValidationError: If value is not a valid integer or out of range
        """
        try:
            int_value = int(value)
        except (TypeError, ValueError):
            raise ValidationError(f"{field_name} must be a valid integer.")
        
        if min_value is not None and int_value < min_value:
            raise ValidationError(
                f"{field_name} must be at least {min_value}."
            )
        
        if max_value is not None and int_value > max_value:
            raise ValidationError(
                f"{field_name} must not exceed {max_value}."
            )
        
        return int_value
    
    @staticmethod
    def validate_float(value: any, field_name: str,
                      min_value: Optional[float] = None,
                      max_value: Optional[float] = None) -> float:
        """
        Validate that a value is a valid float within range.
        
        Args:
            value: Value to validate
            field_name: Name of the field for error messages
            min_value: Minimum allowed value (optional)
            max_value: Maximum allowed value (optional)
        
        Returns:
            Validated float value
        
        Raises:
            ValidationError: If value is not a valid float or out of range
        """
        try:
            float_value = float(value)
        except (TypeError, ValueError):
            raise ValidationError(f"{field_name} must be a valid number.")
        
        if min_value is not None and float_value < min_value:
            raise ValidationError(
                f"{field_name} must be at least {min_value}."
            )
        
        if max_value is not None and float_value > max_value:
            raise ValidationError(
                f"{field_name} must not exceed {max_value}."
            )
        
        return float_value
    
    @staticmethod
    def validate_email(email: str) -> str:
        """
        Validate email format.
        
        Requirements: 17.1 - Validate email format in signup/login
        
        Args:
            email: Email address to validate
        
        Returns:
            Validated email address
        
        Raises:
            ValidationError: If email format is invalid
        """
        if not email:
            raise ValidationError("Email is required.")
        
        email = email.strip().lower()
        
        # Basic email regex pattern
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        
        if not re.match(pattern, email):
            raise ValidationError("Invalid email address format.")
        
        if len(email) > 120:
            raise ValidationError("Email address is too long (max 120 characters).")
        
        return email
    
    @staticmethod
    def validate_username(username: str) -> str:
        """
        Validate username format.
        
        Args:
            username: Username to validate
        
        Returns:
            Validated username
        
        Raises:
            ValidationError: If username format is invalid
        """
        username = username.strip()
        
        if len(username) < 3:
            raise ValidationError("Username must be at least 3 characters long.")
        
        if len(username) > 50:
            raise ValidationError("Username must not exceed 50 characters.")
        
        # Allow alphanumeric, underscore, and hyphen
        if not re.match(r'^[a-zA-Z0-9_-]+$', username):
            raise ValidationError(
                "Username can only contain letters, numbers, underscores, and hyphens."
            )
        
        return username
    
    @staticmethod
    def validate_password(password: str, field_name: str = "Password") -> str:
        """
        Validate password strength.
        
        Requirements: 17.2 - Validate password strength (min 8 chars)
        
        Args:
            password: Password to validate
            field_name: Name of the field for error messages
        
        Returns:
            Validated password
        
        Raises:
            ValidationError: If password is too weak
        """
        if not password:
            raise ValidationError(f"{field_name} is required.")
        
        if len(password) < 8:
            raise ValidationError(f"{field_name} must be at least 8 characters long.")
        
        if len(password) > 128:
            raise ValidationError(f"{field_name} must not exceed 128 characters.")
        
        # Check for at least one letter and one number for better security
        has_letter = any(c.isalpha() for c in password)
        has_number = any(c.isdigit() for c in password)
        
        if not (has_letter and has_number):
            raise ValidationError(
                f"{field_name} must contain at least one letter and one number."
            )
        
        return password
    
    @staticmethod
    def validate_name(name: str, field_name: str = "Name") -> str:
        """
        Validate name field.
        
        Requirements: 17.3 - Validate required fields
        
        Args:
            name: Name to validate
            field_name: Name of the field for error messages
        
        Returns:
            Validated name
        
        Raises:
            ValidationError: If name is invalid
        """
        if not name:
            raise ValidationError(f"{field_name} is required.")
        
        name = name.strip()
        
        if not name:
            raise ValidationError(f"{field_name} cannot be empty.")
        
        if len(name) < 2:
            raise ValidationError(f"{field_name} must be at least 2 characters long.")
        
        if len(name) > 100:
            raise ValidationError(f"{field_name} must not exceed 100 characters.")
        
        return name
    
    @staticmethod
    def validate_role(role: str) -> str:
        """
        Validate user role.
        
        Requirements: 17.3 - Validate required fields
        
        Args:
            role: Role to validate
        
        Returns:
            Validated role
        
        Raises:
            ValidationError: If role is invalid
        """
        if not role:
            raise ValidationError("Role is required.")
        
        role = role.strip().lower()
        
        valid_roles = ['student', 'teacher', 'parent', 'counselor', 'admin']
        
        if role not in valid_roles:
            raise ValidationError(
                f"Invalid role. Must be one of: {', '.join(valid_roles)}"
            )
        
        return role
    
    @staticmethod
    def validate_file_upload(file: FileStorage, field_name: str = "File") -> FileStorage:
        """
        Validate uploaded file (type, size, content).
        
        Requirements:
            17.4: Validate file types (PDF, TXT, DOC, DOCX) and size (max 10MB)
        
        Args:
            file: Uploaded file object
            field_name: Name of the field for error messages
        
        Returns:
            Validated file object
        
        Raises:
            ValidationError: If file validation fails
        """
        # Check if file was provided
        if not file or file.filename == '':
            raise ValidationError(f"{field_name} is required.")
        
        # Validate file extension
        if not FormValidator._allowed_file(file.filename):
            allowed_ext = ', '.join(FormValidator.ALLOWED_EXTENSIONS)
            raise ValidationError(
                f"{field_name} must be one of: {allowed_ext.upper()}"
            )
        
        # Validate file size (read content length if available)
        # Note: This is a basic check. For production, implement streaming validation
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)  # Reset to beginning
        
        if file_size > FormValidator.MAX_FILE_SIZE:
            max_mb = FormValidator.MAX_FILE_SIZE / (1024 * 1024)
            raise ValidationError(
                f"{field_name} size must not exceed {max_mb:.0f}MB."
            )
        
        if file_size == 0:
            raise ValidationError(f"{field_name} is empty.")
        
        return file
    
    @staticmethod
    def _allowed_file(filename: str) -> bool:
        """
        Check if file extension is allowed.
        
        Args:
            filename: Name of the file
        
        Returns:
            Boolean indicating if file type is allowed
        """
        return '.' in filename and \
               filename.rsplit('.', 1)[1].lower() in FormValidator.ALLOWED_EXTENSIONS
    
    @staticmethod
    def validate_choice(value: str, choices: List[str], field_name: str) -> str:
        """
        Validate that value is one of allowed choices.
        
        Args:
            value: Value to validate
            choices: List of allowed values
            field_name: Name of the field for error messages
        
        Returns:
            Validated value
        
        Raises:
            ValidationError: If value is not in choices
        """
        if value not in choices:
            choices_str = ', '.join(choices)
            raise ValidationError(
                f"{field_name} must be one of: {choices_str}"
            )
        
        return value
    
    @staticmethod
    def validate_notebook_form(form_data: Dict) -> Dict[str, str]:
        """
        Validate notebook creation form.
        
        Args:
            form_data: Form data dictionary
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate name (required)
        name = FormValidator.validate_required_field(
            form_data.get('name'), 'Notebook name'
        )
        validated['name'] = FormValidator.validate_text_length(
            name, 'Notebook name', max_length=FormValidator.MAX_NAME_LENGTH
        )
        
        # Validate description (optional)
        description = form_data.get('description', '').strip()
        if description:
            validated['description'] = FormValidator.validate_text_length(
                description, 'Description', 
                max_length=FormValidator.MAX_DESCRIPTION_LENGTH,
                min_length=0
            )
        else:
            validated['description'] = ''
        
        return validated
    
    @staticmethod
    def validate_query_form(form_data: Dict) -> Dict[str, any]:
        """
        Validate notebook query form.
        
        Args:
            form_data: Form data dictionary
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate notebook_id (required)
        notebook_id = form_data.get('notebook_id')
        if notebook_id is None:
            raise ValidationError("Notebook selection is required.")
        
        validated['notebook_id'] = FormValidator.validate_integer(
            notebook_id, 'Notebook ID', 
            min_value=FormValidator.MIN_NOTEBOOK_ID
        )
        
        # Validate query text (required)
        query = FormValidator.validate_required_field(
            form_data.get('query'), 'Query'
        )
        validated['query'] = FormValidator.validate_text_length(
            query, 'Query', max_length=FormValidator.MAX_TEXT_LENGTH
        )
        
        return validated
    
    @staticmethod
    def validate_chat_form(form_data: Dict) -> Dict[str, str]:
        """
        Validate chat/question form.
        
        Args:
            form_data: Form data dictionary
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate question/query (required)
        question = FormValidator.validate_required_field(
            form_data.get('question') or form_data.get('query'), 
            'Question'
        )
        validated['question'] = FormValidator.validate_text_length(
            question, 'Question', max_length=FormValidator.MAX_TEXT_LENGTH
        )
        
        # Validate query_type if present (for teacher assistant)
        if 'query_type' in form_data:
            query_type = form_data.get('query_type', 'general').strip()
            allowed_types = [
                'general', 'class_summary', 'assignment_generation',
                'intervention_plan', 'parent_message'
            ]
            validated['query_type'] = FormValidator.validate_choice(
                query_type, allowed_types, 'Query type'
            )
        
        return validated
    
    @staticmethod
    def validate_login_form(form_data: Dict) -> Dict[str, str]:
        """
        Validate login form.
        
        Requirements: 17.1, 17.3 - Validate email format and required fields
        
        Args:
            form_data: Form data dictionary
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate username (required)
        username = FormValidator.validate_required_field(
            form_data.get('username'), 'Username'
        )
        validated['username'] = FormValidator.validate_username(username)
        
        # Validate password (required)
        password = form_data.get('password')
        if not password:
            raise ValidationError("Password is required.")
        
        if len(password) < 6:
            raise ValidationError("Password must be at least 6 characters long.")
        
        validated['password'] = password
        
        return validated
    
    @staticmethod
    def validate_signup_form(form_data: Dict) -> Dict[str, str]:
        """
        Validate signup form with comprehensive validation.
        
        Requirements: 
            17.1 - Validate email format in signup
            17.2 - Validate password strength (min 8 chars)
            17.3 - Validate required fields
            17.6 - Return descriptive error messages
        
        Args:
            form_data: Form data dictionary (from JSON or form)
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate name (required)
        name = form_data.get('name')
        validated['name'] = FormValidator.validate_name(name, 'Name')
        
        # Validate email (required)
        email = form_data.get('email')
        validated['email'] = FormValidator.validate_email(email)
        
        # Validate password (required)
        password = form_data.get('password')
        validated['password'] = FormValidator.validate_password(password, 'Password')
        
        # Validate role (required)
        role = form_data.get('role')
        validated['role'] = FormValidator.validate_role(role)
        
        return validated
    
    @staticmethod
    def validate_api_login_form(form_data: Dict) -> Dict[str, str]:
        """
        Validate API login form.
        
        Requirements: 17.1, 17.3 - Validate email format and required fields
        
        Args:
            form_data: Form data dictionary (from JSON)
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate email (required)
        email = form_data.get('email')
        validated['email'] = FormValidator.validate_email(email)
        
        # Validate password (required)
        password = form_data.get('password')
        if not password:
            raise ValidationError("Password is required.")
        
        validated['password'] = password
        
        # Remember me is optional
        validated['remember_me'] = form_data.get('remember_me', False)
        
        return validated
    
    @staticmethod
    def validate_pdf_upload_form(form_data: Dict, files: Dict) -> Dict[str, any]:
        """
        Validate PDF upload form.
        
        Args:
            form_data: Form data dictionary
            files: Files dictionary from request
        
        Returns:
            Dictionary of validated values
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        # Validate notebook_id (required)
        notebook_id = form_data.get('notebook_id')
        if notebook_id is None:
            raise ValidationError("Notebook selection is required.")
        
        validated['notebook_id'] = FormValidator.validate_integer(
            notebook_id, 'Notebook ID',
            min_value=FormValidator.MIN_NOTEBOOK_ID
        )
        
        # Validate PDF file (required)
        if 'pdf_file' not in files:
            raise ValidationError("PDF file is required.")
        
        validated['pdf_file'] = FormValidator.validate_file_upload(
            files['pdf_file'], 'PDF file'
        )
        
        return validated
    
    @staticmethod
    def validate_api_parameters(params: Dict, schema: Dict) -> Dict:
        """
        Validate API request parameters against a schema.
        
        Requirements: 17.5 - Validate all API request parameters
        
        Args:
            params: Dictionary of parameters to validate
            schema: Dictionary defining validation rules for each parameter
                   Format: {
                       'param_name': {
                           'type': 'string'|'integer'|'float'|'email'|'choice',
                           'required': True|False,
                           'min': <min_value>,  # for integer/float
                           'max': <max_value>,  # for integer/float
                           'min_length': <min_length>,  # for string
                           'max_length': <max_length>,  # for string
                           'choices': [<list_of_valid_values>],  # for choice
                           'default': <default_value>  # if not required
                       }
                   }
        
        Returns:
            Dictionary of validated parameters
        
        Raises:
            ValidationError: If validation fails
        """
        validated = {}
        
        for param_name, rules in schema.items():
            value = params.get(param_name)
            param_type = rules.get('type', 'string')
            required = rules.get('required', False)
            
            # Check if required parameter is missing
            if required and value is None:
                raise ValidationError(f"{param_name} is required.")
            
            # If not required and missing, use default or skip
            if value is None:
                if 'default' in rules:
                    validated[param_name] = rules['default']
                continue
            
            # Validate based on type
            try:
                if param_type == 'integer':
                    validated[param_name] = FormValidator.validate_integer(
                        value, param_name,
                        min_value=rules.get('min'),
                        max_value=rules.get('max')
                    )
                elif param_type == 'float':
                    validated[param_name] = FormValidator.validate_float(
                        value, param_name,
                        min_value=rules.get('min'),
                        max_value=rules.get('max')
                    )
                elif param_type == 'email':
                    validated[param_name] = FormValidator.validate_email(value)
                elif param_type == 'choice':
                    choices = rules.get('choices', [])
                    validated[param_name] = FormValidator.validate_choice(
                        value, choices, param_name
                    )
                elif param_type == 'string':
                    # Convert to string and strip
                    str_value = str(value).strip()
                    validated[param_name] = FormValidator.validate_text_length(
                        str_value, param_name,
                        min_length=rules.get('min_length', 1),
                        max_length=rules.get('max_length', FormValidator.MAX_TEXT_LENGTH)
                    )
                else:
                    # Default to string validation
                    validated[param_name] = str(value).strip()
            except ValidationError:
                raise
            except Exception as e:
                raise ValidationError(f"Invalid value for {param_name}: {str(e)}")
        
        return validated


def validate_api_request(params: Dict, schema: Dict) -> Dict:
    """
    Convenience function to validate API request parameters.
    
    Requirements: 17.5 - Validate all API request parameters
    
    Args:
        params: Dictionary of parameters to validate
        schema: Dictionary defining validation rules
    
    Returns:
        Dictionary of validated parameters
    
    Raises:
        ValidationError: If validation fails
    """
    return FormValidator.validate_api_parameters(params, schema)


def handle_validation_error(error: ValidationError) -> Tuple[str, str]:
    """
    Convert validation error to flash message format.
    
    Args:
        error: ValidationError exception
    
    Returns:
        Tuple of (error_message, message_category)
    """
    return (str(error), 'error')


def handle_api_validation_error(error: ValidationError) -> tuple:
    """
    Convert validation error to API JSON response format.
    
    Requirements: 17.5 - Return 400 errors for invalid inputs
    
    Args:
        error: ValidationError exception
    
    Returns:
        Tuple of (json_response_dict, status_code)
    """
    return ({
        'success': False,
        'error': str(error),
        'code': 'VALIDATION_ERROR'
    }, 400)
