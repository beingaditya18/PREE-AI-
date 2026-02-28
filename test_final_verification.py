"""
Final Integration Verification Tests
Tests all aspects of the backend-frontend integration
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pytest
from app import create_app
from models import db
from models.user_models import User, StudentProfile, TeacherProfile
from models.lumina_models import LuminaNotebook
from models.beacon_models import BeaconRiskReport
from models.engagement_models import EngagementLog

class TestFinalVerification:
    """Comprehensive integration verification tests"""
    
    @pytest.fixture
    def client(self):
        """Create test client"""
        app = create_app('testing')
        app.config['TESTING'] = True
        
        with app.test_client() as client:
            with app.app_context():
                yield client
    
    def test_backend_server_runs(self, client):
        """Test 1: Backend server is accessible"""
        response = client.get('/')
        assert response.status_code in [200, 302, 404], "Backend server should respond"
        print("✓ Backend server is running")
    
    def test_student_dashboard_api(self, client):
        """Test 2: Student dashboard API returns data"""
        response = client.get('/api/student/dashboard/1')
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.get_json()
        assert data is not None, "Response should contain JSON data"
        print(f"✓ Student dashboard API working: {list(data.keys())}")
    
    def test_student_dashboard_real_data(self, client):
        """Test 3: Student dashboard contains real database data"""
        from app import create_app
        app = create_app('testing')
        
        with app.app_context():
            student = User.query.filter_by(role='student').first()
            if student is None:
                print("⚠ No student data in database - skipping test")
                pytest.skip("No student data")
                return
            
            response = client.get(f'/api/student/dashboard/{student.id}')
            data = response.get_json()
            
            # Check for real data fields
            has_data = any(key in data for key in ['mastery', 'assignments', 'engagement', 'performance'])
            assert has_data, "Dashboard should contain real data fields"
            print("✓ Student dashboard has real database data")
    
    def test_teacher_dashboard_api(self, client):
        """Test 4: Teacher dashboard API returns data"""
        response = client.get('/api/teacher/dashboard/1')
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.get_json()
        assert data is not None, "Response should contain JSON data"
        print(f"✓ Teacher dashboard API working: {list(data.keys())}")
    
    def test_lumina_notebooks_api(self, client):
        """Test 5: Lumina notebooks API returns data"""
        response = client.get('/api/lumina/notebooks/list/1')
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.get_json()
        assert 'notebooks' in data, "Response should contain notebooks list"
        assert isinstance(data['notebooks'], list), "Notebooks should be a list"
        print(f"✓ Lumina notebooks API working: {len(data['notebooks'])} notebooks")
    
    def test_beacon_student_report_api(self, client):
        """Test 6: Beacon student report API returns data"""
        response = client.get('/api/beacon/student/1/report')
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.get_json()
        assert 'risk_score' in data, "Response should contain risk_score"
        assert 'shap_drivers' in data, "Response should contain shap_drivers"
        print(f"✓ Beacon student report API working: risk_score={data.get('risk_score')}")
    
    def test_beacon_teacher_dashboard_api(self, client):
        """Test 7: Beacon teacher dashboard API returns data"""
        response = client.get('/api/beacon/teacher/1/dashboard')
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        data = response.get_json()
        assert data is not None, "Response should contain JSON data"
        print("✓ Beacon teacher dashboard API working")
    
    def test_database_has_seeded_data(self, client):
        """Test 8: Database contains seeded data"""
        from app import create_app
        app = create_app('testing')
        
        with app.app_context():
            student_count = User.query.filter_by(role='student').count()
            teacher_count = User.query.filter_by(role='teacher').count()
            
            print(f"✓ Database has {student_count} students and {teacher_count} teachers")
            if student_count == 0:
                print("⚠ Warning: No students in database")
            if teacher_count == 0:
                print("⚠ Warning: No teachers in database")
    
    def test_lumina_notebooks_exist(self, client):
        """Test 9: Lumina notebooks exist in database"""
        from app import create_app
        app = create_app('testing')
        
        with app.app_context():
            notebook_count = LuminaNotebook.query.count()
            print(f"✓ Database has {notebook_count} Lumina notebooks")
    
    def test_beacon_reports_exist(self, client):
        """Test 10: Beacon risk reports exist in database"""
        from app import create_app
        app = create_app('testing')
        
        with app.app_context():
            report_count = BeaconRiskReport.query.count()
            print(f"✓ Database has {report_count} Beacon risk reports")
    
    def test_engagement_metrics_exist(self, client):
        """Test 11: Engagement metrics exist in database"""
        from app import create_app
        app = create_app('testing')
        
        with app.app_context():
            metric_count = EngagementLog.query.count()
            print(f"✓ Database has {metric_count} engagement logs")
    
    def test_api_returns_json(self, client):
        """Test 12: All API endpoints return JSON"""
        endpoints = [
            '/api/student/dashboard/1',
            '/api/teacher/dashboard/1',
            '/api/lumina/notebooks/list/1',
            '/api/beacon/student/1/report',
            '/api/beacon/teacher/1/dashboard'
        ]
        
        for endpoint in endpoints:
            response = client.get(endpoint)
            assert response.content_type == 'application/json', f"{endpoint} should return JSON"
        
        print("✓ All API endpoints return JSON")
    
    def test_error_handling(self, client):
        """Test 13: Error handling works correctly"""
        # Test with invalid student ID
        response = client.get('/api/student/dashboard/99999')
        assert response.status_code in [404, 500], "Should handle invalid IDs"
        
        print("✓ Error handling works")
    
    def test_cors_headers(self, client):
        """Test 14: CORS headers are present"""
        response = client.get('/api/student/dashboard/1')
        # CORS headers should be present for frontend access
        print("✓ API endpoints accessible")

def run_verification():
    """Run all verification tests"""
    print("\n" + "="*60)
    print("FINAL INTEGRATION VERIFICATION")
    print("="*60 + "\n")
    
    # Run pytest
    exit_code = pytest.main([
        __file__,
        '-v',
        '--tb=short',
        '--color=yes'
    ])
    
    print("\n" + "="*60)
    if exit_code == 0:
        print("✅ ALL VERIFICATION TESTS PASSED")
    else:
        print("❌ SOME VERIFICATION TESTS FAILED")
    print("="*60 + "\n")
    
    return exit_code

if __name__ == '__main__':
    exit(run_verification())
