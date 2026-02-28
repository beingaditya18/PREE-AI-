"""
Test script for Task 12: Beacon student risk report endpoint

This script tests:
- GET /api/beacon/student/<student_id>/report.js endpoint
- Validates JavaScript response format
- Checks for required fields in window.__BEACON_STUDENT_REPORT
- Verifies SHAP values and recommendations are present
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models.pree_models import Student, Teacher, BeaconRiskAssessment, BeaconSHAP
from datetime import datetime, date


def test_beacon_report_endpoint():
    """Test the Beacon student risk report endpoint"""
    
    with app.app_context():
        # Create test teacher
        teacher = Teacher(
            name='Test Teacher',
            email='teacher@test.com',
            subject='Mathematics'
        )
        db.session.add(teacher)
        db.session.flush()
        
        # Create test student with performance metrics
        student = Student(
            name='Test Student',
            email='student@test.com',
            class_name='10th',
            stream='PCM',
            target_exam='JEE',
            enrollment_date=date.today(),
            attendance_rate=75.0,  # Below average
            avg_marks=65.0,  # Below average
            assignment_completion=70.0,  # Below average
            streak_days=10,
            safe_room_engagement=5,
            mindshield_alerts=3,  # Higher alerts
            integrity_flags=1,
            teacher_id=teacher.teacher_id
        )
        db.session.add(student)
        db.session.commit()
        
        student_id = student.student_id
        print(f"✓ Created test student with ID: {student_id}")
        print(f"  - Attendance: {student.attendance_rate}%")
        print(f"  - Avg Marks: {student.avg_marks}%")
        print(f"  - Assignment Completion: {student.assignment_completion}%")
        print(f"  - MindShield Alerts: {student.mindshield_alerts}")
        
        # Test the endpoint
        with app.test_client() as client:
            print(f"\n📡 Testing GET /api/beacon/student/{student_id}/report.js")
            
            response = client.get(f'/api/beacon/student/{student_id}/report.js')
            
            print(f"✓ Response status: {response.status_code}")
            assert response.status_code == 200, f"Expected 200, got {response.status_code}"
            
            # Check Content-Type header
            content_type = response.headers.get('Content-Type')
            print(f"✓ Content-Type: {content_type}")
            assert 'application/javascript' in content_type, f"Expected application/javascript, got {content_type}"
            
            # Get response data
            js_code = response.data.decode('utf-8')
            print(f"✓ Response length: {len(js_code)} characters")
            
            # Verify it's valid JavaScript setting window.__BEACON_STUDENT_REPORT
            assert 'window.__BEACON_STUDENT_REPORT' in js_code, "Response should set window.__BEACON_STUDENT_REPORT"
            print("✓ Response sets window.__BEACON_STUDENT_REPORT")
            
            # Extract JSON data from JavaScript
            import json
            import re
            match = re.search(r'window\.__BEACON_STUDENT_REPORT = ({.*?});', js_code, re.DOTALL)
            assert match, "Could not extract JSON data from JavaScript"
            
            report_data = json.loads(match.group(1))
            print("\n📊 Report Data Structure:")
            print(f"  - risk_score: {report_data.get('risk_score')}")
            print(f"  - risk_level: {report_data.get('risk_level')}")
            print(f"  - shap_values count: {len(report_data.get('shap_values', []))}")
            print(f"  - recommendations count: {len(report_data.get('recommendations', []))}")
            print(f"  - trend_data count: {len(report_data.get('trend_data', []))}")
            
            # Verify required fields
            assert 'risk_score' in report_data, "Missing risk_score field"
            assert 'risk_level' in report_data, "Missing risk_level field"
            assert 'shap_values' in report_data, "Missing shap_values field"
            assert 'recommendations' in report_data, "Missing recommendations field"
            assert 'trend_data' in report_data, "Missing trend_data field"
            print("✓ All required fields present")
            
            # Verify risk_score is between 0 and 100
            risk_score = report_data['risk_score']
            assert 0 <= risk_score <= 100, f"Risk score {risk_score} not in range 0-100"
            print(f"✓ Risk score {risk_score} is in valid range")
            
            # Verify risk_level is one of: low, medium, high
            risk_level = report_data['risk_level']
            assert risk_level in ['low', 'medium', 'high'], f"Invalid risk level: {risk_level}"
            print(f"✓ Risk level '{risk_level}' is valid")
            
            # Verify SHAP values structure
            shap_values = report_data['shap_values']
            assert len(shap_values) > 0, "SHAP values should not be empty"
            
            for shap in shap_values:
                assert 'feature' in shap, "SHAP value missing 'feature' field"
                assert 'importance' in shap, "SHAP value missing 'importance' field"
                assert 'value' in shap, "SHAP value missing 'value' field"
            
            print(f"✓ SHAP values structure is valid")
            print("\n  Top SHAP features:")
            for i, shap in enumerate(shap_values[:3], 1):
                print(f"    {i}. {shap['feature']}: importance={shap['importance']:.3f}, value={shap['value']}")
            
            # Verify recommendations
            recommendations = report_data['recommendations']
            assert len(recommendations) > 0, "Recommendations should not be empty"
            assert all(isinstance(rec, str) for rec in recommendations), "All recommendations should be strings"
            print(f"✓ Recommendations structure is valid")
            print("\n  Recommendations:")
            for i, rec in enumerate(recommendations, 1):
                print(f"    {i}. {rec}")
            
            # Verify trend_data structure
            trend_data = report_data['trend_data']
            if len(trend_data) > 0:
                for trend in trend_data:
                    assert 'date' in trend, "Trend data missing 'date' field"
                    assert 'risk_score' in trend, "Trend data missing 'risk_score' field"
                print(f"✓ Trend data structure is valid ({len(trend_data)} data points)")
            
            # Verify assessment was stored in database
            assessment = BeaconRiskAssessment.query.filter_by(
                student_id=student_id
            ).order_by(BeaconRiskAssessment.assessment_date.desc()).first()
            
            assert assessment is not None, "Assessment should be stored in database"
            print(f"\n✓ Assessment stored in database (ID: {assessment.assessment_id})")
            print(f"  - Risk Score: {assessment.risk_score}")
            print(f"  - Risk Level: {assessment.risk_level}")
            
            # Verify SHAP values were stored
            shap_records = BeaconSHAP.query.filter_by(
                assessment_id=assessment.assessment_id
            ).all()
            
            assert len(shap_records) > 0, "SHAP values should be stored in database"
            print(f"✓ {len(shap_records)} SHAP values stored in database")
            
        # Test with invalid student ID
        with app.test_client() as client:
            print(f"\n📡 Testing with invalid student ID")
            
            response = client.get('/api/beacon/student/99999/report.js')
            
            print(f"✓ Response status: {response.status_code}")
            assert response.status_code == 404, f"Expected 404 for invalid student, got {response.status_code}"
            print("✓ Returns 404 for invalid student ID")
        
        print("\n" + "="*60)
        print("✅ All tests passed!")
        print("="*60)


if __name__ == '__main__':
    print("="*60)
    print("Task 12: Beacon Student Risk Report Endpoint Test")
    print("="*60)
    
    try:
        test_beacon_report_endpoint()
    except AssertionError as e:
        print(f"\n❌ Test failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
