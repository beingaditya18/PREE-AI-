"""
Simple Integration Test for Teacher Dashboard Endpoint

This test verifies the teacher dashboard endpoint works with the existing database.
"""

import sys
import os

# Add the backend directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db
from models.pree_models import Teacher, Student


def test_teacher_dashboard_endpoint():
    """Test the teacher dashboard endpoint with existing database."""
    
    # Create app
    app = create_app()
    
    with app.app_context():
        # Get a teacher from the database
        teacher = Teacher.query.first()
        
        if not teacher:
            print("No teachers found in database. Please run seed.py first.")
            return False
        
        print(f"Testing with teacher: {teacher.name} (ID: {teacher.teacher_id})")
        
        # Create test client
        client = app.test_client()
        
        # Test the endpoint
        response = client.get(f'/teacher/api/dashboard/{teacher.teacher_id}/data.js')
        
        print(f"Response status: {response.status_code}")
        print(f"Response content-type: {response.content_type}")
        
        if response.status_code != 200:
            print(f"ERROR: Expected status 200, got {response.status_code}")
            return False
        
        if response.content_type != 'application/javascript':
            print(f"ERROR: Expected content-type 'application/javascript', got '{response.content_type}'")
            return False
        
        # Check response content
        data = response.data.decode('utf-8')
        
        if 'window.__TEACHER_DASHBOARD_DATA' not in data:
            print("ERROR: Response does not contain window.__TEACHER_DASHBOARD_DATA")
            return False
        
        print("\n=== Response Preview ===")
        print(data[:500])
        print("...")
        
        # Parse the data
        import json
        import re
        
        match = re.search(r'window\.__TEACHER_DASHBOARD_DATA = ({.*});', data, re.DOTALL)
        if not match:
            print("ERROR: Could not parse JavaScript response")
            return False
        
        dashboard_data = json.loads(match.group(1))
        
        # Verify required fields
        required_fields = ['student_count', 'class_average', 'at_risk_count', 'risk_distribution', 'interventions']
        
        for field in required_fields:
            if field not in dashboard_data:
                print(f"ERROR: Missing required field: {field}")
                return False
        
        print("\n=== Dashboard Data ===")
        print(f"Student Count: {dashboard_data['student_count']}")
        print(f"Class Average: {dashboard_data['class_average']}")
        print(f"At Risk Count: {dashboard_data['at_risk_count']}")
        print(f"Risk Distribution: {dashboard_data['risk_distribution']}")
        print(f"Interventions: {len(dashboard_data['interventions'])} students")
        
        # Verify risk distribution structure
        if len(dashboard_data['risk_distribution']) != 3:
            print("ERROR: risk_distribution should have 3 levels")
            return False
        
        risk_levels = {item['level'] for item in dashboard_data['risk_distribution']}
        if risk_levels != {'low', 'medium', 'high'}:
            print(f"ERROR: risk_distribution should have low, medium, high levels, got {risk_levels}")
            return False
        
        print("\n✓ All tests passed!")
        return True


def test_invalid_teacher():
    """Test with invalid teacher ID."""
    
    app = create_app()
    client = app.test_client()
    
    response = client.get('/teacher/api/dashboard/99999/data.js')
    
    print(f"\nTesting invalid teacher ID...")
    print(f"Response status: {response.status_code}")
    
    if response.status_code != 404:
        print(f"ERROR: Expected status 404, got {response.status_code}")
        return False
    
    print("✓ Invalid teacher test passed!")
    return True


if __name__ == '__main__':
    print("=" * 60)
    print("Teacher Dashboard Endpoint Integration Test")
    print("=" * 60)
    
    success = True
    
    try:
        if not test_teacher_dashboard_endpoint():
            success = False
        
        if not test_invalid_teacher():
            success = False
    except Exception as e:
        print(f"\nERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        success = False
    
    print("\n" + "=" * 60)
    if success:
        print("ALL TESTS PASSED ✓")
    else:
        print("SOME TESTS FAILED ✗")
    print("=" * 60)
    
    sys.exit(0 if success else 1)
