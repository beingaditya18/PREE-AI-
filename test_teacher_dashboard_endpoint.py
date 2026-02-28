"""
Test Teacher Dashboard Data Endpoint

This test verifies the teacher dashboard data endpoint implementation.
Tests Requirements: 4.1-4.14
"""

import pytest
from flask import Flask
from models import db
from models.pree_models import Teacher, Student
from datetime import datetime


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    app = Flask(__name__)
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = 'test-secret-key'
    
    # Initialize database
    db.init_app(app)
    
    # Register blueprint
    from routes.teacher_routes import teacher_bp
    app.register_blueprint(teacher_bp, url_prefix='/teacher')
    
    with app.app_context():
        db.create_all()
        
        # Create test teacher
        teacher = Teacher(
            teacher_id=1,
            name='Test Teacher',
            email='teacher@test.com',
            subject='Mathematics'
        )
        db.session.add(teacher)
        
        # Create test students with varying performance
        students_data = [
            # High performers (low risk)
            {'name': 'Student A', 'attendance_rate': 95, 'avg_marks': 85, 'assignment_completion': 90},
            {'name': 'Student B', 'attendance_rate': 92, 'avg_marks': 88, 'assignment_completion': 95},
            
            # Medium performers (medium risk)
            {'name': 'Student C', 'attendance_rate': 75, 'avg_marks': 65, 'assignment_completion': 70},
            {'name': 'Student D', 'attendance_rate': 78, 'avg_marks': 68, 'assignment_completion': 75},
            
            # At-risk students (high risk)
            {'name': 'Student E', 'attendance_rate': 55, 'avg_marks': 45, 'assignment_completion': 50},
            {'name': 'Student F', 'attendance_rate': 50, 'avg_marks': 40, 'assignment_completion': 45},
        ]
        
        for i, student_data in enumerate(students_data, start=1):
            student = Student(
                student_id=i,
                name=student_data['name'],
                email=f'student{i}@test.com',
                class_level='11th',
                stream='PCM',
                target_exam='JEE',
                enrollment_date=datetime.utcnow().date(),
                attendance_rate=student_data['attendance_rate'],
                avg_marks=student_data['avg_marks'],
                assignment_completion=student_data['assignment_completion'],
                teacher_id=1
            )
            db.session.add(student)
        
        db.session.commit()
        
        yield app
        
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client."""
    return app.test_client()


def test_teacher_dashboard_endpoint_exists(client):
    """Test that the teacher dashboard data endpoint exists."""
    response = client.get('/teacher/api/dashboard/1/data.js')
    assert response.status_code in [200, 404]  # Either success or teacher not found


def test_teacher_dashboard_valid_teacher(client):
    """
    Test teacher dashboard endpoint with valid teacher ID.
    Requirements: 4.1, 4.2, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.12, 4.13, 4.14
    """
    response = client.get('/teacher/api/dashboard/1/data.js')
    
    # Requirement 4.8: Content-Type should be application/javascript
    assert response.status_code == 200
    assert response.content_type == 'application/javascript'
    
    # Requirement 4.7: Response should be valid JavaScript
    data = response.data.decode('utf-8')
    assert 'window.__TEACHER_DASHBOARD_DATA' in data
    
    # Parse the JavaScript to verify structure
    import json
    import re
    
    # Extract JSON from JavaScript assignment
    match = re.search(r'window\.__TEACHER_DASHBOARD_DATA = ({.*});', data, re.DOTALL)
    assert match is not None
    
    dashboard_data = json.loads(match.group(1))
    
    # Requirement 4.10: Should contain student_count field
    assert 'student_count' in dashboard_data
    assert dashboard_data['student_count'] == 6
    
    # Requirement 4.11: Should contain class_average field
    assert 'class_average' in dashboard_data
    assert isinstance(dashboard_data['class_average'], (int, float))
    
    # Calculate expected class average
    expected_avg = (85 + 88 + 65 + 68 + 45 + 40) / 6
    assert abs(dashboard_data['class_average'] - expected_avg) < 0.1
    
    # Requirement 4.12: Should contain at_risk_count field
    assert 'at_risk_count' in dashboard_data
    assert dashboard_data['at_risk_count'] >= 0
    
    # Requirement 4.13: Should contain risk_distribution array
    assert 'risk_distribution' in dashboard_data
    assert isinstance(dashboard_data['risk_distribution'], list)
    assert len(dashboard_data['risk_distribution']) == 3
    
    # Verify risk distribution structure
    risk_levels = {item['level'] for item in dashboard_data['risk_distribution']}
    assert risk_levels == {'low', 'medium', 'high'}
    
    # Verify counts add up to total students
    total_risk_count = sum(item['count'] for item in dashboard_data['risk_distribution'])
    assert total_risk_count == 6
    
    # Requirement 4.14: Should contain interventions array
    assert 'interventions' in dashboard_data
    assert isinstance(dashboard_data['interventions'], list)
    
    # Verify intervention structure
    if len(dashboard_data['interventions']) > 0:
        intervention = dashboard_data['interventions'][0]
        assert 'student_id' in intervention
        assert 'student_name' in intervention
        assert 'risk_score' in intervention
        assert 'status' in intervention


def test_teacher_dashboard_invalid_teacher(client):
    """
    Test teacher dashboard endpoint with invalid teacher ID.
    Requirements: 4.2, 4.3
    """
    response = client.get('/teacher/api/dashboard/999/data.js')
    
    # Requirement 4.3: Should return HTTP status 404 with error message
    assert response.status_code == 404
    
    data = response.get_json()
    assert 'error' in data
    assert 'not found' in data['error'].lower()


def test_teacher_dashboard_no_students(app, client):
    """Test teacher dashboard endpoint with teacher who has no students."""
    with app.app_context():
        # Create a teacher with no students
        teacher2 = Teacher(
            teacher_id=2,
            name='Teacher Without Students',
            email='teacher2@test.com',
            subject='Physics'
        )
        db.session.add(teacher2)
        db.session.commit()
    
    response = client.get('/teacher/api/dashboard/2/data.js')
    
    assert response.status_code == 200
    assert response.content_type == 'application/javascript'
    
    data = response.data.decode('utf-8')
    
    import json
    import re
    match = re.search(r'window\.__TEACHER_DASHBOARD_DATA = ({.*});', data, re.DOTALL)
    dashboard_data = json.loads(match.group(1))
    
    # Should return empty data structure
    assert dashboard_data['student_count'] == 0
    assert dashboard_data['class_average'] == 0
    assert dashboard_data['at_risk_count'] == 0
    assert len(dashboard_data['interventions']) == 0


def test_teacher_dashboard_risk_calculation(client):
    """Test that risk scores are calculated correctly based on student metrics."""
    response = client.get('/teacher/api/dashboard/1/data.js')
    
    assert response.status_code == 200
    
    data = response.data.decode('utf-8')
    import json
    import re
    match = re.search(r'window\.__TEACHER_DASHBOARD_DATA = ({.*});', data, re.DOTALL)
    dashboard_data = json.loads(match.group(1))
    
    # Verify at-risk students are identified
    # Students E and F should be high risk based on their low metrics
    assert dashboard_data['at_risk_count'] >= 2
    
    # Verify interventions list contains high-risk students
    interventions = dashboard_data['interventions']
    assert len(interventions) >= 2
    
    # Verify interventions are sorted by risk score (descending)
    if len(interventions) > 1:
        for i in range(len(interventions) - 1):
            assert interventions[i]['risk_score'] >= interventions[i + 1]['risk_score']


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
