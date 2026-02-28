"""
Test suite for student dashboard data.js endpoint (Task 6.1)

Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15
"""

import pytest
import json
import sys
import os
from datetime import datetime, timedelta

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from models import db
from models.pree_models import (
    Student, Teacher, AttendanceLogSpec, AssignmentSpec, 
    SubmissionSpec, ChatMessageSpec
)


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    # Import here to avoid circular imports
    from flask import Flask
    from config import config
    
    app = Flask(__name__)
    app.config.from_object(config['testing'])
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['WTF_CSRF_ENABLED'] = False
    
    # Initialize database
    db.init_app(app)
    
    # Register blueprints
    from routes.student_routes import student_bp
    app.register_blueprint(student_bp, url_prefix='/api/student')
    
    with app.app_context():
        db.create_all()
        
        # Create test teacher
        teacher = Teacher(
            name='Test Teacher',
            email='teacher@test.com',
            subject='Mathematics'
        )
        db.session.add(teacher)
        db.session.commit()
        
        # Create test students
        student1 = Student(
            name='Test Student 1',
            email='student1@test.com',
            class_name='11th',
            stream='PCM',
            target_exam='JEE',
            attendance_rate=85.0,
            avg_marks=78.5,
            assignment_completion=90.0,
            streak_days=7,
            teacher_id=teacher.teacher_id
        )
        
        student2 = Student(
            name='Test Student 2',
            email='student2@test.com',
            class_name='12th',
            stream='PCB',
            target_exam='NEET',
            attendance_rate=92.0,
            avg_marks=88.0,
            assignment_completion=95.0,
            streak_days=14,
            teacher_id=teacher.teacher_id
        )
        
        db.session.add(student1)
        db.session.add(student2)
        db.session.commit()
        
        # Create attendance logs for student1
        base_date = datetime.utcnow().date() - timedelta(days=30)
        for i in range(30):
            log = AttendanceLogSpec(
                student_id=student1.student_id,
                date=base_date + timedelta(days=i),
                status='present' if i % 5 != 0 else 'absent'  # 80% attendance
            )
            db.session.add(log)
        
        # Create assignments
        for i in range(5):
            assignment = AssignmentSpec(
                title=f'Assignment {i+1}',
                subject='Mathematics',
                due_date=datetime.utcnow().date() + timedelta(days=i*7),
                max_marks=100
            )
            db.session.add(assignment)
        
        db.session.commit()
        
        # Create submissions for student1 (3 completed, 2 pending)
        assignments = AssignmentSpec.query.all()
        for i in range(3):
            submission = SubmissionSpec(
                student_id=student1.student_id,
                assignment_id=assignments[i].assignment_id,
                submitted_date=datetime.utcnow().date(),
                marks_obtained=85
            )
            db.session.add(submission)
        
        # Create chat messages for student1
        topics = ['Mathematics', 'Physics', 'Chemistry']
        for topic in topics:
            for i in range(5):
                chat = ChatMessageSpec(
                    student_id=student1.student_id,
                    question=f'Question about {topic}',
                    answer=f'Answer about {topic}',
                    topic=topic,
                    timestamp=datetime.utcnow() - timedelta(days=i)
                )
                db.session.add(chat)
        
        db.session.commit()
        
        yield app
        
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()


def test_dashboard_data_js_valid_student(client, app):
    """
    Test that valid student_id returns JavaScript with dashboard data.
    
    Requirements: 3.1, 3.2, 3.8, 3.9, 3.10
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    # Requirement 3.1: GET /api/student/dashboard/<student_id>/data.js
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    
    # Should return 200 OK
    assert response.status_code == 200
    
    # Requirement 3.9: Content-Type should be application/javascript
    assert response.content_type == 'application/javascript; charset=utf-8'
    
    # Requirement 3.8: Response should be valid JavaScript
    response_text = response.data.decode('utf-8')
    assert response_text.startswith('window.__STUDENT_DASHBOARD_DATA = ')
    
    # Extract JSON data from JavaScript
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.10: Should define window.__STUDENT_DASHBOARD_DATA
    assert data is not None
    
    # Verify data structure
    assert 'attendance_series' in data
    assert 'mastery_series' in data
    assert 'topic_mastery' in data
    assert 'assignments' in data
    assert 'exam_readiness' in data
    assert 'cards' in data


def test_dashboard_data_js_invalid_student(client, app):
    """
    Test that invalid student_id returns 404 error.
    
    Requirements: 3.2, 3.3
    """
    # Requirement 3.2: Validate student_id exists
    # Requirement 3.3: Return HTTP 404 for invalid student_id
    response = client.get('/api/student/dashboard/99999/data.js')
    
    assert response.status_code == 404
    
    # Should return JSON error
    data = json.loads(response.data)
    assert 'error' in data
    assert data['error'] == 'Student not found'


def test_dashboard_attendance_series(client, app):
    """
    Test that attendance_series is calculated correctly.
    
    Requirements: 3.4, 3.11
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    # Extract data
    response_text = response.data.decode('utf-8')
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.11: attendance_series should have date and percentage fields
    attendance_series = data['attendance_series']
    assert isinstance(attendance_series, list)
    assert len(attendance_series) > 0
    
    for item in attendance_series:
        assert 'date' in item
        assert 'percentage' in item
        assert isinstance(item['percentage'], (int, float))
        assert 0 <= item['percentage'] <= 100


def test_dashboard_mastery_series(client, app):
    """
    Test that mastery_series is calculated correctly.
    
    Requirements: 3.5, 3.12
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    # Extract data
    response_text = response.data.decode('utf-8')
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.12: mastery_series should have date and score fields
    mastery_series = data['mastery_series']
    assert isinstance(mastery_series, list)
    assert len(mastery_series) > 0
    
    for item in mastery_series:
        assert 'date' in item
        assert 'score' in item
        assert isinstance(item['score'], (int, float))
        assert 0 <= item['score'] <= 100
    
    # Should also have topic_mastery
    topic_mastery = data['topic_mastery']
    assert isinstance(topic_mastery, list)
    assert len(topic_mastery) > 0
    
    for item in topic_mastery:
        assert 'topic' in item
        assert 'score' in item


def test_dashboard_assignments(client, app):
    """
    Test that assignment counts are calculated correctly.
    
    Requirements: 3.6, 3.13
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    # Extract data
    response_text = response.data.decode('utf-8')
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.13: assignments should have pending, completed, overdue counts
    assignments = data['assignments']
    assert 'pending' in assignments
    assert 'completed' in assignments
    assert 'overdue' in assignments
    
    assert isinstance(assignments['pending'], int)
    assert isinstance(assignments['completed'], int)
    assert isinstance(assignments['overdue'], int)
    
    # Based on test data: 3 completed, 2 pending
    assert assignments['completed'] == 3
    assert assignments['pending'] >= 0


def test_dashboard_exam_readiness(client, app):
    """
    Test that exam readiness metrics are calculated correctly.
    
    Requirements: 3.7, 3.14
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    # Extract data
    response_text = response.data.decode('utf-8')
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.14: exam_readiness should have percentage and status fields
    exam_readiness = data['exam_readiness']
    assert 'percentage' in exam_readiness
    assert 'status' in exam_readiness
    
    assert isinstance(exam_readiness['percentage'], (int, float))
    assert 0 <= exam_readiness['percentage'] <= 100
    
    assert exam_readiness['status'] in ['Excellent', 'On Track', 'Needs Improvement']


def test_dashboard_cards(client, app):
    """
    Test that cards data is calculated correctly.
    
    Requirements: 3.15
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    # Extract data
    response_text = response.data.decode('utf-8')
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    data = json.loads(json_str)
    
    # Requirement 3.15: cards should have total_classes, average_score, rank fields
    cards = data['cards']
    assert 'total_classes' in cards
    assert 'average_score' in cards
    assert 'rank' in cards
    
    assert isinstance(cards['total_classes'], int)
    assert cards['total_classes'] > 0
    
    assert isinstance(cards['average_score'], (int, float))
    assert 0 <= cards['average_score'] <= 100
    
    assert isinstance(cards['rank'], int)
    assert cards['rank'] > 0


def test_dashboard_javascript_syntax(client, app):
    """
    Test that the JavaScript response has valid syntax.
    
    Requirements: 3.8
    """
    with app.app_context():
        student = Student.query.first()
        student_id = student.student_id
    
    response = client.get(f'/api/student/dashboard/{student_id}/data.js')
    assert response.status_code == 200
    
    response_text = response.data.decode('utf-8')
    
    # Should start with variable assignment
    assert response_text.startswith('window.__STUDENT_DASHBOARD_DATA = ')
    
    # Should end with semicolon
    assert response_text.strip().endswith(';')
    
    # Should contain valid JSON
    json_start = response_text.index('{')
    json_end = response_text.rindex('}') + 1
    json_str = response_text[json_start:json_end]
    
    # This should not raise an exception
    data = json.loads(json_str)
    assert data is not None


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
