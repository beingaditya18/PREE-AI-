"""
Unit tests for Lumina routes.

Tests notebook management, PDF upload, and RAG query functionality.
Requirements: 4.1, 4.2, 4.3, 4.7, 4.8, 4.9
"""

import pytest
import os
import tempfile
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
from routes.lumina_routes import lumina_bp


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    app = Flask(__name__)
    app.config['TESTING'] = True
    app.config['SECRET_KEY'] = 'test-secret-key'
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['WTF_CSRF_ENABLED'] = False
    app.config['UPLOAD_FOLDER'] = tempfile.mkdtemp()
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
    
    # Initialize database
    db.init_app(app)
    
    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(lumina_bp)
    
    with app.app_context():
        db.create_all()
        
        # Create test student user
        student_user = User(
            username='student1',
            email='student1@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        db.session.add(student_user)
        db.session.commit()
        
        # Create student profile
        profile = StudentProfile(user_id=student_user.id)
        db.session.add(profile)
        db.session.commit()
    
    yield app
    
    # Cleanup
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()


@pytest.fixture
def logged_in_client(client, app):
    """Create a logged-in test client."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
    
    with client.session_transaction() as sess:
        sess['user_id'] = user.id
        sess['username'] = user.username
        sess['role'] = user.role
    
    return client


def test_dashboard_displays_notebooks(logged_in_client, app):
    """
    Test that dashboard displays all notebooks for the student.
    Requirement 4.1: Display all Lumina_Notebook entries for that student
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
        
        # Create test notebooks
        notebook1 = LuminaNotebook(
            student_id=user_id,
            name='Math Notes',
            description='Calculus and algebra'
        )
        notebook2 = LuminaNotebook(
            student_id=user_id,
            name='Physics Notes',
            description='Mechanics and thermodynamics'
        )
        db.session.add_all([notebook1, notebook2])
        db.session.commit()
    
    # Access dashboard
    response = logged_in_client.get(f'/lumina/{user_id}/dashboard')
    
    assert response.status_code == 200
    assert b'Math Notes' in response.data
    assert b'Physics Notes' in response.data
    assert b'Calculus and algebra' in response.data


def test_create_notebook(logged_in_client, app):
    """
    Test creating a new notebook.
    Requirement 4.2: Create a new Lumina_Notebook record
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
    
    # Create notebook
    response = logged_in_client.post(
        f'/lumina/{user_id}/notebook/create',
        data={
            'name': 'Chemistry Notes',
            'description': 'Organic chemistry'
        },
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'Chemistry Notes' in response.data
    
    # Verify in database
    with app.app_context():
        notebook = LuminaNotebook.query.filter_by(name='Chemistry Notes').first()
        assert notebook is not None
        assert notebook.student_id == user_id
        assert notebook.description == 'Organic chemistry'


def test_create_notebook_requires_name(logged_in_client, app):
    """Test that notebook creation requires a name."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
    
    # Try to create without name
    response = logged_in_client.post(
        f'/lumina/{user_id}/notebook/create',
        data={'description': 'Test'},
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'Please provide a notebook name' in response.data


@patch('routes.lumina_routes.get_rag_service')
def test_upload_pdf_processes_document(mock_rag_service, logged_in_client, app):
    """
    Test PDF upload and processing.
    Requirements: 4.3, 4.4, 4.5, 4.6
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
        
        # Create notebook
        notebook = LuminaNotebook(
            student_id=user_id,
            name='Test Notebook'
        )
        db.session.add(notebook)
        db.session.commit()
        notebook_id = notebook.id
    
    # Mock RAG service
    mock_service = MagicMock()
    mock_service.process_pdf.return_value = {
        'text': 'Sample PDF content',
        'pages_processed': 2,
        'page_texts': [
            {'page_number': 1, 'text': 'Page 1 content'},
            {'page_number': 2, 'text': 'Page 2 content'}
        ]
    }
    mock_service.chunk_text_with_pages.return_value = [
        {'text': 'Chunk 1', 'page_number': 1, 'chunk_index': 0},
        {'text': 'Chunk 2', 'page_number': 2, 'chunk_index': 1}
    ]
    mock_service.embed_chunks.return_value = MagicMock()
    mock_service.create_faiss_index.return_value = '/tmp/test_index.faiss'
    mock_rag_service.return_value = mock_service
    
    # Create a fake PDF file
    from io import BytesIO
    pdf_data = BytesIO(b'%PDF-1.4 fake pdf content')
    pdf_data.name = 'test.pdf'
    
    # Upload PDF
    response = logged_in_client.post(
        f'/lumina/{user_id}/upload/pdf',
        data={
            'notebook_id': notebook_id,
            'pdf_file': (pdf_data, 'test.pdf')
        },
        content_type='multipart/form-data',
        follow_redirects=True
    )
    
    assert response.status_code == 200
    
    # Verify RAG service was called
    mock_service.process_pdf.assert_called_once()
    mock_service.chunk_text_with_pages.assert_called_once()
    mock_service.embed_chunks.assert_called_once()


@patch('routes.lumina_routes.get_rag_service')
@patch('routes.lumina_routes.get_ollama_service')
def test_query_notebook_with_rag(mock_ollama_service, mock_rag_service, logged_in_client, app):
    """
    Test querying a notebook with RAG.
    Requirements: 4.7, 4.8, 4.9
    """
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
        
        # Create notebook with source and chunks
        notebook = LuminaNotebook(
            student_id=user_id,
            name='Test Notebook',
            faiss_index_path='/tmp/test.index'
        )
        db.session.add(notebook)
        db.session.flush()
        
        source = LuminaSource(
            notebook_id=notebook.id,
            filename='test.pdf',
            file_path='/tmp/test.pdf',
            page_count=1
        )
        db.session.add(source)
        db.session.flush()
        
        chunk = LuminaChunk(
            source_id=source.id,
            chunk_index=0,
            text='Test chunk content',
            page_number=1,
            embedding_index=0
        )
        db.session.add(chunk)
        db.session.commit()
        
        notebook_id = notebook.id
    
    # Mock RAG service
    mock_rag = MagicMock()
    mock_rag.query_notebook.return_value = [
        {
            'chunk_id': 1,
            'text': 'Test chunk content',
            'page_number': 1,
            'source_filename': 'test.pdf',
            'similarity_score': 0.85,
            'rank': 1
        }
    ]
    mock_rag_service.return_value = mock_rag
    
    # Mock Ollama service
    mock_ollama = MagicMock()
    mock_ollama.format_rag_prompt.return_value = 'Formatted prompt'
    mock_ollama.generate_response.return_value = {
        'success': True,
        'response': 'AI generated answer with citation [1]',
        'confidence_score': 0.85
    }
    mock_ollama_service.return_value = mock_ollama
    
    # Create fake index file
    os.makedirs('/tmp', exist_ok=True)
    with open('/tmp/test.index', 'w') as f:
        f.write('fake index')
    
    # Query notebook
    response = logged_in_client.post(
        f'/lumina/{user_id}/query',
        data={
            'notebook_id': notebook_id,
            'query': 'What is the main topic?'
        }
    )
    
    assert response.status_code == 200
    assert b'AI generated answer with citation [1]' in response.data
    
    # Verify services were called
    mock_rag.query_notebook.assert_called_once()
    mock_ollama.format_rag_prompt.assert_called_once()
    mock_ollama.generate_response.assert_called_once()
    
    # Cleanup
    if os.path.exists('/tmp/test.index'):
        os.remove('/tmp/test.index')


def test_query_requires_notebook_with_documents(logged_in_client, app):
    """Test that querying requires notebook to have documents."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id  # Store ID before exiting context
        
        # Create empty notebook
        notebook = LuminaNotebook(
            student_id=user_id,
            name='Empty Notebook'
        )
        db.session.add(notebook)
        db.session.commit()
        notebook_id = notebook.id
    
    # Try to query
    response = logged_in_client.post(
        f'/lumina/{user_id}/query',
        data={
            'notebook_id': notebook_id,
            'query': 'Test query'
        },
        follow_redirects=True
    )
    
    assert response.status_code == 200
    assert b'no documents yet' in response.data.lower()


def test_access_control_prevents_viewing_other_students_notebooks(client, app):
    """Test that students can only view their own notebooks."""
    with app.app_context():
        # Get existing student1 from fixture
        student1 = User.query.filter_by(username='student1').first()
        
        # Create student2
        student2 = User(
            username='student2_test',
            email='student2_test@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        db.session.add(student2)
        db.session.commit()
        
        student1_id = student1.id
        student2_id = student2.id
        
        # Create notebook for student2
        notebook = LuminaNotebook(
            student_id=student2_id,
            name='Student 2 Notebook'
        )
        db.session.add(notebook)
        db.session.commit()
    
    # Login as student1
    with client.session_transaction() as sess:
        sess['user_id'] = student1_id
        sess['username'] = 'student1'
        sess['role'] = 'student'
    
    # Try to access student2's dashboard
    response = client.get(f'/lumina/{student2_id}/dashboard', follow_redirects=True)
    
    # Should be redirected to own dashboard
    assert response.status_code == 200
    assert b'Access denied' in response.data


if __name__ == '__main__':
    pytest.main([__file__, '-v'])

