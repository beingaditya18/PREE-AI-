"""
Comprehensive test suite for verifying backend API routes and responses.

Tests all student, teacher, Lumina, and Beacon routes to ensure:
- Correct responses are returned
- JSON response format is correct
- Appropriate HTTP status codes are used
- SQLAlchemy queries are used (not raw SQL)

Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 12.11, 13.1
"""

import pytest
import json
import os
import tempfile
from io import BytesIO
from datetime import datetime
from app import create_app
from models import db
from models.user_models import User, StudentProfile, TeacherProfile
from models.chat_models import ChatMessage
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models.engagement_models import Assignment, Submission


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    app = create_app('testing')
    
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client for the Flask application."""
    return app.test_client()


@pytest.fixture
def auth_client(client):
    """Create an authenticated test client."""
    # Create test user
    user = User(username='testuser', email='test@example.com', role='student', password_hash='hashed_password')
    db.session.add(user)
    db.session.flush()
    
    # Create student profile
    profile = StudentProfile(
        user_id=user.id,
        attendance_rate=0.85,
        assignment_completion=0.80,
        avg_marks=75.0
    )
    db.session.add(profile)
    db.session.commit()
    
    # Login
    with client.session_transaction() as sess:
        sess['user_id'] = user.id
        sess['username'] = user.username
        sess['role'] = user.role
    
    return client, user


@pytest.fixture
def teacher_client(client):
    """Create an authenticated teacher test client."""
    # Create test teacher
    teacher = User(username='testteacher', email='teacher@example.com', role='teacher', password_hash='hashed_password')
    db.session.add(teacher)
    db.session.flush()
    
    # Create teacher profile
    profile = TeacherProfile(user_id=teacher.id)
    db.session.add(profile)
    db.session.commit()
    
    # Login
    with client.session_transaction() as sess:
        sess['user_id'] = teacher.id
        sess['username'] = teacher.username
        sess['role'] = teacher.role
    
    return client, teacher


class TestStudentRoutes:
    """Test student routes return correct responses."""
    
    def test_student_dashboard_redirect(self, auth_client):
        """Test student dashboard redirects correctly."""
        client, user = auth_client
        
        response = client.get(f'/student/{user.id}/dashboard')
        
        # Should redirect to frontend page
        assert response.status_code == 302
        assert '/pages/student-dashboard.html' in response.location
        assert f'student_id={user.id}' in response.location
        assert 'status=success' in response.location
    
    def test_student_dashboard_api_returns_json(self, auth_client):
        """Test student dashboard API returns JSON with correct format."""
        client, user = auth_client
        
        response = client.get(f'/student/api/dashboard/{user.id}')
        
        # Should return JSON
        assert response.status_code == 200
        assert response.content_type == 'application/json'
        
        data = json.loads(response.data)
        
        # Verify JSON structure
        assert 'student_id' in data
        assert 'name' in data
        assert 'mastery' in data
        assert 'assignments' in data
        assert 'engagement' in data
        assert 'performance' in data
        
        # Verify data types
        assert isinstance(data['student_id'], int)
        assert isinstance(data['mastery'], dict)
        assert isinstance(data['assignments'], list)
        assert isinstance(data['engagement'], dict)
    
    def test_student_ask_post_creates_chat_message(self, auth_client):
        """Test student ask POST creates chat message in database."""
        client, user = auth_client
        
        # Submit question
        response = client.post(
            f'/student/{user.id}/ask',
            data={'question': 'What is photosynthesis?'},
            follow_redirects=False
        )
        
        # Should redirect
        assert response.status_code == 302
        
        # Verify chat message was created in database
        chat_message = ChatMessage.query.filter_by(user_id=user.id).first()
        assert chat_message is not None
        assert chat_message.message == 'What is photosynthesis?'
        assert chat_message.response is not None
        assert chat_message.confidence_score is not None
    
    def test_student_ask_validation_error(self, auth_client):
        """Test student ask POST with invalid input returns error."""
        client, user = auth_client
        
        # Submit empty question
        response = client.post(
            f'/student/{user.id}/ask',
            data={'question': ''},
            follow_redirects=False
        )
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location
    
    def test_student_unauthorized_access(self, auth_client):
        """Test student cannot access another student's data."""
        client, user = auth_client
        
        # Create another student
        other_user = User(username='other', email='other@example.com', role='student', password_hash='hashed_password')
        db.session.add(other_user)
        db.session.commit()
        
        # Try to access other student's dashboard
        response = client.get(f'/student/{other_user.id}/dashboard')
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location


class TestTeacherRoutes:
    """Test teacher routes return correct responses."""
    
    def test_teacher_dashboard_redirect(self, teacher_client):
        """Test teacher dashboard redirects correctly."""
        client, teacher = teacher_client
        
        response = client.get(f'/teacher/{teacher.id}/dashboard')
        
        # Should redirect to frontend page
        assert response.status_code == 302
        assert '/pages/teacher-dashboard.html' in response.location
        assert f'teacher_id={teacher.id}' in response.location
        assert 'status=success' in response.location
    
    def test_teacher_dashboard_api_returns_json(self, teacher_client):
        """Test teacher dashboard API returns JSON with correct format."""
        client, teacher = teacher_client
        
        # Create some test students
        for i in range(3):
            user = User(username=f'student{i}', email=f'student{i}@example.com', role='student', password_hash='hashed_password')
            db.session.add(user)
            db.session.flush()
            
            profile = StudentProfile(
                user_id=user.id,
                attendance_rate=0.85,
                avg_marks=75.0
            )
            db.session.add(profile)
        
        db.session.commit()
        
        response = client.get(f'/teacher/api/dashboard/{teacher.id}')
        
        # Should return JSON
        assert response.status_code == 200
        assert response.content_type == 'application/json'
        
        data = json.loads(response.data)
        
        # Verify JSON structure
        assert 'teacher_id' in data
        assert 'overview' in data
        assert 'students' in data
        assert 'masteryDistribution' in data
        
        # Verify data types
        assert isinstance(data['students'], list)
        assert len(data['students']) > 0
        assert isinstance(data['overview'], dict)
    
    def test_teacher_assistant_post_creates_chat_message(self, teacher_client):
        """Test teacher assistant POST creates chat message in database."""
        client, teacher = teacher_client
        
        # Submit query
        response = client.post(
            f'/teacher/{teacher.id}/assistant',
            data={'question': 'Generate a math quiz', 'query_type': 'assignment_generation'},
            follow_redirects=False
        )
        
        # Should redirect
        assert response.status_code == 302
        
        # Verify chat message was created in database
        chat_message = ChatMessage.query.filter_by(user_id=teacher.id).first()
        assert chat_message is not None
        assert chat_message.message == 'Generate a math quiz'
        assert chat_message.context_type == 'teacher_assistant'


class TestLuminaRoutes:
    """Test Lumina routes return correct responses."""
    
    def test_lumina_list_notebooks_returns_json(self, auth_client):
        """Test Lumina list notebooks API returns JSON."""
        client, user = auth_client
        
        # Create test notebooks
        notebook1 = LuminaNotebook(
            student_id=user.id,
            name='Math Notes',
            description='My math study notes'
        )
        notebook2 = LuminaNotebook(
            student_id=user.id,
            name='Science Notes',
            description='My science study notes'
        )
        db.session.add_all([notebook1, notebook2])
        db.session.commit()
        
        response = client.get(f'/lumina/api/notebooks/list/{user.id}')
        
        # Should return JSON
        assert response.status_code == 200
        assert response.content_type == 'application/json'
        
        data = json.loads(response.data)
        
        # Verify JSON structure
        assert 'success' in data
        assert 'notebooks' in data
        assert 'total' in data
        assert data['success'] is True
        assert len(data['notebooks']) == 2
    
    def test_lumina_create_notebook_persists_to_database(self, auth_client):
        """Test Lumina create notebook persists to database."""
        client, user = auth_client
        
        response = client.post(
            f'/lumina/{user.id}/notebook/create',
            data={'name': 'Test Notebook', 'description': 'Test description'},
            follow_redirects=False
        )
        
        # Should redirect
        assert response.status_code == 302
        assert 'status=success' in response.location
        
        # Verify notebook was created in database
        notebook = LuminaNotebook.query.filter_by(student_id=user.id).first()
        assert notebook is not None
        assert notebook.name == 'Test Notebook'
        assert notebook.description == 'Test description'
    
    def test_lumina_upload_pdf_validation(self, auth_client):
        """Test Lumina PDF upload validates file type."""
        client, user = auth_client
        
        # Create notebook
        notebook = LuminaNotebook(student_id=user.id, name='Test')
        db.session.add(notebook)
        db.session.commit()
        
        # Try to upload non-PDF file
        data = {
            'notebook_id': notebook.id,
            'pdf_file': (BytesIO(b'not a pdf'), 'test.txt')
        }
        
        response = client.post(
            f'/lumina/{user.id}/upload/pdf',
            data=data,
            content_type='multipart/form-data',
            follow_redirects=False
        )
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location
    
    def test_lumina_query_validation(self, auth_client):
        """Test Lumina query validates input."""
        client, user = auth_client
        
        # Create notebook
        notebook = LuminaNotebook(student_id=user.id, name='Test')
        db.session.add(notebook)
        db.session.commit()
        
        # Try to query with empty text
        response = client.post(
            f'/lumina/{user.id}/query',
            data={'notebook_id': notebook.id, 'query': ''},
            follow_redirects=False
        )
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location


class TestBeaconRoutes:
    """Test Beacon routes return correct responses."""
    
    def test_beacon_student_report_redirect(self, auth_client):
        """Test Beacon student report redirects correctly."""
        client, user = auth_client
        
        # Get student profile
        profile = StudentProfile.query.filter_by(user_id=user.id).first()
        
        response = client.get(f'/beacon/student/{profile.id}/report')
        
        # Should redirect to frontend page
        assert response.status_code == 302
        assert '/pages/beacon-student-profile.html' in response.location
        assert f'student_id={profile.id}' in response.location
    
    def test_beacon_student_data_returns_json(self, auth_client, monkeypatch):
        """Test Beacon student data API returns JSON with risk score."""
        client, user = auth_client
        
        # Get student profile
        profile = StudentProfile.query.filter_by(user_id=user.id).first()
        
        # Mock the beacon service to avoid ML dependencies
        class MockBeaconService:
            def predict_risk(self, features):
                return {
                    'risk_score': 65.0,
                    'risk_level': 'medium',
                    'probability': 0.65
                }
        
        # Patch the beacon service getter
        import routes.beacon_routes
        monkeypatch.setattr(routes.beacon_routes, '_get_beacon_service', lambda: MockBeaconService())
        
        response = client.get(f'/beacon/api/student/{profile.id}/data')
        
        # Should return JSON
        assert response.status_code == 200
        assert response.content_type == 'application/json'
        
        data = json.loads(response.data)
        
        # Verify JSON structure
        assert 'student_id' in data
        assert 'risk_score' in data
        assert 'risk_level' in data
        assert 'shap_drivers' in data
        assert 'trend' in data
        
        # Verify data types
        assert isinstance(data['risk_score'], (int, float))
        assert isinstance(data['risk_level'], str)
        assert isinstance(data['shap_drivers'], list)
    
    def test_beacon_teacher_dashboard_returns_json(self, teacher_client, monkeypatch):
        """Test Beacon teacher dashboard API returns JSON."""
        client, teacher = teacher_client
        
        # Create test student
        user = User(username='student', email='student@example.com', role='student', password_hash='hashed_password')
        db.session.add(user)
        db.session.flush()
        
        profile = StudentProfile(
            user_id=user.id,
            attendance_rate=0.85,
            avg_marks=75.0
        )
        db.session.add(profile)
        db.session.commit()
        
        # Mock the beacon service to avoid ML dependencies
        class MockBeaconService:
            def predict_risk(self, features):
                return {
                    'risk_score': 65.0,
                    'risk_level': 'medium',
                    'probability': 0.65
                }
        
        # Patch the beacon service getter
        import routes.beacon_routes
        monkeypatch.setattr(routes.beacon_routes, '_get_beacon_service', lambda: MockBeaconService())
        
        response = client.get(f'/beacon/api/beacon/teacher/{teacher.id}/dashboard')
        
        # Should return JSON
        assert response.status_code == 200
        assert response.content_type == 'application/json'
        
        data = json.loads(response.data)
        
        # Verify JSON structure
        assert 'teacher_id' in data
        assert 'students' in data
        assert 'statistics' in data
        assert isinstance(data['students'], list)


class TestHTTPStatusCodes:
    """Test appropriate HTTP status codes for errors."""
    
    def test_unauthorized_access_returns_403(self, auth_client):
        """Test unauthorized access returns 403 Forbidden."""
        client, user = auth_client
        
        # Try to access API endpoint for different user
        response = client.get('/student/api/dashboard/9999')
        
        # Should return 403
        assert response.status_code == 403
        data = json.loads(response.data)
        assert 'error' in data
    
    def test_not_found_returns_404(self, auth_client):
        """Test accessing non-existent resource returns 404."""
        client, user = auth_client
        
        # Try to access non-existent student
        response = client.get('/student/9999/dashboard')
        
        # Should return 404 or redirect to error page
        assert response.status_code in [302, 404]
    
    def test_validation_error_redirects_with_error(self, auth_client):
        """Test validation errors redirect with error message."""
        client, user = auth_client
        
        # Submit invalid form data
        response = client.post(
            f'/student/{user.id}/ask',
            data={'question': ''},  # Empty question
            follow_redirects=False
        )
        
        # Should redirect with error
        assert response.status_code == 302
        assert 'status=error' in response.location


class TestSQLAlchemyUsage:
    """Test that SQLAlchemy queries are used (not raw SQL)."""
    
    def test_student_dashboard_uses_sqlalchemy(self, auth_client, monkeypatch):
        """Test student dashboard uses SQLAlchemy ORM queries."""
        client, user = auth_client
        
        # Track if raw SQL is executed
        raw_sql_executed = []
        
        original_execute = db.session.execute
        
        def track_execute(statement, *args, **kwargs):
            # Check if it's a raw SQL string
            if isinstance(statement, str):
                raw_sql_executed.append(statement)
            return original_execute(statement, *args, **kwargs)
        
        monkeypatch.setattr(db.session, 'execute', track_execute)
        
        # Make request
        response = client.get(f'/student/api/dashboard/{user.id}')
        
        # Should not have executed raw SQL
        assert len(raw_sql_executed) == 0
        assert response.status_code == 200
    
    def test_teacher_dashboard_uses_sqlalchemy(self, teacher_client, monkeypatch):
        """Test teacher dashboard uses SQLAlchemy ORM queries."""
        client, teacher = teacher_client
        
        # Track if raw SQL is executed
        raw_sql_executed = []
        
        original_execute = db.session.execute
        
        def track_execute(statement, *args, **kwargs):
            if isinstance(statement, str):
                raw_sql_executed.append(statement)
            return original_execute(statement, *args, **kwargs)
        
        monkeypatch.setattr(db.session, 'execute', track_execute)
        
        # Make request
        response = client.get(f'/teacher/api/dashboard/{teacher.id}')
        
        # Should not have executed raw SQL
        assert len(raw_sql_executed) == 0
        assert response.status_code == 200


class TestJSONResponseFormat:
    """Test JSON response format for API endpoints."""
    
    def test_student_api_endpoints_return_valid_json(self, auth_client):
        """Test student API endpoints return valid JSON."""
        student_client, student = auth_client
        
        # Get student profile
        profile = StudentProfile.query.filter_by(user_id=student.id).first()
        
        # Test student endpoints
        endpoints = [
            f'/student/api/dashboard/{student.id}',
            f'/lumina/api/notebooks/list/{student.id}',
        ]
        
        for endpoint in endpoints:
            response = student_client.get(endpoint)
            
            # Should return 200 and valid JSON
            assert response.status_code == 200, f"Endpoint {endpoint} returned {response.status_code}"
            assert response.content_type == 'application/json'
            
            # Should be parseable as JSON
            try:
                data = json.loads(response.data)
                assert isinstance(data, dict)
            except json.JSONDecodeError:
                pytest.fail(f"Endpoint {endpoint} did not return valid JSON")
    
    def test_teacher_api_endpoints_return_valid_json(self, teacher_client):
        """Test teacher API endpoints return valid JSON."""
        teacher_client_obj, teacher = teacher_client
        
        # Test teacher endpoints
        endpoints = [
            f'/teacher/api/dashboard/{teacher.id}',
        ]
        
        for endpoint in endpoints:
            response = teacher_client_obj.get(endpoint)
            
            # Should return 200 and valid JSON
            assert response.status_code == 200, f"Endpoint {endpoint} returned {response.status_code}"
            assert response.content_type == 'application/json'
            
            # Should be parseable as JSON
            try:
                data = json.loads(response.data)
                assert isinstance(data, dict)
            except json.JSONDecodeError:
                pytest.fail(f"Endpoint {endpoint} did not return valid JSON")


def test_all_routes_registered(app):
    """Test that all required routes are registered."""
    with app.app_context():
        # Get all registered routes
        routes = [str(rule) for rule in app.url_map.iter_rules()]
        
        # Student routes
        assert any('/student/<int:student_id>/dashboard' in r for r in routes)
        assert any('/student/api/dashboard/<int:student_id>' in r for r in routes)
        assert any('/student/<int:student_id>/ask' in r for r in routes)
        
        # Teacher routes
        assert any('/teacher/<int:teacher_id>/dashboard' in r for r in routes)
        assert any('/teacher/api/dashboard/<int:teacher_id>' in r for r in routes)
        assert any('/teacher/<int:teacher_id>/assistant' in r for r in routes)
        
        # Lumina routes
        assert any('/lumina/<int:student_id>/dashboard' in r for r in routes)
        assert any('/lumina/api/notebooks/list/<int:student_id>' in r for r in routes)
        assert any('/lumina/<int:student_id>/notebook/create' in r for r in routes)
        assert any('/lumina/<int:student_id>/upload/pdf' in r for r in routes)
        assert any('/lumina/<int:student_id>/query' in r for r in routes)
        
        # Beacon routes
        assert any('/beacon/student/<int:student_id>/report' in r for r in routes)
        assert any('/beacon/api/student/<int:student_id>/data' in r for r in routes)
        assert any('/beacon/teacher/<int:teacher_id>/dashboard' in r for r in routes)
        assert any('/beacon/api/beacon/teacher/<int:teacher_id>/dashboard' in r for r in routes)


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
