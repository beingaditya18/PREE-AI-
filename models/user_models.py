"""
User and profile models for authentication and user management.
"""

from datetime import datetime
from . import db


class User(db.Model):
    """
    User model for authentication.
    Supports students, teachers, and admin roles.
    """
    __tablename__ = 'user'
    
    # Valid roles for the system
    VALID_ROLES = {'student', 'teacher', 'parent', 'counselor', 'admin'}

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(128))
    role = db.Column(db.String(20), nullable=False)  # 'student', 'teacher', 'parent', 'counselor', 'admin'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    student_profile = db.relationship('StudentProfile', backref='user', uselist=False, cascade='all, delete-orphan')
    teacher_profile = db.relationship('TeacherProfile', backref='user', uselist=False, cascade='all, delete-orphan')
    chat_messages = db.relationship('ChatMessage', backref='user', lazy='dynamic', cascade='all, delete-orphan')
    lumina_notebooks = db.relationship('LuminaNotebook', backref='student', lazy='dynamic', cascade='all, delete-orphan')

    def set_password(self, password):
        """
        Hash and store the password.
        Never stores passwords in plaintext.

        Args:
            password (str): The plaintext password to hash
        """
        from werkzeug.security import generate_password_hash
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        """
        Verify a password against the stored hash.

        Args:
            password (str): The plaintext password to verify

        Returns:
            bool: True if password matches, False otherwise
        """
        from werkzeug.security import check_password_hash
        return check_password_hash(self.password_hash, password)
    
    @staticmethod
    def validate_role(role):
        """
        Validate that a role is one of the allowed values.
        
        Args:
            role (str): The role to validate
            
        Returns:
            bool: True if role is valid, False otherwise
        """
        return role in User.VALID_ROLES

    def __repr__(self):
        return f'<User {self.username} ({self.role})>'



class StudentProfile(db.Model):
    """
    Student profile with engagement metrics for ML predictions.
    """
    __tablename__ = 'student_profile'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, unique=True)
    
    # Engagement metrics for Beacon ML
    attendance_rate = db.Column(db.Float, default=0.0)  # 0.0 to 1.0
    assignment_completion = db.Column(db.Float, default=0.0)  # 0.0 to 1.0
    avg_marks = db.Column(db.Float, default=0.0)  # 0 to 100
    safe_room_engagement = db.Column(db.Integer, default=0)  # Count of interactions
    mindshield_alerts = db.Column(db.Integer, default=0)  # Count of alerts
    streak_days = db.Column(db.Integer, default=0)  # Consecutive active days
    integrity_flags = db.Column(db.Integer, default=0)  # Count of integrity issues
    
    # Relationships
    attendance_logs = db.relationship('AttendanceLog', backref='student', lazy='dynamic', cascade='all, delete-orphan')
    engagement_logs = db.relationship('EngagementLog', backref='student', lazy='dynamic', cascade='all, delete-orphan')
    integrity_alerts = db.relationship('IntegrityAlert', backref='student', lazy='dynamic', cascade='all, delete-orphan')
    risk_reports = db.relationship('BeaconRiskReport', backref='student', lazy='dynamic', cascade='all, delete-orphan')
    submissions = db.relationship('Submission', backref='student', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<StudentProfile user_id={self.user_id}>'


class TeacherProfile(db.Model):
    """
    Teacher profile with classroom associations.
    """
    __tablename__ = 'teacher_profile'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, unique=True)
    
    # Teacher-specific fields
    department = db.Column(db.String(100))
    specialization = db.Column(db.String(200))
    
    # Relationships
    assignments = db.relationship('Assignment', backref='teacher', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<TeacherProfile user_id={self.user_id}>'
