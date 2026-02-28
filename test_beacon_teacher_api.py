"""
Test script for Beacon Teacher Dashboard API endpoint
Tests Task 12: Integrate Beacon teacher dashboard
"""

import sys
import json
from app import create_app
from models import db
from models.user_models import User, StudentProfile
from models.beacon_models import BeaconRiskReport

# Create app instance with development config (uses seeded database)
app = create_app('development')

def test_teacher_dashboard_api():
    """Test the teacher dashboard API endpoint"""
    print("=" * 60)
    print("Testing Beacon Teacher Dashboard API")
    print("=" * 60)
    
    # Use teacher ID 31 (from seeded database)
    teacher_id = 31
    
    with app.test_client() as client:
        # Create test session
        with client.session_transaction() as sess:
            sess['user_id'] = teacher_id
        
        print(f"\n1. Testing GET /api/beacon/teacher/{teacher_id}/dashboard")
        print("-" * 60)
        
        response = client.get(f'/beacon/api/beacon/teacher/{teacher_id}/dashboard')
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.get_json()
            
            print(f"\n✓ Success! API returned data")
            print(f"\nTeacher ID: {data.get('teacher_id')}")
            print(f"Total Students: {data.get('statistics', {}).get('total_students', 0)}")
            print(f"Average Risk Score: {data.get('statistics', {}).get('avg_risk_score', 0)}")
            print(f"High Risk Count: {data.get('statistics', {}).get('high_risk_count', 0)}")
            
            print(f"\nRisk Distribution:")
            distribution = data.get('statistics', {}).get('risk_distribution', {})
            for level, count in distribution.items():
                print(f"  {level}: {count}")
            
            print(f"\nStudents (showing first 5):")
            students = data.get('students', [])
            for i, student in enumerate(students[:5], 1):
                print(f"  {i}. {student['name']} - Risk: {student['risk_level']} ({student['risk_score']:.1f})")
            
            if len(students) > 5:
                print(f"  ...and {len(students) - 5} more students")
            
            # Verify data structure
            print(f"\n2. Verifying Data Structure")
            print("-" * 60)
            
            required_fields = ['teacher_id', 'students', 'statistics']
            missing_fields = [f for f in required_fields if f not in data]
            
            if missing_fields:
                print(f"✗ Missing required fields: {missing_fields}")
                return False
            else:
                print(f"✓ All required fields present")
            
            # Verify student data structure
            if students:
                student = students[0]
                student_fields = ['id', 'name', 'risk_score', 'risk_level', 'attendance', 'mastery']
                missing_student_fields = [f for f in student_fields if f not in student]
                
                if missing_student_fields:
                    print(f"✗ Missing student fields: {missing_student_fields}")
                    return False
                else:
                    print(f"✓ Student data structure correct")
            
            # Verify statistics structure
            stats = data.get('statistics', {})
            stats_fields = ['total_students', 'avg_risk_score', 'high_risk_count', 'risk_distribution']
            missing_stats_fields = [f for f in stats_fields if f not in stats]
            
            if missing_stats_fields:
                print(f"✗ Missing statistics fields: {missing_stats_fields}")
                return False
            else:
                print(f"✓ Statistics structure correct")
            
            print(f"\n3. Testing Filtering Logic")
            print("-" * 60)
            
            # Test filtering by risk level
            high_risk = [s for s in students if s['risk_level'] in ['High', 'Critical']]
            print(f"✓ High-risk students: {len(high_risk)}")
            
            medium_risk = [s for s in students if s['risk_level'] == 'Medium']
            print(f"✓ Medium-risk students: {len(medium_risk)}")
            
            low_risk = [s for s in students if s['risk_level'] == 'Low']
            print(f"✓ Low-risk students: {len(low_risk)}")
            
            print(f"\n" + "=" * 60)
            print("✓ ALL TESTS PASSED!")
            print("=" * 60)
            
            return True
            
        else:
            print(f"✗ Error: Expected status 200, got {response.status_code}")
            print(f"Response: {response.get_data(as_text=True)}")
            return False

def test_database_state():
    """Check database state"""
    print("\n" + "=" * 60)
    print("Checking Database State")
    print("=" * 60)
    
    with app.app_context():
        # Count students
        student_count = StudentProfile.query.count()
        print(f"\nTotal students in database: {student_count}")
        
        # Count risk reports
        report_count = BeaconRiskReport.query.count()
        print(f"Total risk reports: {report_count}")
        
        # Show sample students
        students = StudentProfile.query.limit(5).all()
        print(f"\nSample students:")
        for student in students:
            user = User.query.get(student.user_id)
            print(f"  - {user.username} (ID: {student.id})")

if __name__ == '__main__':
    try:
        test_database_state()
        success = test_teacher_dashboard_api()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n✗ Error: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
