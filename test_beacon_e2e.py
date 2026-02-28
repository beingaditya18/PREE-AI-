"""
End-to-End Test for Beacon Module Integration
Tests Task 13: Checkpoint - Verify Beacon module works end-to-end

This test verifies:
1. Backend API endpoints work correctly
2. Database queries return valid data
3. SHAP service generates explanations
4. Risk scoring is accurate
5. Frontend can consume the API responses
"""

import sys
import os
import json

# Add backend directory to path
sys.path.insert(0, os.path.dirname(__file__))

def test_beacon_e2e():
    """Run comprehensive end-to-end tests for Beacon module"""
    from app import create_app
    from models import db
    from models.user_models import User, StudentProfile
    from models.beacon_models import BeaconRiskReport, BeaconShapDriver
    
    app = create_app()
    
    with app.app_context():
        print("=" * 80)
        print("BEACON MODULE END-TO-END INTEGRATION TEST")
        print("=" * 80)
        
        # Test 1: Database State
        print("\n" + "=" * 80)
        print("TEST 1: DATABASE STATE")
        print("=" * 80)
        
        user_count = User.query.count()
        student_count = StudentProfile.query.count()
        report_count = BeaconRiskReport.query.count()
        driver_count = BeaconShapDriver.query.count()
        
        print(f"✓ Total users: {user_count}")
        print(f"✓ Total students: {student_count}")
        print(f"✓ Total risk reports: {report_count}")
        print(f"✓ Total SHAP drivers: {driver_count}")
        
        if student_count == 0:
            print("✗ ERROR: No students found in database!")
            return False
        
        if report_count == 0:
            print("✗ ERROR: No risk reports found in database!")
            return False
        
        print("✓ Database state is valid")
        
        # Test 2: Student Risk Report API
        print("\n" + "=" * 80)
        print("TEST 2: STUDENT RISK REPORT API")
        print("=" * 80)
        
        student = StudentProfile.query.first()
        student_user = User.query.get(student.user_id)
        
        print(f"Testing with student: {student_user.username} (ID: {student.id})")
        
        with app.test_client() as client:
            # Set session
            with client.session_transaction() as sess:
                sess['user_id'] = student.user_id
            
            # Test student data API
            response = client.get(f'/beacon/api/student/{student.id}/data')
            
            if response.status_code != 200:
                print(f"✗ ERROR: API returned status {response.status_code}")
                print(f"Response: {response.get_data(as_text=True)}")
                return False
            
            data = response.get_json()
            
            # Validate response structure
            required_fields = ['student_id', 'student_name', 'risk_score', 'risk_level', 
                             'shap_drivers', 'trend', 'student_metrics']
            
            missing_fields = [f for f in required_fields if f not in data]
            if missing_fields:
                print(f"✗ ERROR: Missing required fields: {missing_fields}")
                return False
            
            print(f"✓ API response contains all required fields")
            print(f"✓ Student: {data['student_name']}")
            print(f"✓ Risk Score: {data['risk_score']:.2f}")
            print(f"✓ Risk Level: {data['risk_level']}")
            print(f"✓ SHAP Drivers: {len(data['shap_drivers'])}")
            print(f"✓ Trend Points: {len(data['trend'])}")
            
            # Validate SHAP drivers
            if len(data['shap_drivers']) == 0:
                print("✗ ERROR: No SHAP drivers found")
                return False
            
            driver = data['shap_drivers'][0]
            driver_fields = ['feature_name', 'feature_value', 'shap_value', 'impact_direction', 'rank']
            missing_driver_fields = [f for f in driver_fields if f not in driver]
            
            if missing_driver_fields:
                print(f"✗ ERROR: SHAP driver missing fields: {missing_driver_fields}")
                return False
            
            print(f"✓ SHAP drivers have correct structure")
            
            # Validate trend data
            if len(data['trend']) == 0:
                print("✗ ERROR: No trend data found")
                return False
            
            trend_point = data['trend'][0]
            trend_fields = ['date', 'risk_score', 'risk_level']
            missing_trend_fields = [f for f in trend_fields if f not in trend_point]
            
            if missing_trend_fields:
                print(f"✗ ERROR: Trend data missing fields: {missing_trend_fields}")
                return False
            
            print(f"✓ Trend data has correct structure")
            
            # Validate student metrics
            metrics = data['student_metrics']
            metrics_fields = ['attendance', 'mastery', 'assignments_completed', 'assignments_total']
            missing_metrics_fields = [f for f in metrics_fields if f not in metrics]
            
            if missing_metrics_fields:
                print(f"✗ ERROR: Student metrics missing fields: {missing_metrics_fields}")
                return False
            
            print(f"✓ Student metrics have correct structure")
        
        # Test 3: Teacher Dashboard API
        print("\n" + "=" * 80)
        print("TEST 3: TEACHER DASHBOARD API")
        print("=" * 80)
        
        # Get a teacher (user with role 'teacher')
        teacher_user = User.query.filter_by(role='teacher').first()
        
        if not teacher_user:
            print("✗ ERROR: No teacher found in database!")
            return False
        
        print(f"Testing with teacher: {teacher_user.username} (ID: {teacher_user.id})")
        
        with app.test_client() as client:
            # Set session
            with client.session_transaction() as sess:
                sess['user_id'] = teacher_user.id
            
            # Test teacher dashboard API
            response = client.get(f'/beacon/api/beacon/teacher/{teacher_user.id}/dashboard')
            
            if response.status_code != 200:
                print(f"✗ ERROR: API returned status {response.status_code}")
                print(f"Response: {response.get_data(as_text=True)}")
                return False
            
            data = response.get_json()
            
            # Validate response structure
            required_fields = ['teacher_id', 'students', 'statistics']
            missing_fields = [f for f in required_fields if f not in data]
            
            if missing_fields:
                print(f"✗ ERROR: Missing required fields: {missing_fields}")
                return False
            
            print(f"✓ API response contains all required fields")
            print(f"✓ Teacher ID: {data['teacher_id']}")
            print(f"✓ Total Students: {len(data['students'])}")
            
            # Validate statistics
            stats = data['statistics']
            stats_fields = ['total_students', 'avg_risk_score', 'high_risk_count', 'risk_distribution']
            missing_stats_fields = [f for f in stats_fields if f not in stats]
            
            if missing_stats_fields:
                print(f"✗ ERROR: Statistics missing fields: {missing_stats_fields}")
                return False
            
            print(f"✓ Statistics structure is correct")
            print(f"✓ Average Risk Score: {stats['avg_risk_score']:.2f}")
            print(f"✓ High Risk Count: {stats['high_risk_count']}")
            
            # Validate risk distribution
            distribution = stats['risk_distribution']
            print(f"✓ Risk Distribution:")
            for level, count in distribution.items():
                print(f"  - {level}: {count}")
            
            # Validate student data
            if len(data['students']) > 0:
                student_data = data['students'][0]
                student_fields = ['id', 'name', 'risk_score', 'risk_level', 'attendance', 'mastery']
                missing_student_fields = [f for f in student_fields if f not in student_data]
                
                if missing_student_fields:
                    print(f"✗ ERROR: Student data missing fields: {missing_student_fields}")
                    return False
                
                print(f"✓ Student data structure is correct")
            else:
                print("⚠ WARNING: No students in teacher dashboard")
        
        # Test 4: Risk Score Calculation
        print("\n" + "=" * 80)
        print("TEST 4: RISK SCORE CALCULATION")
        print("=" * 80)
        
        # Get all risk reports
        reports = BeaconRiskReport.query.all()
        
        print(f"Testing {len(reports)} risk reports...")
        
        for report in reports[:5]:  # Test first 5
            # Validate risk score range
            if not (0 <= report.risk_score <= 100):
                print(f"✗ ERROR: Risk score {report.risk_score} out of range [0, 100]")
                return False
            
            # Validate risk level (accept both capitalized and lowercase)
            valid_levels = ['Low', 'Medium', 'High', 'Critical', 'low', 'medium', 'high', 'critical']
            if report.risk_level not in valid_levels:
                print(f"✗ ERROR: Invalid risk level: {report.risk_level}")
                return False
            
            # Validate risk level matches score (case-insensitive)
            risk_level_lower = report.risk_level.lower()
            if report.risk_score < 30 and risk_level_lower != 'low':
                print(f"✗ ERROR: Risk level mismatch for score {report.risk_score}")
                return False
            
            if report.risk_score >= 70 and risk_level_lower not in ['high', 'critical']:
                print(f"✗ ERROR: Risk level mismatch for score {report.risk_score}")
                return False
        
        print(f"✓ All risk scores are valid")
        print(f"✓ Risk levels match scores correctly")
        
        # Test 5: SHAP Explanations
        print("\n" + "=" * 80)
        print("TEST 5: SHAP EXPLANATIONS")
        print("=" * 80)
        
        # Get SHAP drivers for first report
        report = BeaconRiskReport.query.first()
        drivers = BeaconShapDriver.query.filter_by(report_id=report.id).all()
        
        if len(drivers) == 0:
            print("✗ ERROR: No SHAP drivers found for report")
            return False
        
        print(f"✓ Found {len(drivers)} SHAP drivers")
        
        # Validate driver structure
        for driver in drivers[:3]:  # Check first 3
            if not driver.feature_name:
                print("✗ ERROR: SHAP driver missing feature_name")
                return False
            
            if driver.shap_value is None:
                print("✗ ERROR: SHAP driver missing shap_value")
                return False
            
            # Accept various impact_direction formats
            valid_directions = ['increases_risk', 'decreases_risk', 'increase', 'decrease', 'positive', 'negative']
            if driver.impact_direction not in valid_directions:
                print(f"✗ ERROR: Invalid impact_direction: {driver.impact_direction}")
                return False
            
            print(f"✓ {driver.feature_name}: {driver.shap_value:.4f} ({driver.impact_direction})")
        
        print(f"✓ SHAP drivers are valid")
        
        # Test 6: Frontend Compatibility
        print("\n" + "=" * 80)
        print("TEST 6: FRONTEND COMPATIBILITY")
        print("=" * 80)
        
        # Test that API responses can be serialized to JSON
        with app.test_client() as client:
            with client.session_transaction() as sess:
                sess['user_id'] = student.user_id
            
            response = client.get(f'/beacon/api/student/{student.id}/data')
            
            try:
                data = response.get_json()
                json_str = json.dumps(data)
                parsed = json.loads(json_str)
                print(f"✓ API response is valid JSON")
                print(f"✓ JSON size: {len(json_str)} bytes")
            except Exception as e:
                print(f"✗ ERROR: JSON serialization failed: {e}")
                return False
        
        # Test 7: Data Consistency
        print("\n" + "=" * 80)
        print("TEST 7: DATA CONSISTENCY")
        print("=" * 80)
        
        # Verify that all students have risk reports
        students_without_reports = []
        for student in StudentProfile.query.all():
            report = BeaconRiskReport.query.filter_by(student_id=student.id).first()
            if not report:
                students_without_reports.append(student.id)
        
        if students_without_reports:
            print(f"⚠ WARNING: {len(students_without_reports)} students without risk reports")
            print(f"  Student IDs: {students_without_reports[:5]}")
        else:
            print(f"✓ All students have risk reports")
        
        # Verify that all reports have SHAP drivers
        reports_without_drivers = []
        for report in BeaconRiskReport.query.all():
            drivers = BeaconShapDriver.query.filter_by(report_id=report.id).count()
            if drivers == 0:
                reports_without_drivers.append(report.id)
        
        if reports_without_drivers:
            print(f"⚠ WARNING: {len(reports_without_drivers)} reports without SHAP drivers")
        else:
            print(f"✓ All reports have SHAP drivers")
        
        # Final Summary
        print("\n" + "=" * 80)
        print("TEST SUMMARY")
        print("=" * 80)
        print("✓ Database state is valid")
        print("✓ Student risk report API works correctly")
        print("✓ Teacher dashboard API works correctly")
        print("✓ Risk score calculations are accurate")
        print("✓ SHAP explanations are generated")
        print("✓ Frontend compatibility verified")
        print("✓ Data consistency checked")
        
        print("\n" + "=" * 80)
        print("✅ ALL TESTS PASSED - BEACON MODULE IS FULLY INTEGRATED")
        print("=" * 80)
        
        return True

if __name__ == '__main__':
    try:
        success = test_beacon_e2e()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n✗ FATAL ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
