"""
Test script for Beacon student risk report API endpoint.
"""

import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(__file__))

def test_beacon_student_api():
    """Test the beacon student API endpoint."""
    from app import create_app
    from models import db
    from models.user_models import User, StudentProfile
    from models.beacon_models import BeaconRiskReport, BeaconShapDriver
    
    app = create_app()
    
    with app.app_context():
        print("=" * 60)
        print("BEACON STUDENT RISK REPORT API TEST")
        print("=" * 60)
        
        # Check database
        print("\n1. Database Status:")
        print(f"   Total users: {User.query.count()}")
        print(f"   Total students: {StudentProfile.query.count()}")
        print(f"   Total risk reports: {BeaconRiskReport.query.count()}")
        print(f"   Total SHAP drivers: {BeaconShapDriver.query.count()}")
        
        # Get first student
        student = StudentProfile.query.first()
        if not student:
            print("\n❌ No students found in database!")
            return
        
        student_user = User.query.get(student.user_id)
        print(f"\n2. Test Student:")
        print(f"   ID: {student.id}")
        print(f"   Email: {student_user.email}")
        print(f"   Attendance: {student.attendance_rate}")
        print(f"   Assignment Completion: {student.assignment_completion}")
        print(f"   Average Marks: {student.avg_marks}")
        
        # Test API endpoint
        print(f"\n3. Testing API Endpoint:")
        print(f"   URL: /beacon/api/student/{student.id}/data")
        
        with app.test_client() as client:
            # Login as the student
            with client.session_transaction() as sess:
                sess['user_id'] = student.user_id
            
            # Make API request
            response = client.get(f'/beacon/api/student/{student.id}/data')
            
            print(f"   Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.get_json()
                print(f"   ✅ API endpoint working!")
                print(f"\n4. Response Data:")
                print(f"   Student Name: {data.get('student_name')}")
                print(f"   Risk Score: {data.get('risk_score')}")
                print(f"   Risk Level: {data.get('risk_level')}")
                print(f"   SHAP Drivers: {len(data.get('shap_drivers', []))}")
                print(f"   Trend Points: {len(data.get('trend', []))}")
                
                # Display SHAP drivers
                if data.get('shap_drivers'):
                    print(f"\n5. SHAP Drivers:")
                    for driver in data['shap_drivers'][:5]:
                        print(f"   - {driver['feature_name']}: {driver['shap_value']:.4f} ({driver['impact_direction']})")
                
                # Display trend
                if data.get('trend'):
                    print(f"\n6. Risk Trend:")
                    for point in data['trend'][:3]:
                        print(f"   - {point['date']}: {point['risk_score']:.2f} ({point['risk_level']})")
                
                print("\n" + "=" * 60)
                print("✅ ALL TESTS PASSED!")
                print("=" * 60)
            else:
                print(f"   ❌ API endpoint failed!")
                print(f"   Response: {response.get_data(as_text=True)}")

if __name__ == '__main__':
    test_beacon_student_api()
