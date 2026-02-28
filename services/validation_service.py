"""
Validation Service for input validation and sanitization.
Implements security requirements for the PREE AI backend.

Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.9, 12.10
"""

import re
import os
from typing import Tuple, Optional
from werkzeug.datastructures import FileStorage
from models.pree_models import Student, Teacher


class ValidationService:
    """
    Service for validating and sanitizing user inputs.
    Provides methods for ID validation, text sanitization, and file validation.
    """
    
    # File upload constraints
    ALLOWED_EXTENSIONS = {'pdf'}
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB as per spec
    
    # Dangerous patterns to remove
    HTML_TAG_PATTERN = re.compile(r'<[^>]+>')
    SQL_KEYWORDS = [
        'DROP', 'DELETE', 'INSERT', 'UPDATE', 'SELECT', 'UNION',
        'ALTER', 'CREATE', 'EXEC', 'EXECUTE', 'SCRIPT', '--', ';--'
    ]
    
    @staticmethod
    def validate_student_id(student_id: int) -> bool:
        """
        Validate that a student ID exists in the database.
        
        Args:
            student_id: Student ID to validate
            
        Returns:
            True if student exists, False otherwise
            
        Requirement: 12.3
        """
        try:
            from models import db
            student = db.session.query(Student).filter_by(student_id=student_id).first()
            return student is not None
        except Exception:
            return False
    
    @staticmethod
    def validate_teacher_id(teacher_id: int) -> bool:
        """
        Validate that a teacher ID exists in the database.
        
        Args:
            teacher_id: Teacher ID to validate
            
        Returns:
            True if teacher exists, False otherwise
            
        Requirement: 12.3
        """
        try:
            from models import db
            teacher = db.session.query(Teacher).filter_by(teacher_id=teacher_id).first()
            return teacher is not None
        except Exception:
            return False
    
    @staticmethod
    def sanitize_text(text: str) -> str:
        """
        Sanitize text input by removing HTML tags and SQL injection patterns.
        
        Args:
            text: Text to sanitize
            
        Returns:
            Sanitized text
            
        Requirements: 12.5, 12.6
        """
        if not text:
            return ""
        
        # Remove HTML tags
        text = ValidationService.HTML_TAG_PATTERN.sub('', text)
        
        # Remove SQL injection patterns (case-insensitive)
        for keyword in ValidationService.SQL_KEYWORDS:
            # Use word boundaries to avoid removing legitimate text
            pattern = re.compile(r'\b' + re.escape(keyword) + r'\b', re.IGNORECASE)
            text = pattern.sub('', text)
        
        # Remove multiple spaces
        text = re.sub(r'\s+', ' ', text)
        
        return text.strip()
    
    @staticmethod
    def sanitize_filename(filename: str) -> str:
        """
        Sanitize filename to prevent directory traversal attacks.
        
        Args:
            filename: Filename to sanitize
            
        Returns:
            Sanitized filename
            
        Requirement: 12.7
        """
        if not filename:
            return "unnamed_file"
        
        # Remove directory separators and parent directory references
        filename = os.path.basename(filename)
        filename = filename.replace('..', '')
        filename = filename.replace('/', '')
        filename = filename.replace('\\', '')
        
        # Allow only alphanumeric, dash, underscore, and dot
        filename = re.sub(r'[^a-zA-Z0-9._-]', '_', filename)
        
        # Limit length
        if len(filename) > 255:
            name, ext = os.path.splitext(filename)
            filename = name[:250] + ext
        
        return filename
    
    @staticmethod
    def validate_file_upload(file: FileStorage) -> Tuple[bool, str]:
        """
        Validate file upload for type and size.
        
        Args:
            file: Uploaded file object
            
        Returns:
            Tuple of (is_valid, error_message)
            
        Requirements: 12.9, 12.10
        """
        # Check if file exists
        if not file or file.filename == '':
            return False, "No file provided"
        
        # Validate file extension
        if not ValidationService._allowed_file(file.filename):
            return False, "Only PDF files are allowed"
        
        # Validate file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)  # Reset to beginning
        
        if file_size > ValidationService.MAX_FILE_SIZE:
            max_mb = ValidationService.MAX_FILE_SIZE / (1024 * 1024)
            return False, f"File size exceeds {max_mb:.0f}MB limit"
        
        if file_size == 0:
            return False, "File is empty"
        
        return True, ""
    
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
               filename.rsplit('.', 1)[1].lower() in ValidationService.ALLOWED_EXTENSIONS
    
    @staticmethod
    def validate_required_field(value: Optional[str], field_name: str) -> Tuple[bool, str]:
        """
        Validate that a required field is present and non-empty.
        
        Args:
            value: Field value to validate
            field_name: Name of the field for error messages
            
        Returns:
            Tuple of (is_valid, error_message)
            
        Requirement: 12.1
        """
        if value is None:
            return False, f"{field_name} is required"
        
        value = value.strip()
        
        if not value:
            return False, f"{field_name} cannot be empty"
        
        return True, ""
    
    @staticmethod
    def validate_integer(value: any, field_name: str, 
                        min_value: Optional[int] = None,
                        max_value: Optional[int] = None) -> Tuple[bool, str, Optional[int]]:
        """
        Validate that a value is a valid integer within range.
        
        Args:
            value: Value to validate
            field_name: Name of the field for error messages
            min_value: Minimum allowed value (optional)
            max_value: Maximum allowed value (optional)
            
        Returns:
            Tuple of (is_valid, error_message, validated_value)
            
        Requirement: 12.2
        """
        try:
            int_value = int(value)
        except (TypeError, ValueError):
            return False, f"{field_name} must be a valid integer", None
        
        if min_value is not None and int_value < min_value:
            return False, f"{field_name} must be at least {min_value}", None
        
        if max_value is not None and int_value > max_value:
            return False, f"{field_name} must not exceed {max_value}", None
        
        return True, "", int_value
