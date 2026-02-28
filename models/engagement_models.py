"""
Engagement tracking models for assignments, attendance, and integrity monitoring.
"""

from datetime import datetime
from . import db


class Assignment(db.Model):
    """
    Assignment created by a teacher.
    """
    __tablename__ = 'assignment'
    
    id = db.Column(db.Integer, primary_key=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('teacher_profile.id'), nullable=False, index=True)
    
    # Assignment details
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    due_date = db.Column(db.DateTime)
    max_marks = db.Column(db.Float, default=100.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    submissions = db.relationship('Submission', backref='assignment', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Assignment {self.title}>'


class Submission(db.Model):
    """
    Student submission for an assignment.
    """
    __tablename__ = 'submission'
    
    id = db.Column(db.Integer, primary_key=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignment.id'), nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student_profile.id'), nullable=False, index=True)
    
    # Submission details
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    content = db.Column(db.Text)
    file_path = db.Column(db.String(500))
    marks_obtained = db.Column(db.Float)
    feedback = db.Column(db.Text)
    
    def __repr__(self):
        return f'<Submission assignment_id={self.assignment_id} student_id={self.student_id}>'


class AttendanceLog(db.Model):
    """
    Daily attendance record for a student.
    """
    __tablename__ = 'attendance_log'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student_profile.id'), nullable=False, index=True)
    
    # Attendance data
    date = db.Column(db.Date, nullable=False, index=True)
    status = db.Column(db.String(20), nullable=False)  # 'present', 'absent', 'late'
    
    def __repr__(self):
        return f'<AttendanceLog student_id={self.student_id} date={self.date} status={self.status}>'


class EngagementLog(db.Model):
    """
    Student engagement activity log.
    Tracks interactions with various platform features.
    """
    __tablename__ = 'engagement_log'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student_profile.id'), nullable=False, index=True)
    
    # Engagement data
    activity_type = db.Column(db.String(50), nullable=False)  # 'chat', 'safe_room', 'assignment', 'lumina'
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    duration_minutes = db.Column(db.Integer)
    
    def __repr__(self):
        return f'<EngagementLog student_id={self.student_id} type={self.activity_type}>'


class IntegrityAlert(db.Model):
    """
    Academic integrity alert for suspicious behavior.
    """
    __tablename__ = 'integrity_alert'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student_profile.id'), nullable=False, index=True)
    
    # Alert details
    alert_type = db.Column(db.String(50), nullable=False)  # 'plagiarism', 'unusual_pattern', 'late_submission'
    description = db.Column(db.Text)
    severity = db.Column(db.String(20))  # 'low', 'medium', 'high'
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    resolved = db.Column(db.Boolean, default=False)
    
    def __repr__(self):
        return f'<IntegrityAlert student_id={self.student_id} type={self.alert_type}>'
