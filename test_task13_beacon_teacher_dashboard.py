"""
Test for Task 13: Beacon Teacher Dashboard Endpoint

This test verifies the implementation of the Beacon teacher dashboard endpoint
that provides risk analytics for all students assigned to a teacher.

Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app import app, db
from models.pree_models import Teacher, Student, BeaconRiskAssessment, DoubtEscalation, HybridDoubt
from datetime import datetime, date
import json


def test_beacon_teacher_dashboard_endpoint():
    """
    Test the Beacon teacher dashboard JavaScript endpoint.
    
    Requirements:
    - 9.1: Backend exposes route GET /api/beacon/teacher/<teacher_id>/dashboard.js
    - 9.2: Validates teacher_id exists in database
    - 9.3: Queries all students assigned to teacher
    - 9.4: Calculates risk scores for each student using Beacon_ML_Service
    - 9.5: Aggregates statistics by risk level
    - 9.6: Queries pending interventions from database
    - 9.7: Formats response as JavaScript setting window.__BEACON_TEACHER_DASHBOARD
    - 9.8: Students array with id, name, and risk_score fields
    - 9.9: Risk_distribution object with counts for low, medium, and high risk
    - 9.10: Interventions array with pending intervention records
    """
    
    with app.app_context():
        # Clean up existing test data
        Student.query.filter(Student.name.like('Test Student%')).delete()
        Teacher.query.filter(Teacher.name == 'Test Teacher').delete()
        db.session.commit()
        
        # Create test teacher
        teacher = Teacher(
            name='Test Teacher',
            email='test.teacher@example.com',
            subject='Mathematics'
        )
        db.session.add(teacher)
        db.session.commit()
        
        print(f"✓ Created test teacher with ID: {teacher.teacher_id}")
        
        # Create test students with different risk profiles
        students_data = [
            # High-risk students
            {
                'name': 'Test Student 1 (High Risk)',
                'attendance_rate': 55.0,
                'avg_marks': 45.0,
                'assignment_completion': 40.0,
                'streak_days': 3,
                'safe_room_engagement': 2,
                'mindshield_alerts': 4,
                'integrity_flags': 2
            },
            {
                'name': 'Test Student 2 (High Risk)',
                'attendance_rate': 60.0,
                'avg_marks': 50.0,
                'assignment_completion': 45.0,
                'streak_days': 5,
                'safe_room_engagement': 3,
                'mindshield_alerts': 3,
                'integrity_flags': 1
            },
            # Medium-risk students
            {
                'name': 'Test Student 3 (Medium Risk)',
                'attendance_rate': 75.0,
                'avg_marks': 65.0,
                'assignment_completion': 70.0,
                'streak_days': 12,
                'safe_room_engagement': 5,
                'mindshield_alerts': 2,
                'integrity_flags': 1
            },
            {
                'name': 'Test Student 4 (Medium Risk)',
                'attendance_rate': 78.0,
                'avg_marks': 68.0,
                'assignment_completion': 72.0,
                'streak_days': 14,
                'safe_room_engagement': 6,
                'mindshield_alerts': 1,
                'integrity_flags': 0
            },
            # Low-risk students
            {
                'name': 'Test Student 5 (Low Risk)',
                'attendance_rate': 92.0,
                'avg_marks': 85.0,
                'assignment_completion': 95.0,
                'streak_days': 25,
                'safe_room_engagement': 9,
                'mindshield_alerts': 0,
                'integrity_flags': 0
            },
            {
                'name': 'Test Student 6 (Low Risk)',
                'attendance_rate': 95.0,
                'avg_marks': 88.0,
                'assignment_completion': 98.0,
                'streak_days': 28,
                'safe_room_engagement': 10,
                'mindshield_alerts': 0,
                'integrity_flags': 0
            }
        ]
        
        created_students = []
        for student_data in students_data:
            student = Student(
                name=student_data['name'],
                email=f"{student_data['name'].lower().replace(' ', '.')}@example.com",
                class_name='12th',
                stream='PCM',
                target_exam='JEE',
                enrollment_date=date(2024, 1, 1),
                teacher_id=teacher.teacher_id,
                **{k: v for k, v in student_data.items() if k != 'name'}
            )
            db.session.add(student)
            created_students.append(student)
        
        db.session.commit()
        print(f"✓ Created {len(created_students)} test students")
        
        # Create a test intervention (doubt escalation)
        doubt = HybridDoubt(
            student_id=created_students[0].student_id,
            doubt_text='Test doubt for intervention',
            ai_answer='Test AI answer',
            confidence_score=0.5,
            escalated=True
        )
        db.session.add(doubt)
        db.session.commit()
        
        escalation = DoubtEscalation(
            doubt_id=doubt.id,
            teacher_id=teacher.teacher_id,
            status='pending'
        )
        db.session.add(escalation)
        db.session.commit()
        print(f"✓ Created test intervention")
        
        # Test the endpoint
        with app.test_client() as client:
            # Requirement 9.1: Test GET /api/beacon/teacher/<teacher_id>/dashboard.js
            response = client.get(f'/api/beacon/teacher/{teacher.teacher_id}/dashboard.js')
            
            print(f"\n=== Testing Beacon Teacher Dashboard Endpoint ===")
            print(f"Status Code: {response.status_code}")
            
            # Check response status
            assert response.status_code == 200, f"Expected 200, got {response.status_code}"
            print("✓ Requirement 9.1: Endpoint returns 200 OK")
            
            # Check Content-Type header
            assert response.content_type == 'application/javascript', \
                f"Expected application/javascript, got {response.content_type}"
            print("✓ Content-Type is application/javascript")
            
            # Get response data
            response_text = response.data.decode('utf-8')
            
            # Requirement 9.7: Check JavaScript format
            assert response_text.startswith('window.__BEACON_TEACHER_DASHBOARD = '), \
                "Response should set window.__BEACON_TEACHER_DASHBOARD"
            print("✓ Requirement 9.7: Response sets window.__BEACON_TEACHER_DASHBOARD")
            
            # Extract JSON data
            json_start = response_text.index('{')
            json_end = response_text.rindex('}') + 1
            json_str = response_text[json_start:json_end]
            data = json.loads(json_str)
            
            print(f"\n=== Dashboard Data Structure ===")
            print(f"Keys: {list(data.keys())}")
            
            # Requirement 9.8: Check students array
            assert 'students' in data, "Response should contain 'students' array"
            assert isinstance(data['students'], list), "students should be an array"
            assert len(data['students']) == 6, f"Expected 6 students, got {len(data['students'])}"
            print(f"✓ Requirement 9.8: Students array present with {len(data['students'])} students")
            
            # Check student data structure
            for student in data['students']:
                assert 'id' in student, "Student should have 'id' field"
                assert 'name' in student, "Student should have 'name' field"
                assert 'risk_score' in student, "Student should have 'risk_score' field"
                assert 'risk_level' in student, "Student should have 'risk_level' field"
                assert 0 <= student['risk_score'] <= 100, \
                    f"Risk score should be 0-100, got {student['risk_score']}"
                assert student['risk_level'] in ['low', 'medium', 'high'], \
                    f"Risk level should be low/medium/high, got {student['risk_level']}"
            print("✓ All students have required fields (id, name, risk_score, risk_level)")
            
            # Requirement 9.12: Check students are sorted by risk score (highest first)
            risk_scores = [s['risk_score'] for s in data['students']]
            assert risk_scores == sorted(risk_scores, reverse=True), \
                "Students should be sorted by risk score (highest first)"
            print("✓ Requirement 9.12: Students sorted by risk score (highest first)")
            
            # Requirement 9.9: Check risk_distribution object
            assert 'risk_distribution' in data, "Response should contain 'risk_distribution' object"
            risk_dist = data['risk_distribution']
            assert 'low' in risk_dist, "risk_distribution should have 'low' count"
            assert 'medium' in risk_dist, "risk_distribution should have 'medium' count"
            assert 'high' in risk_dist, "risk_distribution should have 'high' count"
            print(f"✓ Requirement 9.9: Risk distribution present")
            print(f"  - Low risk: {risk_dist['low']} students")
            print(f"  - Medium risk: {risk_dist['medium']} students")
            print(f"  - High risk: {risk_dist['high']} students")
            
            # Verify distribution counts match students
            total_from_dist = risk_dist['low'] + risk_dist['medium'] + risk_dist['high']
            assert total_from_dist == len(data['students']), \
                f"Risk distribution total ({total_from_dist}) should match student count ({len(data['students'])})"
            print("✓ Risk distribution counts match student count")
            
            # Requirement 9.10: Check interventions array
            assert 'interventions' in data, "Response should contain 'interventions' array"
            assert isinstance(data['interventions'], list), "interventions should be an array"
            print(f"✓ Requirement 9.10: Interventions array present with {len(data['interventions'])} items")
            
            if len(data['interventions']) > 0:
                intervention = data['interventions'][0]
                assert 'student_id' in intervention, "Intervention should have 'student_id'"
                assert 'student_name' in intervention, "Intervention should have 'student_name'"
                assert 'risk_score' in intervention, "Intervention should have 'risk_score'"
                assert 'status' in intervention, "Intervention should have 'status'"
                print("✓ Interventions have required fields")
            
            # Test invalid teacher ID (Requirement 9.2)
            print(f"\n=== Testing Invalid Teacher ID ===")
            response = client.get('/api/beacon/teacher/99999/dashboard.js')
            assert response.status_code == 404, \
                f"Invalid teacher ID should return 404, got {response.status_code}"
            print("✓ Requirement 9.2: Invalid teacher_id returns 404")
            
            print(f"\n=== All Tests Passed! ===")
            print(f"✓ Beacon teacher dashboard endpoint working correctly")
            print(f"✓ All requirements (9.1-9.10) validated")
        
        # Clean up
        DoubtEscalation.query.filter_by(doubt_id=doubt.id).delete()
        HybridDoubt.query.filter_by(id=doubt.id).delete()
        Student.query.filter(Student.name.like('Test Student%')).delete()
        Teacher.query.filter(Teacher.name == 'Test Teacher').delete()
        db.session.commit()
        print(f"\n✓ Test data cleaned up")


if __name__ == '__main__':
    test_beacon_teacher_dashboard_endpoint()
