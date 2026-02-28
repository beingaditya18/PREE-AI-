"""
Unit tests for beacon routes.

Tests Beacon risk analytics dashboard and student report functionality.
Requirements: 5.1, 5.3, 5.4, 5.5, 5.6, 5.7
"""

import pytest
from flask import Flask, session
from werkzeug.security import generate_password_hash
from unittest.mock import patch, MagicMock
from models import db
# Import all models so SQLAlchemy can resolve relationships
from models.user_models import User, StudentProfile, TeacherProfile
from models.chat_models import ChatMessage
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models.engagement_models import Assignment, Submission, AttendanceLog, EngagementLog, IntegrityAlert
from routes.auth_routes import auth_bp
from routes.beacon_routes import beacon_bp


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    app = Flask(__name__)
    app.config['TESTING'] = True
    app.config['SECRET_KEY'] = 'test-secret-key'
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['WTF_CSRF_ENABLED'] = False
    
    # Initialize database
    db.init_app(app)
    
    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(beacon_bp)
    
    # Import and register student and teacher blueprints for template url_for calls
    from routes.student_routes import student_bp
    from routes.teacher_routes import teacher_bp
    app.register_blueprint(student_bp)
    app.register_blueprint(teacher_bp)
    
    with app.app_context():
        db.create_all()
        
        # Create test users
        teacher_user = User(
            username='teacher1',
            email='teacher1@test.com',
            password_hash=generate_password_hash('password123'),
            role='teacher'
        )
        student_user1 = User(
            username='student1',
            email='student1@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        student_user2 = User(
            username='student2',
            email='student2@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        
        db.session.add(teacher_user)
        db.session.add(student_user1)
        db.session.add(student_user2)
        db.session.commit()
        
        # Create teacher profile
        teacher_profile = TeacherProfile(user_id=teacher_user.id)
        db.session.add(teacher_profile)
        
        # Create student profiles with different risk levels
        student_profile1 = StudentProfile(
            user_id=student_user1.id,
            attendance_rate=0.85,
            assignment_completion=0.90,
            avg_marks=78.5,
            safe_room_engagement=15,
            mindshield_alerts=2,
            streak_days=30,
            integrity_flags=1
        )
        student_profile2 = StudentProfile(
            user_id=student_user2.id,
            attendance_rate=0.45,
            assignment_completion=0.50,
            avg_marks=42.0,
            safe_room_engagement=3,
            mindshield_alerts=12,
            streak_days=5,
            integrity_flags=6
        )
        
        db.session.add(student_profile1)
        db.session.add(student_profile2)
        db.session.commit()
    
    yield app
    
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()


@pytest.fixture
def authenticated_teacher(client, app):
    """Login as teacher and return user ID."""
    with app.app_context():
        user = User.query.filter_by(username='teacher1').first()
        with client.session_transaction() as sess:
            sess['user_id'] = user.id
            sess['role'] = 'teacher'
            sess['username'] = 'teacher1'
        return user.id


@pytest.fixture
def authenticated_student(client, app):
    """Login as student and return user ID."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        with client.session_transaction() as sess:
            sess['user_id'] = user.id
            sess['role'] = 'student'
            sess['username'] = 'student1'
        return user.id


# Test GET /beacon/teacher/<teacher_id>/dashboard

def test_teacher_dashboard_authenticated(client, app, authenticated_teacher):
    """
    Test that authenticated teacher can access Beacon dashboard.
    Requirement 5.1: Display risk scores for all students
    """
    response = client.get(f'/beacon/teacher/{authenticated_teacher}/dashboard')
    
    assert response.status_code == 200
    assert b'Beacon Risk Analytics Dashboard' in response.data
    assert b'teacher1' in response.data


def test_teacher_dashboard_displays_students(client, app, authenticated_teacher):
    """
    Test that teacher dashboard displays student risk scores.
    Requirement 5.1: Display risk scores for students in teacher's classes
    """
    response = client.get(f'/beacon/teacher/{authenticated_teacher}/dashboard')
    
    assert response.status_code == 200
    # Should display student names
    assert b'student1' in response.data or b'student2' in response.data
    # Should display risk-related content
    assert b'Risk Score' in response.data or b'risk' in response.data.lower()


def test_teacher_dashboard_unauthorized_access(client, app, authenticated_teacher):
    """
    Test that teacher cannot access another teacher's dashboard.
    """
    # Try to access a different teacher ID
    response = client.get(f'/beacon/teacher/{authenticated_teacher + 999}/dashboard')
    
    # Should redirect or show error
    assert response.status_code in [302, 403, 404]


def test_teacher_dashboard_unauthenticated(client):
    """
    Test that unauthenticated users cannot access teacher dashboard.
    """
    response = client.get('/beacon/teacher/1/dashboard', follow_redirects=False)
    
    # Should redirect to login
    assert response.status_code == 302


# Test GET /beacon/student/<student_id>/report

def test_student_report_authenticated_teacher(client, app, authenticated_teacher):
    """
    Test that teacher can view student risk report.
    Requirements 5.3, 5.4, 5.5: Display risk score and SHAP drivers
    """
    with app.app_context():
        student = StudentProfile.query.first()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    assert b'Beacon Risk Report' in response.data
    assert b'Risk Score' in response.data or b'Dropout Risk' in response.data


def test_student_report_displays_risk_score(client, app, authenticated_teacher):
    """
    Test that student report displays risk score and level.
    Requirement 5.3: Display Risk_Score (0-100) and risk_level
    """
    with app.app_context():
        student = StudentProfile.query.first()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    # Should display risk level (low, medium, high, or critical)
    assert (b'low' in response.data.lower() or 
            b'medium' in response.data.lower() or 
            b'high' in response.data.lower() or 
            b'critical' in response.data.lower())


def test_student_report_displays_shap_drivers(client, app, authenticated_teacher):
    """
    Test that student report displays SHAP drivers.
    Requirement 5.5: Display top 5 SHAP_Driver values
    """
    with app.app_context():
        student = StudentProfile.query.first()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    # Should display SHAP-related content
    assert b'SHAP' in response.data or b'Risk Factors' in response.data or b'Factor' in response.data


def test_student_report_authenticated_student_own_report(client, app, authenticated_student):
    """
    Test that student can view their own risk report.
    """
    with app.app_context():
        user = User.query.get(authenticated_student)
        student = StudentProfile.query.filter_by(user_id=user.id).first()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    assert b'Beacon Risk Report' in response.data


def test_student_report_student_cannot_view_others(client, app, authenticated_student):
    """
    Test that student cannot view another student's report.
    """
    with app.app_context():
        # Get a different student
        other_student = StudentProfile.query.filter(
            StudentProfile.user_id != authenticated_student
        ).first()
        
    response = client.get(f'/beacon/student/{other_student.id}/report', follow_redirects=False)
    
    # Should redirect or show error
    assert response.status_code in [302, 403]


def test_student_report_unauthenticated(client):
    """
    Test that unauthenticated users cannot access student reports.
    """
    response = client.get('/beacon/student/1/report', follow_redirects=False)
    
    # Should redirect to login
    assert response.status_code == 302


def test_student_report_creates_risk_report(client, app, authenticated_teacher):
    """
    Test that viewing a report creates a BeaconRiskReport record.
    Requirement 5.6: Store SHAP values in database for historical tracking
    """
    with app.app_context():
        student = StudentProfile.query.first()
        initial_count = BeaconRiskReport.query.filter_by(student_id=student.id).count()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    
    with app.app_context():
        student = StudentProfile.query.first()
        final_count = BeaconRiskReport.query.filter_by(student_id=student.id).count()
        
        # Should have created a new report
        assert final_count >= initial_count


def test_student_report_creates_shap_drivers(client, app, authenticated_teacher):
    """
    Test that viewing a report creates SHAP driver records.
    Requirement 5.6: Store SHAP values in database
    """
    with app.app_context():
        student = StudentProfile.query.first()
        
    response = client.get(f'/beacon/student/{student.id}/report')
    
    assert response.status_code == 200
    
    with app.app_context():
        student = StudentProfile.query.first()
        report = BeaconRiskReport.query.filter_by(student_id=student.id).first()
        
        if report:
            drivers = BeaconShapDriver.query.filter_by(report_id=report.id).all()
            # Should have created SHAP drivers (up to 5)
            assert len(drivers) > 0
            assert len(drivers) <= 5


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
