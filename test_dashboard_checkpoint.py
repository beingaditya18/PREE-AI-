"""
Task 6 Checkpoint: Verify Student and Teacher Dashboards Work

This test script verifies that both student and teacher dashboards
are properly integrated with the backend and return correct data.
"""

import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db
from models.user_models import User, StudentProfile, TeacherProfile
from models.chat_models import ChatMessage
from models.engagement_models import Submission
from models.beacon_models import BeaconRiskReport
import json

def test_student_dashboard_api():
    """Test student dashboard API endpoint"""
    print("\n" + "="*60)
    print("TEST 1: Student Dashboard API")
    print("="*60)
    
    app = create_app('development')  # Use development config with real database
    
    with app.app_context():
        # Verify database has students
        students = User.query.filter_by(role='student').all()
        print(f"✓ Found {len(students)} students in database")
        
        if len(students) == 0:
            print("✗ ERROR: No students found in database. Run seed.py first.")
            return False
        
        # Test with first student
        test_student = students[0]
        print(f"✓ Testing with student: {test_student.username} (ID: {test_student.id})")
        
        # Create test client
        client = app.test_client()
        
        # Test API endpoint
        response = client.get(f'/student/api/dashboard/{test_student.id}')
        
        if response.status_code != 200:
            print(f"✗ ERROR: API returned status {response.status_code}")
            print(f"  Response: {response.data.decode()}")
            return False
        
        print(f"✓ API returned status 200")
        
        # Parse JSON response
        try:
            data = json.loads(response.data)
        except json.JSONDecodeError as e:
            print(f"✗ ERROR: Invalid JSON response: {e}")
            return False
        
        print(f"✓ Response is valid JSON")
        
        # Verify data structure
        required_keys = ['student_id', 'name', 'mastery', 'assignments', 'engagement', 'performance', 'attendance_data']
        missing_keys = [key for key in required_keys if key not in data]
        
        if missing_keys:
            print(f"✗ ERROR: Missing required keys: {missing_keys}")
            return False
        
        print(f"✓ All required keys present: {required_keys}")
        
        # Verify mastery data
        if 'overall' not in data['mastery'] or 'subjects' not in data['mastery']:
            print(f"✗ ERROR: Mastery data incomplete")
            return False
        
        print(f"✓ Mastery data structure correct")
        print(f"  - Overall mastery: {data['mastery']['overall']}%")
        print(f"  - Subjects tracked: {len(data['mastery']['subjects'])}")
        
        # Verify engagement data
        if not all(key in data['engagement'] for key in ['streak_days', 'total_questions', 'avg_confidence']):
            print(f"✗ ERROR: Engagement data incomplete")
            return False
        
        print(f"✓ Engagement data structure correct")
        print(f"  - Streak days: {data['engagement']['streak_days']}")
        print(f"  - Total questions: {data['engagement']['total_questions']}")
        print(f"  - Avg confidence: {data['engagement']['avg_confidence']:.2f}")
        
        # Verify assignments array
        if not isinstance(data['assignments'], list):
            print(f"✗ ERROR: Assignments is not an array")
            return False
        
        print(f"✓ Assignments array present ({len(data['assignments'])} assignments)")
        
        # Verify performance array
        if not isinstance(data['performance'], list):
            print(f"✗ ERROR: Performance is not an array")
            return False
        
        print(f"✓ Performance trend data present ({len(data['performance'])} data points)")
        
        # Verify attendance data
        if not isinstance(data['attendance_data'], list):
            print(f"✗ ERROR: Attendance data is not an array")
            return False
        
        print(f"✓ Attendance data present ({len(data['attendance_data'])} weeks)")
        
        print("\n✅ Student Dashboard API: ALL TESTS PASSED")
        return True

def test_teacher_dashboard_api():
    """Test teacher dashboard API endpoint"""
    print("\n" + "="*60)
    print("TEST 2: Teacher Dashboard API")
    print("="*60)
    
    app = create_app('development')  # Use development config with real database
    
    with app.app_context():
        # Verify database has teachers
        teachers = User.query.filter_by(role='teacher').all()
        print(f"✓ Found {len(teachers)} teachers in database")
        
        if len(teachers) == 0:
            print("✗ ERROR: No teachers found in database. Run seed.py first.")
            return False
        
        # Test with first teacher
        test_teacher = teachers[0]
        print(f"✓ Testing with teacher: {test_teacher.username} (ID: {test_teacher.id})")
        
        # Create test client
        client = app.test_client()
        
        # Test API endpoint
        response = client.get(f'/teacher/api/dashboard/{test_teacher.id}')
        
        if response.status_code != 200:
            print(f"✗ ERROR: API returned status {response.status_code}")
            print(f"  Response: {response.data.decode()}")
            return False
        
        print(f"✓ API returned status 200")
        
        # Parse JSON response
        try:
            data = json.loads(response.data)
        except json.JSONDecodeError as e:
            print(f"✗ ERROR: Invalid JSON response: {e}")
            return False
        
        print(f"✓ Response is valid JSON")
        
        # Verify data structure
        required_keys = ['teacher_id', 'teacher_name', 'overview', 'assignments', 'students', 'masteryDistribution', 'recentAlerts', 'interventions']
        missing_keys = [key for key in required_keys if key not in data]
        
        if missing_keys:
            print(f"✗ ERROR: Missing required keys: {missing_keys}")
            return False
        
        print(f"✓ All required keys present: {required_keys}")
        
        # Verify overview data
        overview_keys = ['totalStudents', 'avgMastery', 'atRiskCount', 'integrityFlags']
        if not all(key in data['overview'] for key in overview_keys):
            print(f"✗ ERROR: Overview data incomplete")
            return False
        
        print(f"✓ Overview data structure correct")
        print(f"  - Total students: {data['overview']['totalStudents']}")
        print(f"  - Average mastery: {data['overview']['avgMastery']:.1f}%")
        print(f"  - At-risk students: {data['overview']['atRiskCount']}")
        print(f"  - Integrity flags: {data['overview']['integrityFlags']}")
        
        # Verify assignments data
        assignment_keys = ['total', 'pendingSubmissions', 'completedSubmissions']
        if not all(key in data['assignments'] for key in assignment_keys):
            print(f"✗ ERROR: Assignment data incomplete")
            return False
        
        print(f"✓ Assignment statistics present")
        print(f"  - Total assignments: {data['assignments']['total']}")
        print(f"  - Pending submissions: {data['assignments']['pendingSubmissions']}")
        print(f"  - Completed submissions: {data['assignments']['completedSubmissions']}")
        
        # Verify students array
        if not isinstance(data['students'], list):
            print(f"✗ ERROR: Students is not an array")
            return False
        
        print(f"✓ Students array present ({len(data['students'])} students)")
        
        # Verify mastery distribution
        if not isinstance(data['masteryDistribution'], dict):
            print(f"✗ ERROR: Mastery distribution is not an object")
            return False
        
        print(f"✓ Mastery distribution data present")
        
        # Verify interventions array
        if not isinstance(data['interventions'], list):
            print(f"✗ ERROR: Interventions is not an array")
            return False
        
        print(f"✓ Interventions array present ({len(data['interventions'])} recommendations)")
        
        print("\n✅ Teacher Dashboard API: ALL TESTS PASSED")
        return True

def test_database_seeded():
    """Verify database has been seeded with test data"""
    print("\n" + "="*60)
    print("TEST 3: Database Seeding Verification")
    print("="*60)
    
    app = create_app('development')  # Use development config with real database
    
    with app.app_context():
        # Check students
        student_count = User.query.filter_by(role='student').count()
        print(f"✓ Students in database: {student_count}")
        
        if student_count < 10:
            print(f"⚠ WARNING: Expected at least 10 students, found {student_count}")
        
        # Check teachers
        teacher_count = User.query.filter_by(role='teacher').count()
        print(f"✓ Teachers in database: {teacher_count}")
        
        if teacher_count < 1:
            print(f"✗ ERROR: No teachers found. Run seed.py first.")
            return False
        
        # Check chat messages
        chat_count = ChatMessage.query.count()
        print(f"✓ Chat messages in database: {chat_count}")
        
        # Check submissions
        submission_count = Submission.query.count()
        print(f"✓ Submissions in database: {submission_count}")
        
        # Check risk reports
        risk_report_count = BeaconRiskReport.query.count()
        print(f"✓ Risk reports in database: {risk_report_count}")
        
        print("\n✅ Database Seeding: VERIFIED")
        return True

def main():
    """Run all checkpoint tests"""
    print("\n" + "="*60)
    print("TASK 6 CHECKPOINT: DASHBOARD INTEGRATION VERIFICATION")
    print("="*60)
    print("\nThis test verifies that:")
    print("1. Student dashboard API returns correct data structure")
    print("2. Teacher dashboard API returns correct data structure")
    print("3. Database has been properly seeded")
    print("4. All required data is present and accessible")
    
    results = []
    
    # Run tests
    results.append(("Database Seeding", test_database_seeded()))
    results.append(("Student Dashboard API", test_student_dashboard_api()))
    results.append(("Teacher Dashboard API", test_teacher_dashboard_api()))
    
    # Summary
    print("\n" + "="*60)
    print("TEST SUMMARY")
    print("="*60)
    
    for test_name, passed in results:
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{test_name}: {status}")
    
    all_passed = all(result[1] for result in results)
    
    if all_passed:
        print("\n" + "="*60)
        print("✅ ALL TESTS PASSED - CHECKPOINT COMPLETE")
        print("="*60)
        print("\nBoth student and teacher dashboards are working correctly!")
        print("You can proceed to Task 7: Lumina notebook management integration.")
        return 0
    else:
        print("\n" + "="*60)
        print("❌ SOME TESTS FAILED - CHECKPOINT INCOMPLETE")
        print("="*60)
        print("\nPlease review the errors above and fix the issues.")
        return 1

if __name__ == '__main__':
    exit(main())
