"""
PREE AI Roadmap models for advanced educational features.
Includes Adaptive Testing, Hybrid Doubt Engine, and other PREE AI features.
"""

from datetime import datetime
from . import db


class AdaptiveTest(db.Model):
    """
    Adaptive test generated for a student based on performance.
    """
    __tablename__ = 'adaptive_test'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Test metadata
    subject = db.Column(db.String(50), nullable=False)
    difficulty = db.Column(db.String(10), nullable=False)  # 'easy', 'medium', 'hard'
    questions = db.Column(db.Text, nullable=False)  # JSON array of questions
    time_limit = db.Column(db.Integer)  # minutes
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<AdaptiveTest student_id={self.student_id} subject={self.subject}>'


class HybridDoubt(db.Model):
    """
    Student doubt with AI response and optional teacher escalation.
    """
    __tablename__ = 'hybrid_doubt'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Doubt content
    doubt_text = db.Column(db.Text, nullable=False)
    ai_answer = db.Column(db.Text)
    confidence_score = db.Column(db.Float)  # AI confidence 0.0-1.0
    escalated = db.Column(db.Boolean, default=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    escalation = db.relationship('DoubtEscalation', backref='doubt', uselist=False, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<HybridDoubt student_id={self.student_id} escalated={self.escalated}>'


class DoubtEscalation(db.Model):
    """
    Teacher escalation for a hybrid doubt with low AI confidence.
    """
    __tablename__ = 'doubt_escalation'
    
    id = db.Column(db.Integer, primary_key=True)
    doubt_id = db.Column(db.Integer, db.ForeignKey('hybrid_doubt.id'), nullable=False, unique=True, index=True)
    teacher_id = db.Column(db.Integer, db.ForeignKey('user.id'), index=True)
    
    # Escalation details
    status = db.Column(db.String(20), default='pending')  # 'pending', 'resolved'
    teacher_response = db.Column(db.Text)
    escalated_at = db.Column(db.DateTime, default=datetime.utcnow)
    resolved_at = db.Column(db.DateTime)
    
    def __repr__(self):
        return f'<DoubtEscalation doubt_id={self.doubt_id} status={self.status}>'


class LuminaQuery(db.Model):
    """
    RAG query result for Lumina notebook with answer and citations.
    """
    __tablename__ = 'lumina_query'
    
    id = db.Column(db.Integer, primary_key=True)
    notebook_id = db.Column(db.Integer, db.ForeignKey('lumina_notebook.id'), nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Query content
    query_text = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)
    citations = db.Column(db.Text)  # JSON array of source references
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    def __repr__(self):
        return f'<LuminaQuery notebook_id={self.notebook_id} student_id={self.student_id}>'


class LuminaDocument(db.Model):
    """
    Document metadata for uploaded PDFs in Lumina notebooks.
    Replaces LuminaSource for spec compliance.
    """
    __tablename__ = 'lumina_document'
    
    id = db.Column(db.Integer, primary_key=True)
    notebook_id = db.Column(db.Integer, db.ForeignKey('lumina_notebook.id'), nullable=False, index=True)
    
    # Document metadata
    filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<LuminaDocument {self.filename} notebook_id={self.notebook_id}>'


class Student(db.Model):
    """
    Student table as specified in the design document.
    Separate from User model for spec compliance.
    """
    __tablename__ = 'student'
    
    student_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True)
    class_name = db.Column(db.String(10))  # '11th' or '12th'
    stream = db.Column(db.String(20))  # 'PCM', 'PCB', 'Commerce'
    target_exam = db.Column(db.String(20))  # 'JEE', 'NEET', 'Boards'
    enrollment_date = db.Column(db.Date)
    
    # Performance metrics
    attendance_rate = db.Column(db.Float)  # 0-100
    avg_marks = db.Column(db.Float)  # 0-100
    assignment_completion = db.Column(db.Float)  # 0-100
    streak_days = db.Column(db.Integer)  # 0-30
    safe_room_engagement = db.Column(db.Integer)  # 0-10
    mindshield_alerts = db.Column(db.Integer)  # 0-5
    integrity_flags = db.Column(db.Integer)  # 0-3
    
    # Foreign key
    teacher_id = db.Column(db.Integer, db.ForeignKey('teacher.teacher_id'))
    
    def __repr__(self):
        return f'<Student {self.name} id={self.student_id}>'


class Teacher(db.Model):
    """
    Teacher table as specified in the design document.
    Separate from User model for spec compliance.
    """
    __tablename__ = 'teacher'
    
    teacher_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(100), unique=True)
    subject = db.Column(db.String(50))
    
    # Relationships
    students = db.relationship('Student', backref='teacher', lazy='dynamic')
    
    def __repr__(self):
        return f'<Teacher {self.name} subject={self.subject}>'


class AttendanceLogSpec(db.Model):
    """
    Attendance log as specified in the design document.
    Separate from engagement_models.AttendanceLog for spec compliance.
    """
    __tablename__ = 'attendance_log_spec'
    
    log_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.student_id'), nullable=False, index=True)
    date = db.Column(db.Date, nullable=False, index=True)
    status = db.Column(db.String(10))  # 'present' or 'absent'
    
    def __repr__(self):
        return f'<AttendanceLogSpec student_id={self.student_id} date={self.date}>'


class AssignmentSpec(db.Model):
    """
    Assignment as specified in the design document.
    """
    __tablename__ = 'assignment_spec'
    
    assignment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(200), nullable=False)
    subject = db.Column(db.String(50))
    due_date = db.Column(db.Date)
    max_marks = db.Column(db.Integer)
    
    # Relationships
    submissions = db.relationship('SubmissionSpec', backref='assignment', lazy='dynamic')
    
    def __repr__(self):
        return f'<AssignmentSpec {self.title}>'


class SubmissionSpec(db.Model):
    """
    Submission as specified in the design document.
    """
    __tablename__ = 'submission_spec'
    
    submission_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.student_id'), nullable=False, index=True)
    assignment_id = db.Column(db.Integer, db.ForeignKey('assignment_spec.assignment_id'), nullable=False, index=True)
    submitted_date = db.Column(db.Date)
    marks_obtained = db.Column(db.Integer)
    
    def __repr__(self):
        return f'<SubmissionSpec student_id={self.student_id} assignment_id={self.assignment_id}>'


class ChatMessageSpec(db.Model):
    """
    Chat message as specified in the design document.
    """
    __tablename__ = 'chat_message_spec'
    
    chat_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.student_id'), nullable=False, index=True)
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Text, nullable=False)
    topic = db.Column(db.String(100))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<ChatMessageSpec student_id={self.student_id}>'


class BeaconRiskAssessment(db.Model):
    """
    Beacon risk assessment as specified in the design document.
    """
    __tablename__ = 'beacon_risk_assessment'
    
    assessment_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.student_id'), nullable=False, index=True)
    risk_score = db.Column(db.Float, nullable=False)  # 0-100
    risk_level = db.Column(db.String(10))  # 'low', 'medium', 'high'
    assessment_date = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    shap_values = db.relationship('BeaconSHAP', backref='assessment', lazy='dynamic')
    
    def __repr__(self):
        return f'<BeaconRiskAssessment student_id={self.student_id} score={self.risk_score}>'


class BeaconSHAP(db.Model):
    """
    SHAP values for Beacon risk assessment as specified in the design document.
    """
    __tablename__ = 'beacon_shap'
    
    shap_id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    assessment_id = db.Column(db.Integer, db.ForeignKey('beacon_risk_assessment.assessment_id'), nullable=False, index=True)
    feature_name = db.Column(db.String(50), nullable=False)
    impact_value = db.Column(db.Float, nullable=False)  # -1.0 to 1.0
    
    def __repr__(self):
        return f'<BeaconSHAP feature={self.feature_name} impact={self.impact_value}>'


class CollegePrediction(db.Model):
    """
    College admission prediction for a student based on exam scores and preferences.
    """
    __tablename__ = 'college_prediction'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('student.student_id'), nullable=False, index=True)
    
    # Prediction input
    exam_score = db.Column(db.Float, nullable=False)  # Student's exam score
    preferences = db.Column(db.Text, nullable=False)  # JSON array of college preferences
    
    # Prediction results
    predictions = db.Column(db.Text, nullable=False)  # JSON array of college predictions with probabilities
    recommended_colleges = db.Column(db.Text)  # JSON array of recommended colleges sorted by probability
    
    # Metadata
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<CollegePrediction student_id={self.student_id} score={self.exam_score}>'


class VoiceTutorSession(db.Model):
    """
    Voice tutor interaction session with audio query and response.
    """
    __tablename__ = 'voice_tutor_session'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Voice interaction data
    query_text = db.Column(db.Text, nullable=False)  # Extracted text from audio
    response_text = db.Column(db.Text, nullable=False)  # AI-generated response text
    language = db.Column(db.String(20), nullable=False)  # Language code (e.g., 'en', 'hi', 'ta')
    
    # Audio data (placeholder - in production would store file paths or URLs)
    audio_query_data = db.Column(db.Text)  # Base64 encoded audio or file path
    audio_response_data = db.Column(db.Text)  # Base64 encoded audio or file path
    
    # Metadata
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    def __repr__(self):
        return f'<VoiceTutorSession student_id={self.student_id} language={self.language}>'



class OfflineContentPackage(db.Model):
    """
    Offline content package for download and offline learning.
    Stores available content packages that students can download for offline access.
    """
    __tablename__ = 'offline_content_package'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    package_name = db.Column(db.String(200), nullable=False)
    subject = db.Column(db.String(50), nullable=False)
    size_mb = db.Column(db.Float, nullable=False)  # Package size in megabytes
    description = db.Column(db.Text)
    content_type = db.Column(db.String(50))  # 'video', 'pdf', 'quiz', 'mixed'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<OfflineContentPackage {self.package_name} size={self.size_mb}MB>'
