"""
Comprehensive test for Task 26: PREE AI Offline Learning endpoints

This test verifies:
- Subtask 26.1: GET /api/pree/offline-content/<student_id>.js endpoint
- Subtask 26.2: POST /api/pree/offline-content/download endpoint
- Subtask 26.3: /pages/offline-learning.html page

Requirements: 24.1-24.11
"""

import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from models import db
from models.pree_models import Student, OfflineContentPackage
from datetime import datetime
import json

# Create app instance
app = create_app()


def setup_test_data():
    """Create test data for offline learning tests"""
    with app.app_context():
        # Create test student if not exists
        student = Student.query.filter_by(student_id=1).first()
        if not student:
            student = Student(
                student_id=1,
                name='Test Student',
                email='test@example.com',
                class_name='12th',
                stream='PCM',
                target_exam='JEE',
                attendance_rate=85.0,
                avg_marks=75.0
            )
            db.session.add(student)
        
        # Create test offline content packages
        # Clear existing packages first
        OfflineContentPackage.query.delete()
        
        packages = [
            {
                'package_name': 'Physics Complete Course',
                'subject': 'Physics',
                'size_mb': 250.5,
                'description': 'Complete physics course with videos and notes',
                'content_type': 'mixed'
            },
            {
                'package_name': 'Chemistry Organic Reactions',
                'subject': 'Chemistry',
                'size_mb': 180.0,
                'description': 'Comprehensive organic chemistry reactions guide',
                'content_type': 'pdf'
            },
            {
                'package_name': 'Mathematics Calculus',
                'subject': 'Mathematics',
                'size_mb': 120.75,
                'description': 'Calculus concepts and problem solving',
                'content_type': 'video'
            },
            {
                'package_name': 'JEE Mock Tests',
                'subject': 'Mixed',
                'size_mb': 95.25,
                'description': 'JEE Main and Advanced mock test series',
                'content_type': 'quiz'
            }
        ]
        
        for pkg_data in packages:
            pkg = OfflineContentPackage(**pkg_data)
            db.session.add(pkg)
        
        db.session.commit()
        print("✓ Test data created successfully")


def test_offline_content_listing_endpoint():
    """
    Test Subtask 26.1: GET /api/pree/offline-content/<student_id>.js
    Requirements: 24.1, 24.2, 24.3, 24.4, 24.5, 24.6, 24.7
    """
    print("\n" + "=" * 70)
    print("Subtask 26.1: Testing Offline Content Listing Endpoint")
    print("=" * 70)
    
    with app.test_client() as client:
        # Test 1: Valid student_id (Requirement 24.1, 24.2)
        print("\n[Test 1] Testing valid student_id...")
        response = client.get('/api/pree/offline-content/1.js')
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print(f"✓ Status code: {response.status_code}")
        
        # Requirement 24.4: Check Content-Type header
        assert response.content_type == 'application/javascript', \
            f"Expected application/javascript, got {response.content_type}"
        print(f"✓ Content-Type: {response.content_type}")
        
        # Parse JavaScript response
        js_content = response.data.decode('utf-8')
        
        # Requirement 24.4: Check for window.__OFFLINE_CONTENT_DATA
        assert 'window.__OFFLINE_CONTENT_DATA' in js_content, \
            "Response should contain window.__OFFLINE_CONTENT_DATA"
        print("✓ Response contains window.__OFFLINE_CONTENT_DATA")
        
        # Extract JSON data from JavaScript
        json_start = js_content.find('{')
        json_end = js_content.rfind('}') + 1
        json_str = js_content[json_start:json_end]
        data = json.loads(json_str)
        
        # Requirement 24.5: Check packages array
        assert 'packages' in data, "Response should contain packages array"
        assert isinstance(data['packages'], list), "packages should be an array"
        assert len(data['packages']) > 0, "packages array should not be empty"
        print(f"✓ Found {len(data['packages'])} packages")
        
        # Verify package structure
        first_package = data['packages'][0]
        assert 'package_name' in first_package, "Package should have package_name"
        assert 'size_mb' in first_package, "Package should have size_mb"
        print(f"✓ Package structure valid: {first_package['package_name']} ({first_package['size_mb']} MB)")
        
        # Requirement 24.6: Check downloaded_packages array
        assert 'downloaded_packages' in data, "Response should contain downloaded_packages array"
        assert isinstance(data['downloaded_packages'], list), "downloaded_packages should be an array"
        print(f"✓ Found {len(data['downloaded_packages'])} downloaded packages")
        
        # Requirement 24.7: Check sync_status object
        assert 'sync_status' in data, "Response should contain sync_status object"
        assert isinstance(data['sync_status'], dict), "sync_status should be an object"
        assert 'last_sync' in data['sync_status'], "sync_status should have last_sync timestamp"
        print(f"✓ Sync status: Last sync at {data['sync_status']['last_sync']}")
        
        # Test 2: Invalid student_id (Requirement 24.2)
        print("\n[Test 2] Testing invalid student_id...")
        response = client.get('/api/pree/offline-content/99999.js')
        
        assert response.status_code == 200, "Should return 200 with error in JS"
        js_content = response.data.decode('utf-8')
        assert 'error' in js_content.lower(), "Should contain error message"
        print("✓ Invalid student_id handled correctly")
        
        print("\n✅ Subtask 26.1: All tests passed!")
        return True


def test_offline_content_download_endpoint():
    """
    Test Subtask 26.2: POST /api/pree/offline-content/download
    Requirements: 24.8, 24.9, 24.10
    """
    print("\n" + "=" * 70)
    print("Subtask 26.2: Testing Offline Content Download Endpoint")
    print("=" * 70)
    
    with app.test_client() as client:
        # Get a valid package_id
        with app.app_context():
            package = OfflineContentPackage.query.first()
            package_id = package.id if package else 1
        
        # Test 1: Valid download request (Requirements 24.8, 24.9, 24.10)
        print("\n[Test 1] Testing valid download request...")
        response = client.post('/api/pree/offline-content/download', data={
            'student_id': '1',
            'package_id': str(package_id)
        }, follow_redirects=False)
        
        assert response.status_code == 302, f"Expected redirect (302), got {response.status_code}"
        print(f"✓ Status code: {response.status_code} (redirect)")
        
        # Check redirect location
        location = response.headers.get('Location', '')
        assert '/pages/offline-learning.html' in location, \
            f"Should redirect to offline-learning.html, got {location}"
        print(f"✓ Redirects to: {location}")
        
        # Check for success status in redirect
        assert 'status=success' in location, "Redirect should contain status=success"
        print("✓ Redirect contains status=success")
        
        # Test 2: Missing student_id
        print("\n[Test 2] Testing missing student_id...")
        response = client.post('/api/pree/offline-content/download', data={
            'package_id': str(package_id)
        }, follow_redirects=False)
        
        assert response.status_code == 302, "Should redirect on error"
        location = response.headers.get('Location', '')
        assert 'status=error' in location, "Should contain error status"
        print("✓ Missing student_id handled correctly")
        
        # Test 3: Missing package_id (Requirement 24.9)
        print("\n[Test 3] Testing missing package_id...")
        response = client.post('/api/pree/offline-content/download', data={
            'student_id': '1'
        }, follow_redirects=False)
        
        assert response.status_code == 302, "Should redirect on error"
        location = response.headers.get('Location', '')
        assert 'status=error' in location, "Should contain error status"
        assert 'package' in location.lower(), "Error should mention package"
        print("✓ Missing package_id handled correctly")
        
        # Test 4: Invalid package_id
        print("\n[Test 4] Testing invalid package_id...")
        response = client.post('/api/pree/offline-content/download', data={
            'student_id': '1',
            'package_id': '99999'
        }, follow_redirects=False)
        
        assert response.status_code == 302, "Should redirect on error"
        location = response.headers.get('Location', '')
        assert 'status=error' in location, "Should contain error status"
        print("✓ Invalid package_id handled correctly")
        
        print("\n✅ Subtask 26.2: All tests passed!")
        return True


def test_offline_learning_page():
    """
    Test Subtask 26.3: /pages/offline-learning.html page
    Requirement: 24.11
    """
    print("\n" + "=" * 70)
    print("Subtask 26.3: Testing Offline Learning Page")
    print("=" * 70)
    
    # Test 1: Check if page file exists
    print("\n[Test 1] Checking if page file exists...")
    page_path = 'pages/offline-learning.html'
    assert os.path.exists(page_path), f"Page file {page_path} should exist"
    print(f"✓ Page file exists: {page_path}")
    
    # Test 2: Check page content
    print("\n[Test 2] Checking page content...")
    with open(page_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    required_elements = [
        'Offline Learning',
        'window.__OFFLINE_CONTENT_DATA',
        '/api/pree/offline-content/',
        'downloadPackage',
        'Available Packages',
        'Downloaded Packages',
        'Sync Status',
        'Total Packages',
        'Downloaded'
    ]
    
    for element in required_elements:
        assert element in content, f"Page should contain: {element}"
        print(f"✓ Found: {element}")
    
    # Test 3: Check for form submission to download endpoint
    print("\n[Test 3] Checking download functionality...")
    assert '/api/pree/offline-content/download' in content, \
        "Page should have download endpoint"
    assert 'POST' in content or 'post' in content, \
        "Page should use POST method"
    print("✓ Download form configured correctly")
    
    print("\n✅ Subtask 26.3: All tests passed!")
    return True


def run_all_tests():
    """Run all Task 26 tests"""
    print("=" * 70)
    print("Task 26: PREE AI Offline Learning - Comprehensive Tests")
    print("=" * 70)
    
    try:
        # Setup test data
        print("\nSetting up test data...")
        setup_test_data()
        
        # Run all subtask tests
        test_offline_content_listing_endpoint()
        test_offline_content_download_endpoint()
        test_offline_learning_page()
        
        print("\n" + "=" * 70)
        print("✅ ALL TASK 26 TESTS PASSED!")
        print("=" * 70)
        print("\nTask 26 Implementation Summary:")
        print("  ✓ Subtask 26.1: Offline Content listing endpoint")
        print("  ✓ Subtask 26.2: Offline Content download endpoint")
        print("  ✓ Subtask 26.3: Offline Learning frontend page")
        print("\nAll requirements (24.1-24.11) verified successfully!")
        print("=" * 70)
        
        return True
        
    except AssertionError as e:
        print(f"\n❌ Test failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return False
    except Exception as e:
        print(f"\n❌ Unexpected error: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    success = run_all_tests()
    sys.exit(0 if success else 1)
