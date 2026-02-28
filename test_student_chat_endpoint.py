"""
Unit tests for student chat endpoint (Task 5.1).

Tests the new POST /api/student/ask endpoint.
Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11
"""

import pytest
from flask import Flask
from unittest.mock import patch, MagicMock
from models import db
# Import all models to avoid SQLAlchemy relationship errors
from models.user_models import User, StudentProfile, TeacherProfile
from models.chat_models import ChatMessage
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models.engagement_models import Assignment, Submission, AttendanceLog, EngagementLog, IntegrityAlert
from models.pree_models import Student, ChatMessageSpec, Teacher, AdaptiveTest, HybridDoubt, DoubtEscalation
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
    
    # Register blueprint
    app.register_blueprint(student_bp)
    
    with app.app_context():
        db.create_all()
        
        # Create test student
        student = Student(
            student_id=1,
            name='Test Student',
            email='student@test.com',
            class_name='12th',
            stream='PCM',
            target_exam='JEE',
            attendance_rate=85.0,
            avg_marks=75.0,
            assignment_completion=80.0,
            streak_days=10,
            safe_room_engagement=5,
            mindshield_alerts=0,
            integrity_flags=0
        )
        
        db.session.add(student)
        db.session.commit()
    
    yield app
    
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()


# Test POST /student/api/ask - Requirement 2.1

def test_ask_endpoint_success(client, app):
    """Test successful question submission."""
    with app.app_context():
        # Mock Ollama service
        with patch('routes.student_routes.get_ollama_service') as mock_ollama:
            mock_service = MagicMock()
            mock_service.generate.return_value = "This is a test answer from the AI."
            mock_ollama.return_value = mock_service
            
            # Submit question
            response = client.post('/student/api/ask', data={
                'student_id': '1',
                'question': 'What is the quadratic formula?',
                'topic': 'algebra'
            }, follow_redirects=False)
            
            # Should redirect to ask-questions.html
            assert response.status_code == 302
            assert '/pages/ask-questions.html' in response.location
            assert 'status=success' in response.location
            assert 'answer=' in response.location
            assert 'qid=' in response.location
            
            # Verify chat message was saved
            chat = ChatMessageSpec.query.first()
            assert chat is not None
            assert chat.student_id == 1
            assert chat.question == 'What is the quadratic formula?'
            assert chat.answer == "This is a test answer from the AI."
            assert chat.topic == 'algebra'


def test_ask_endpoint_invalid_student_id(client, app):
    """Test with invalid student ID - Requirement 2.4."""
    with app.app_context():
        response = client.post('/student/api/ask', data={
            'student_id': '999',  # Non-existent student
            'question': 'What is the quadratic formula?',
            'topic': 'algebra'
        }, follow_redirects=False)
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location
        assert 'Invalid+student+ID' in response.location


def test_ask_endpoint_empty_question(client, app):
    """Test with empty question - Requirement 2.5."""
    with app.app_context():
        response = client.post('/student/api/ask', data={
            'student_id': '1',
            'question': '',  # Empty question
            'topic': 'algebra'
        }, follow_redirects=False)
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location
        assert 'Question+cannot+be+empty' in response.location


def test_ask_endpoint_with_topic_context(client, app):
    """Test with topic context - Requirement 2.7."""
    with app.app_context():
        with patch('routes.student_routes.get_ollama_service') as mock_ollama:
            mock_service = MagicMock()
            mock_service.generate.return_value = "Answer with topic context."
            mock_ollama.return_value = mock_service
            
            response = client.post('/student/api/ask', data={
                'student_id': '1',
                'question': 'Explain derivatives',
                'topic': 'calculus'
            }, follow_redirects=False)
            
            # Verify Ollama was called with context
            mock_service.generate.assert_called_once()
            call_args = mock_service.generate.call_args
            assert 'Explain derivatives' in call_args[0][0]
            assert 'context' in call_args[1]
            assert 'calculus' in call_args[1]['context']


def test_ask_endpoint_long_answer_truncation(client, app):
    """Test answer truncation for long responses - Requirement 2.11."""
    with app.app_context():
        with patch('routes.student_routes.get_ollama_service') as mock_ollama:
            # Create a very long answer (> 1500 characters)
            long_answer = "A" * 2000
            mock_service = MagicMock()
            mock_service.generate.return_value = long_answer
            mock_ollama.return_value = mock_service
            
            response = client.post('/student/api/ask', data={
                'student_id': '1',
                'question': 'Explain quantum mechanics',
                'topic': 'physics'
            }, follow_redirects=False)
            
            # Should redirect with truncated answer in URL
            assert response.status_code == 302
            assert 'status=success' in response.location
            
            # Full answer should be in database
            chat = ChatMessageSpec.query.first()
            assert len(chat.answer) == 2000
            
            # URL should contain truncated version
            assert 'answer=' in response.location


def test_ask_endpoint_with_rag_context(client, app):
    """Test with Lumina notebook for RAG - Requirement 2.8."""
    with app.app_context():
        # Create a notebook for the student
        notebook = LuminaNotebook(
            student_id=1,
            name='Physics Notes'
        )
        db.session.add(notebook)
        db.session.commit()
        
        with patch('routes.student_routes.get_ollama_service') as mock_ollama, \
             patch('routes.student_routes.get_rag_service') as mock_rag:
            
            # Mock RAG service
            mock_rag_service = MagicMock()
            mock_rag_service.query.return_value = [
                {'text': 'Chunk 1 about physics'},
                {'text': 'Chunk 2 about physics'},
                {'text': 'Chunk 3 about physics'}
            ]
            mock_rag.return_value = mock_rag_service
            
            # Mock Ollama service
            mock_ollama_service = MagicMock()
            mock_ollama_service.generate_with_rag.return_value = "RAG-powered answer"
            mock_ollama.return_value = mock_ollama_service
            
            response = client.post('/student/api/ask', data={
                'student_id': '1',
                'question': 'What is Newton\'s first law?',
                'topic': 'physics',
                'notebook_id': str(notebook.id)
            }, follow_redirects=False)
            
            # Verify RAG service was called
            mock_rag_service.query.assert_called_once()
            
            # Verify Ollama was called with RAG
            mock_ollama_service.generate_with_rag.assert_called_once()


def test_get_full_answer_endpoint(client, app):
    """Test GET /student/api/chat/<chat_id> endpoint - Requirement 2.13."""
    with app.app_context():
        # Create a chat message
        chat = ChatMessageSpec(
            student_id=1,
            question='Test question',
            answer='Test answer',
            topic='test'
        )
        db.session.add(chat)
        db.session.commit()
        
        chat_id = chat.chat_id
        
        # Fetch full answer
        response = client.get(f'/student/api/chat/{chat_id}')
        
        assert response.status_code == 200
        data = response.get_json()
        assert data['chat_id'] == chat_id
        assert data['question'] == 'Test question'
        assert data['answer'] == 'Test answer'
        assert data['topic'] == 'test'


def test_get_full_answer_not_found(client, app):
    """Test GET /student/api/chat/<chat_id> with invalid ID."""
    with app.app_context():
        response = client.get('/student/api/chat/999')
        
        assert response.status_code == 404
        data = response.get_json()
        assert 'error' in data


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
