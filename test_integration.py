"""
Integration tests for Flask API-Only backend
Tests form POST + redirect workflow
"""
import pytest
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db
from models.user_models import User, StudentProfile, TeacherProfile
from models.lumina_models import LuminaNotebook


@pytest.fixture
def app():
    """Create test app"""
    app = create_app()
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    
    with app.app_context():
        db.create_all()
        
        # Create test data
        user = User(username='testuser', email='test@example.com', role='student')
        db.session.add(user)
        db.session.commit()
        
        student = StudentProfile(user_id=user.id)
        db.session.add(student)
        db.session.commit()
        
        yield app
        
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client with session"""
    client = app.test_client()
    
    # Set up session for authenticated requests
    with client.session_transaction() as sess:
        sess['user_id'] = 1
        sess['role'] = 'student'
    
    return client


class TestStaticFileServing:
    """Test static file serving"""
    
    def test_root_serves_index(self, client):
        """Test root route serves index.html"""
        response = client.get('/')
        assert response.status_code == 200
        assert b'<!DOCTYPE html>' in response.data or b'<!doctype html>' in response.data
    
    def test_pages_directory(self, client):
        """Test pages directory is accessible"""
        response = client.get('/pages/ask-questions.html')
        # Should either serve the file or 404 if it doesn't exist
        assert response.status_code in [200, 404]
    
    def test_assets_css(self, client):
        """Test CSS assets are accessible"""
        response = client.get('/assets/css/theme.css')
        assert response.status_code in [200, 404]
        if response.status_code == 200:
            assert 'text/css' in response.content_type
    
    def test_assets_js(self, client):
        """Test JavaScript assets are accessible"""
        response = client.get('/assets/js/api.js')
        # May redirect or serve directly
        assert response.status_code in [200, 302, 404]
    
    def test_components_directory(self, client):
        """Test components directory is accessible"""
        response = client.get('/components/header.html')
        assert response.status_code in [200, 404]


class TestStudentRoutes:
    """Test student API routes"""
    
    def test_ask_question_with_data(self, client):
        """Test POST /student/<id>/ask with valid question"""
        response = client.post('/student/1/ask', data={
            'question': 'What is calculus?'
        }, follow_redirects=False)
        
        # Should redirect
        assert response.status_code in [302, 303]
        assert 'Location' in response.headers
        
        # Location should contain query parameters
        location = response.headers['Location']
        assert 'status=' in location
    
    def test_ask_question_missing_data(self, client):
        """Test POST /student/<id>/ask without question"""
        response = client.post('/student/1/ask', data={}, follow_redirects=False)
        
        # Should redirect with error
        assert response.status_code in [302, 303]
        location = response.headers['Location']
        assert 'error' in location or 'status=error' in location


class TestLuminaRoutes:
    """Test Lumina API routes"""
    
    def test_create_notebook(self, client):
        """Test POST /lumina/<id>/notebook/create"""
        response = client.post('/lumina/1/notebook/create', data={
            'name': 'Test Notebook',
            'subject': 'Mathematics'
        }, follow_redirects=False)
        
        # Should redirect
        assert response.status_code in [302, 303]
        assert 'Location' in response.headers
    
    def test_create_notebook_missing_name(self, client):
        """Test POST /lumina/<id>/notebook/create without name"""
        response = client.post('/lumina/1/notebook/create', data={}, follow_redirects=False)
        
        # Should redirect with error
        assert response.status_code in [302, 303]
        location = response.headers['Location']
        assert 'error' in location or 'status=error' in location
    
    def test_get_notebooks(self, client):
        """Test GET /lumina/notebooks"""
        response = client.get('/lumina/1/notebooks', follow_redirects=False)
        
        # Should redirect
        assert response.status_code in [302, 303]


class TestTeacherRoutes:
    """Test teacher API routes"""
    
    def test_teacher_dashboard(self, client):
        """Test GET /teacher/<id>/dashboard"""
        response = client.get('/teacher/1/dashboard', follow_redirects=False)
        
        # Should redirect
        assert response.status_code in [302, 303]


class TestBeaconRoutes:
    """Test Beacon API routes"""
    
    def test_get_risk_score(self, client):
        """Test GET /beacon/risk/<id>"""
        response = client.get('/beacon/risk/1', follow_redirects=False)
        
        # Should redirect
        assert response.status_code in [302, 303]


class TestErrorHandling:
    """Test error handling"""
    
    def test_404_error(self, client):
        """Test 404 error handling"""
        response = client.get('/nonexistent-page', follow_redirects=False)
        
        # Should either redirect to error page or return 404
        assert response.status_code in [302, 303, 404]


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
