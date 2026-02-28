"""
Test suite for Task 19: PREE AI Hybrid Doubt Engine endpoints

This test suite validates:
- POST /api/pree/doubt/ask endpoint (doubt submission)
- GET /api/pree/doubts/<student_id>.js endpoint (doubt history)
- Frontend page /pages/hybrid-doubt.html

Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7, 17.8, 17.9, 17.10, 17.11
"""

import pytest
import json
from app import app, db
from models.pree_models import Student, Teacher, HybridDoubt, DoubtEscalation
from datetime import datetime


@pytest.fixture
def client():
    """Create test client with in-memory database."""
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['WTF_CSRF_ENABLED'] = False
    
    with app.test_client() as client:
        with app.app_context():
            db.create_all()
            
            # Create test teacher
            teacher = Teacher(
                name='Test Teacher',
                email='teacher@test.com',
                subject='Physics'
            )
            db.session.add(teacher)
            db.session.flush()
            
            # Create test student
            student = Student(
                name='Test Student',
                email='student@test.com',
                class_name='12th',
                stream='PCM',
                target_exam='JEE',
                attendance_rate=85.0,
                avg_marks=75.0,
                assignment_completion=80.0,
                teacher_id=teacher.teacher_id
            )
            db.session.add(student)
            db.session.commit()
            
            yield client
            
            db.session.remove()
            db.drop_all()


class TestHybridDoubtSubmission:
    """Test POST /api/pree/doubt/ask endpoint."""
    
    def test_doubt_submission_success(self, client):
        """Test successful doubt submission with AI response."""
        # Requirement 17.1, 17.2, 17.3, 17.4, 17.7, 17.8
        response = client.post('/api/pree/doubt/ask', data={
            'student_id': '1',
            'doubt_text': 'What is Newton\'s first law of motion?'
        }, follow_redirects=False)
        
        # Should redirect
        assert response.status_code == 302
        
        # Check redirect location contains success status
        assert 'status=success' in response.location
        assert 'answer=' in response.location
        
        # Verify doubt was persisted in database
        with app.app_context():
            doubt = HybridDoubt.query.filter_by(student_id=1).first()
            assert doubt is not None
            assert doubt.doubt_text == 'What is Newton\'s first law of motion?'
            assert doubt.ai_answer is not None
            assert doubt.confidence_score is not None
    
    def test_doubt_submission_missing_student_id(self, client):
        """Test doubt submission without student_id."""
        # Requirement 17.2
        response = client.post('/api/pree/doubt/ask', data={
            'doubt_text': 'What is gravity?'
        }, follow_redirects=False)
        
        assert response.status_code == 302
        assert 'status=error' in response.location
        assert 'Student+ID+is+required' in response.location
    
    def test_doubt_submission_invalid_student_id(self, client):
        """Test doubt submission with non-existent student_id."""
        # Requirement 17.2
        response = client.post('/api/pree/doubt/ask', data={
            'student_id': '999',
            'doubt_text': 'What is gravity?'
        }, follow_redirects=False)
        
        assert response.status_code == 302
        assert 'status=error' in response.location
        assert 'Invalid+student+ID' in response.location
    
    def test_doubt_submission_empty_doubt_text(self, client):
        """Test doubt submission with empty doubt_text."""
        # Requirement 17.3
        response = client.post('/api/pree/doubt/ask', data={
            'student_id': '1',
            'doubt_text': '   '
        }, follow_redirects=False)
        
        assert response.status_code == 302
        assert 'status=error' in response.location
        assert 'cannot+be+empty' in response.location
    
    def test_doubt_escalation_low_confidence(self, client):
        """Test that low confidence doubts are escalated to teacher."""
        # Requirement 17.5, 17.6
        # Note: This test depends on Ollama service behavior
        # In a real scenario, we might need to mock the Ollama service
        # to guarantee low confidence scores
        
        response = client.post('/api/pree/doubt/ask', data={
            'student_id': '1',
            'doubt_text': 'Complex quantum mechanics question that AI might struggle with'
        }, follow_redirects=False)
        
        assert response.status_code == 302
        
        # Check if doubt was created
        with app.app_context():
            doubt = HybridDoubt.query.filter_by(student_id=1).first()
            assert doubt is not None
            
            # If confidence is low, escalation should exist
            if doubt.confidence_score < 0.7:
                assert doubt.escalated is True
                escalation = DoubtEscalation.query.filter_by(doubt_id=doubt.id).first()
                assert escalation is not None
                assert escalation.status == 'pending'
                assert escalation.teacher_id == 1  # Should be assigned to student's teacher


class TestHybridDoubtHistory:
    """Test GET /api/pree/doubts/<student_id>.js endpoint."""
    
    def test_doubt_history_success(self, client):
        """Test retrieving doubt history for a student."""
        # Requirement 17.9, 17.10
        
        # Create some test doubts
        with app.app_context():
            doubt1 = HybridDoubt(
                student_id=1,
                doubt_text='What is force?',
                ai_answer='Force is a push or pull.',
                confidence_score=0.85,
                escalated=False
            )
            doubt2 = HybridDoubt(
                student_id=1,
                doubt_text='Explain quantum entanglement',
                ai_answer='Quantum entanglement is...',
                confidence_score=0.65,
                escalated=True
            )
            db.session.add_all([doubt1, doubt2])
            db.session.flush()
            
            # Add escalation for doubt2
            escalation = DoubtEscalation(
                doubt_id=doubt2.id,
                teacher_id=1,
                status='pending'
            )
            db.session.add(escalation)
            db.session.commit()
        
        # Request doubt history
        response = client.get('/api/pree/doubts/1.js')
        
        assert response.status_code == 200
        assert response.content_type == 'application/javascript'
        
        # Parse JavaScript response
        js_code = response.data.decode('utf-8')
        assert 'window.__STUDENT_DOUBTS_DATA' in js_code
        
        # Extract JSON data from JavaScript
        json_start = js_code.index('{')
        json_end = js_code.rindex('}') + 1
        json_str = js_code[json_start:json_end]
        data = json.loads(json_str)
        
        # Verify data structure
        assert data['student_id'] == 1
        assert data['total_doubts'] == 2
        assert data['escalated_count'] == 1
        assert len(data['doubts']) == 2
        
        # Verify doubt details
        assert data['doubts'][0]['doubt_text'] in ['What is force?', 'Explain quantum entanglement']
        assert data['doubts'][0]['ai_answer'] is not None
        assert data['doubts'][0]['confidence_score'] is not None
    
    def test_doubt_history_invalid_student(self, client):
        """Test doubt history with invalid student_id."""
        response = client.get('/api/pree/doubts/999.js')
        
        assert response.status_code == 200
        assert response.content_type == 'application/javascript'
        
        js_code = response.data.decode('utf-8')
        assert 'error' in js_code
        assert 'Invalid student ID' in js_code
    
    def test_doubt_history_no_doubts(self, client):
        """Test doubt history for student with no doubts."""
        response = client.get('/api/pree/doubts/1.js')
        
        assert response.status_code == 200
        
        js_code = response.data.decode('utf-8')
        json_start = js_code.index('{')
        json_end = js_code.rindex('}') + 1
        json_str = js_code[json_start:json_end]
        data = json.loads(json_str)
        
        assert data['total_doubts'] == 0
        assert len(data['doubts']) == 0


class TestHybridDoubtFrontend:
    """Test /pages/hybrid-doubt.html frontend page."""
    
    def test_frontend_page_exists(self, client):
        """Test that the hybrid doubt page exists and loads."""
        # Requirement 17.11
        response = client.get('/pages/hybrid-doubt.html')
        
        assert response.status_code == 200
        assert b'Hybrid Doubt Engine' in response.data
    
    def test_frontend_has_form(self, client):
        """Test that the page contains the doubt submission form."""
        response = client.get('/pages/hybrid-doubt.html')
        
        html = response.data.decode('utf-8')
        assert 'action="/api/pree/doubt/ask"' in html
        assert 'name="student_id"' in html
        assert 'name="doubt_text"' in html
    
    def test_frontend_has_history_section(self, client):
        """Test that the page contains the doubt history section."""
        response = client.get('/pages/hybrid-doubt.html')
        
        html = response.data.decode('utf-8')
        assert 'historyContainer' in html
        assert 'Doubt History' in html


class TestHybridDoubtIntegration:
    """Integration tests for the complete doubt workflow."""
    
    def test_complete_doubt_workflow(self, client):
        """Test the complete workflow: submit doubt -> view history."""
        # Submit a doubt
        response = client.post('/api/pree/doubt/ask', data={
            'student_id': '1',
            'doubt_text': 'What is the speed of light?'
        }, follow_redirects=False)
        
        assert response.status_code == 302
        assert 'status=success' in response.location
        
        # Retrieve doubt history
        response = client.get('/api/pree/doubts/1.js')
        assert response.status_code == 200
        
        js_code = response.data.decode('utf-8')
        json_start = js_code.index('{')
        json_end = js_code.rindex('}') + 1
        json_str = js_code[json_start:json_end]
        data = json.loads(json_str)
        
        # Verify the submitted doubt appears in history
        assert data['total_doubts'] == 1
        assert data['doubts'][0]['doubt_text'] == 'What is the speed of light?'
    
    def test_multiple_doubts_ordering(self, client):
        """Test that doubts are returned in reverse chronological order."""
        # Submit multiple doubts
        doubts = [
            'What is Newton\'s first law?',
            'What is Newton\'s second law?',
            'What is Newton\'s third law?'
        ]
        
        for doubt_text in doubts:
            client.post('/api/pree/doubt/ask', data={
                'student_id': '1',
                'doubt_text': doubt_text
            })
        
        # Retrieve history
        response = client.get('/api/pree/doubts/1.js')
        js_code = response.data.decode('utf-8')
        json_start = js_code.index('{')
        json_end = js_code.rindex('}') + 1
        json_str = js_code[json_start:json_end]
        data = json.loads(json_str)
        
        # Most recent doubt should be first
        assert data['doubts'][0]['doubt_text'] == 'What is Newton\'s third law?'
        assert data['doubts'][2]['doubt_text'] == 'What is Newton\'s first law?'


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
