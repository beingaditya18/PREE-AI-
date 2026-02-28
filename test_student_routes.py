"""
Unit tests for student routes.

Tests student dashboard and chat functionality.
Requirements: 2.1, 2.2, 2.4, 2.6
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
from routes.student_routes import student_bp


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
    app.register_blueprint(student_bp)
    
    with app.app_context():
        db.create_all()
        
        # Create test users
        student_user = User(
            username='student1',
            email='student1@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        teacher_user = User(
            username='teacher1',
            email='teacher1@test.com',
            password_hash=generate_password_hash('password123'),
            role='teacher'
        )
        
        db.session.add(student_user)
        db.session.add(teacher_user)
        db.session.commit()
        
        # Create student profile
        student_profile = StudentProfile(
            user_id=student_user.id,
            attendance_rate=0.85,
            assignment_completion=0.90,
            avg_marks=78.5,
            streak_days=15
        )
        
        db.session.add(student_profile)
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
def authenticated_student(client, app):
    """Login as student and return user ID."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        with client.session_transaction() as sess:
            sess['user_id'] = user.id
            sess['role'] = 'student'
            sess['username'] = 'student1'
        return user.id


# Test GET /student/<student_id>/dashboard

def test_dashboard_get_authenticated(client, app, authenticated_student):
    """
    Test that authenticated student can access their dashboard.
    Requirement 2.1: Student accesses dashboard interface
    """
    response = client.get(f'/student/{authenticated_student}/dashboard')
    assert response.status_code == 200
    assert b'Welcome, student1!' in response.data
    assert b'Student Dashboard' in response.data
    assert b'85%' in response.data  # Attendance rate
    assert b'90%' in response.data  # Assignment completion


def test_dashboard_get_unauthenticated(client, app):
    """
    Test that unauthenticated user is redirected to login.
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        response = client.get(f'/student/{user.id}/dashboard', follow_redirects=False)
        assert response.status_code == 302
        assert '/login' in response.location


def test_dashboard_get_wrong_student(client, app, authenticated_student):
    """
    Test that student cannot access another student's dashboard.
    """
    # Try to access a different student ID
    wrong_id = authenticated_student + 999
    response = client.get(f'/student/{wrong_id}/dashboard', follow_redirects=True)
    assert response.status_code == 200
    assert b'Access denied' in response.data


def test_dashboard_get_creates_profile_if_missing(client, app):
    """
    Test that dashboard creates profile if it doesn't exist.
    """
    with app.app_context():
        # Create user without profile
        new_user = User(
            username='student2',
            email='student2@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        db.session.add(new_user)
        db.session.commit()
        user_id = new_user.id
    
    # Login as new user
    with client.session_transaction() as sess:
        sess['user_id'] = user_id
        sess['role'] = 'student'
        sess['username'] = 'student2'
    
    response = client.get(f'/student/{user_id}/dashboard')
    assert response.status_code == 200
    
    # Verify profile was created
    with app.app_context():
        profile = StudentProfile.query.filter_by(user_id=user_id).first()
        assert profile is not None


# Test GET /student/<student_id>/ask

def test_ask_get_authenticated(client, app, authenticated_student):
    """
    Test that authenticated student can access chat interface.
    Requirement 2.1: Student accesses chat interface with form input
    """
    response = client.get(f'/student/{authenticated_student}/ask')
    assert response.status_code == 200
    assert b'AI Tutor Chat' in response.data
    assert b'Ask a question' in response.data
    assert b'question' in response.data  # Form field


def test_ask_get_unauthenticated(client, app):
    """
    Test that unauthenticated user is redirected to login.
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        response = client.get(f'/student/{user.id}/ask', follow_redirects=False)
        assert response.status_code == 302
        assert '/login' in response.location


def test_ask_get_shows_chat_history(client, app, authenticated_student):
    """
    Test that chat interface displays previous messages.
    """
    # Create some chat history
    with app.app_context():
        chat1 = ChatMessage(
            user_id=authenticated_student,
            message='What is Python?',
            response='Python is a programming language.',
            confidence_score=0.85,
            context_type='student_chat'
        )
        chat2 = ChatMessage(
            user_id=authenticated_student,
            message='How do I use loops?',
            response='Loops allow you to repeat code.',
            confidence_score=0.90,
            context_type='student_chat'
        )
        db.session.add(chat1)
        db.session.add(chat2)
        db.session.commit()
    
    response = client.get(f'/student/{authenticated_student}/ask')
    assert response.status_code == 200
    assert b'What is Python?' in response.data
    assert b'How do I use loops?' in response.data


# Test POST /student/<student_id>/ask

@patch('routes.student_routes.get_ollama_service')
def test_ask_post_success(mock_ollama, client, app, authenticated_student):
    """
    Test successful question submission and response generation.
    Requirements:
        2.2: Store message in Chat_Message table
        2.4: Display mock Confidence_Score
        2.6: Store all chat history with timestamps
    """
    # Mock Ollama service
    mock_service = MagicMock()
    mock_service.format_safe_tutoring_prompt.return_value = "Formatted prompt"
    mock_service.generate_response.return_value = {
        'success': True,
        'response': 'This is a helpful response.',
        'confidence_score': 0.87
    }
    mock_ollama.return_value = mock_service
    
    # Submit question
    response = client.post(
        f'/student/{authenticated_student}/ask',
        data={'question': 'What is machine learning?'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    
    # Verify message was stored in database
    with app.app_context():
        messages = ChatMessage.query.filter_by(user_id=authenticated_student).all()
        assert len(messages) == 1
        assert messages[0].message == 'What is machine learning?'
        assert messages[0].response == 'This is a helpful response.'
        assert messages[0].confidence_score == 0.87
        assert messages[0].context_type == 'student_chat'
        assert messages[0].timestamp is not None


@patch('routes.student_routes.get_ollama_service')
def test_ask_post_ollama_failure(mock_ollama, client, app, authenticated_student):
    """
    Test graceful handling of Ollama service failure.
    """
    # Mock Ollama service failure
    mock_service = MagicMock()
    mock_service.format_safe_tutoring_prompt.return_value = "Formatted prompt"
    mock_service.generate_response.return_value = {
        'success': False,
        'response': 'Error response',
        'confidence_score': 0.0,
        'error': 'Connection failed'
    }
    mock_ollama.return_value = mock_service
    
    # Submit question
    response = client.post(
        f'/student/{authenticated_student}/ask',
        data={'question': 'What is AI?'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'AI service error' in response.data
    
    # Verify message was still stored
    with app.app_context():
        messages = ChatMessage.query.filter_by(user_id=authenticated_student).all()
        assert len(messages) == 1
        assert messages[0].message == 'What is AI?'


def test_ask_post_empty_question(client, app, authenticated_student):
    """
    Test validation of empty question.
    """
    response = client.post(
        f'/student/{authenticated_student}/ask',
        data={'question': ''},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'Please enter a question' in response.data
    
    # Verify no message was stored
    with app.app_context():
        messages = ChatMessage.query.filter_by(user_id=authenticated_student).all()
        assert len(messages) == 0


def test_ask_post_unauthenticated(client, app):
    """
    Test that unauthenticated user cannot submit questions.
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        response = client.post(
            f'/student/{user.id}/ask',
            data={'question': 'Test question'},
            follow_redirects=False
        )
        assert response.status_code == 302
        assert '/login' in response.location


def test_ask_post_wrong_student(client, app, authenticated_student):
    """
    Test that student cannot submit questions for another student.
    """
    wrong_id = authenticated_student + 999
    response = client.post(
        f'/student/{wrong_id}/ask',
        data={'question': 'Test question'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'Access denied' in response.data


@patch('routes.student_routes.get_ollama_service')
def test_ask_post_exception_handling(mock_ollama, client, app, authenticated_student):
    """
    Test graceful handling of unexpected exceptions.
    """
    # Mock Ollama service to raise exception
    mock_service = MagicMock()
    mock_service.format_safe_tutoring_prompt.side_effect = Exception('Unexpected error')
    mock_ollama.return_value = mock_service
    
    # Submit question
    response = client.post(
        f'/student/{authenticated_student}/ask',
        data={'question': 'What is AI?'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'An error occurred' in response.data
    
    # Verify message was stored with error response
    with app.app_context():
        messages = ChatMessage.query.filter_by(user_id=authenticated_student).all()
        assert len(messages) == 1
        assert messages[0].confidence_score == 0.0


# Integration test: Complete chat flow

@patch('routes.student_routes.get_ollama_service')
def test_complete_chat_flow(mock_ollama, client, app, authenticated_student):
    """
    Test complete chat flow: access interface -> submit question -> view response.
    Validates: Requirements 2.1, 2.2, 2.4, 2.6
    """
    # Mock Ollama service
    mock_service = MagicMock()
    mock_service.format_safe_tutoring_prompt.return_value = "Formatted prompt"
    mock_service.generate_response.return_value = {
        'success': True,
        'response': 'Here is your answer.',
        'confidence_score': 0.92
    }
    mock_ollama.return_value = mock_service
    
    # Step 1: Access chat interface
    response = client.get(f'/student/{authenticated_student}/ask')
    assert response.status_code == 200
    assert b'AI Tutor Chat' in response.data
    
    # Step 2: Submit question
    response = client.post(
        f'/student/{authenticated_student}/ask',
        data={'question': 'Explain variables'},
        follow_redirects=True
    )
    assert response.status_code == 200
    
    # Step 3: Verify response is displayed
    assert b'Explain variables' in response.data
    assert b'Here is your answer.' in response.data
    assert b'92%' in response.data  # Confidence score
    
    # Step 4: Verify database storage
    with app.app_context():
        messages = ChatMessage.query.filter_by(user_id=authenticated_student).all()
        assert len(messages) == 1
        assert messages[0].message == 'Explain variables'
        assert messages[0].response == 'Here is your answer.'
        assert messages[0].confidence_score == 0.92
        assert messages[0].timestamp is not None


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
