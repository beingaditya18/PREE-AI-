"""
Unit tests for teacher routes.

Tests teacher dashboard and AI assistant functionality.
Requirements: 3.1, 3.2, 3.3, 3.4
"""

import pytest
from app import create_app
from models import db
from models.user_models import User, TeacherProfile, StudentProfile
from models.chat_models import ChatMessage
from models.engagement_models import Assignment, Submission, AttendanceLog, EngagementLog, IntegrityAlert
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from werkzeug.security import generate_password_hash
from datetime import datetime


@pytest.fixture
def client():
    """Create test client with in-memory database."""
    app = create_app('testing')
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['WTF_CSRF_ENABLED'] = False
    
    with app.test_client() as client:
        with app.app_context():
            db.create_all()
            yield client
            db.session.remove()
            db.drop_all()


@pytest.fixture
def teacher_user(client):
    """Create a test teacher user."""
    with app.app_context():
        teacher = User(
            username='teacher_test',
            email='teacher@test.com',
            password_hash=generate_password_hash('password123'),
            role='teacher'
        )
        db.session.add(teacher)
        db.session.commit()
        
        # Create teacher profile
        profile = TeacherProfile(
            user_id=teacher.id,
            department='Mathematics',
            specialization='Algebra and Calculus'
        )
        db.session.add(profile)
        db.session.commit()
        
        return teacher.id


def login_teacher(client, teacher_id):
    """Helper function to log in as teacher."""
    with client.session_transaction() as sess:
        sess['user_id'] = teacher_id
        sess['role'] = 'teacher'
        sess['username'] = 'teacher_test'


def test_teacher_dashboard_requires_login(client, teacher_user):
    """Test that teacher dashboard requires authentication."""
    response = client.get(f'/teacher/{teacher_user}/dashboard')
    assert response.status_code == 302  # Redirect to login
    assert b'login' in response.data.lower() or response.location.endswith('/login')


def test_teacher_dashboard_access(client, teacher_user):
    """Test teacher can access their dashboard.
    
    Requirement 3.1: Teacher accesses dashboard interface
    """
    login_teacher(client, teacher_user)
    
    response = client.get(f'/teacher/{teacher_user}/dashboard')
    assert response.status_code == 200
    assert b'Teacher Dashboard' in response.data
    assert b'teacher_test' in response.data


def test_teacher_dashboard_shows_profile(client, teacher_user):
    """Test teacher dashboard displays profile information."""
    login_teacher(client, teacher_user)
    
    response = client.get(f'/teacher/{teacher_user}/dashboard')
    assert response.status_code == 200
    assert b'Mathematics' in response.data
    assert b'Algebra and Calculus' in response.data


def test_teacher_assistant_requires_login(client, teacher_user):
    """Test that assistant interface requires authentication."""
    response = client.get(f'/teacher/{teacher_user}/assistant')
    assert response.status_code == 302  # Redirect to login


def test_teacher_assistant_access(client, teacher_user):
    """Test teacher can access AI assistant interface.
    
    Requirement 3.1: Teacher accesses AI assistant interface
    """
    login_teacher(client, teacher_user)
    
    response = client.get(f'/teacher/{teacher_user}/assistant')
    assert response.status_code == 200
    assert b'AI Teaching Assistant' in response.data or b'AI Assistant' in response.data


def test_teacher_assistant_shows_query_types(client, teacher_user):
    """Test assistant interface shows different query type options."""
    login_teacher(client, teacher_user)
    
    response = client.get(f'/teacher/{teacher_user}/assistant')
    assert response.status_code == 200
    assert b'class_summary' in response.data
    assert b'assignment_generation' in response.data
    assert b'intervention_plan' in response.data
    assert b'parent_message' in response.data


def test_teacher_assistant_post_requires_login(client, teacher_user):
    """Test that posting queries requires authentication."""
    response = client.post(
        f'/teacher/{teacher_user}/assistant',
        data={'query': 'Test query', 'query_type': 'general'}
    )
    assert response.status_code == 302  # Redirect to login


def test_teacher_assistant_post_stores_interaction(client, teacher_user):
    """Test that assistant queries are stored in database.
    
    Requirement 3.3: Store teacher assistant interactions in database
    """
    login_teacher(client, teacher_user)
    
    # Submit a query
    response = client.post(
        f'/teacher/{teacher_user}/assistant',
        data={'query': 'How can I improve student engagement?', 'query_type': 'general'},
        follow_redirects=False
    )
    
    # Should redirect back to assistant page
    assert response.status_code == 302
    
    # Check that interaction was stored
    with app.app_context():
        interaction = ChatMessage.query.filter_by(
            user_id=teacher_user,
            context_type='teacher_assistant'
        ).first()
        
        assert interaction is not None
        assert interaction.message == 'How can I improve student engagement?'
        assert interaction.response is not None  # Should have a response
        assert interaction.timestamp is not None


def test_teacher_assistant_post_validates_empty_query(client, teacher_user):
    """Test that empty queries are rejected."""
    login_teacher(client, teacher_user)
    
    response = client.post(
        f'/teacher/{teacher_user}/assistant',
        data={'query': '', 'query_type': 'general'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'Please enter a query' in response.data or b'error' in response.data.lower()


def test_teacher_assistant_different_query_types(client, teacher_user):
    """Test that different query types are handled.
    
    Requirement 3.2: Generate responses for different query types
    """
    login_teacher(client, teacher_user)
    
    query_types = ['general', 'class_summary', 'assignment_generation', 'intervention_plan', 'parent_message']
    
    for query_type in query_types:
        response = client.post(
            f'/teacher/{teacher_user}/assistant',
            data={'query': f'Test query for {query_type}', 'query_type': query_type},
            follow_redirects=False
        )
        
        assert response.status_code == 302  # Should redirect
        
        # Verify interaction was stored
        with app.app_context():
            interaction = ChatMessage.query.filter_by(
                user_id=teacher_user,
                context_type='teacher_assistant'
            ).order_by(ChatMessage.timestamp.desc()).first()
            
            assert interaction is not None
            assert interaction.message == f'Test query for {query_type}'


def test_teacher_assistant_displays_history(client, teacher_user):
    """Test that assistant displays interaction history."""
    login_teacher(client, teacher_user)
    
    # Create some test interactions
    with app.app_context():
        for i in range(3):
            interaction = ChatMessage(
                user_id=teacher_user,
                message=f'Test query {i}',
                response=f'Test response {i}',
                confidence_score=0.85,
                context_type='teacher_assistant',
                timestamp=datetime.utcnow()
            )
            db.session.add(interaction)
        db.session.commit()
    
    # Access assistant page
    response = client.get(f'/teacher/{teacher_user}/assistant')
    assert response.status_code == 200
    
    # Check that history is displayed
    assert b'Test query 0' in response.data
    assert b'Test query 1' in response.data
    assert b'Test query 2' in response.data


def test_teacher_cannot_access_other_teacher_dashboard(client, teacher_user):
    """Test that teachers cannot access other teachers' dashboards."""
    # Create another teacher
    with app.app_context():
        other_teacher = User(
            username='other_teacher',
            email='other@test.com',
            password_hash=generate_password_hash('password123'),
            role='teacher'
        )
        db.session.add(other_teacher)
        db.session.commit()
        other_teacher_id = other_teacher.id
    
    # Login as first teacher
    login_teacher(client, teacher_user)
    
    # Try to access other teacher's dashboard
    response = client.get(f'/teacher/{other_teacher_id}/dashboard', follow_redirects=True)
    assert response.status_code == 200
    assert b'Access denied' in response.data or b'error' in response.data.lower()


def test_teacher_dashboard_shows_recent_interactions(client, teacher_user):
    """Test that dashboard shows recent assistant interactions."""
    login_teacher(client, teacher_user)
    
    # Create some test interactions
    with app.app_context():
        for i in range(3):
            interaction = ChatMessage(
                user_id=teacher_user,
                message=f'Dashboard test query {i}',
                response=f'Dashboard test response {i}',
                confidence_score=0.80,
                context_type='teacher_assistant',
                timestamp=datetime.utcnow()
            )
            db.session.add(interaction)
        db.session.commit()
    
    # Access dashboard
    response = client.get(f'/teacher/{teacher_user}/dashboard')
    assert response.status_code == 200
    
    # Check that recent interactions are shown
    assert b'Recent Assistant Interactions' in response.data or b'Recent Interactions' in response.data
    assert b'Dashboard test query' in response.data


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
