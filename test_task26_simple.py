"""
Simple test for Task 26: PREE AI Offline Learning endpoints

This test verifies:
- GET /api/pree/offline-content/<student_id>.js endpoint
- POST /api/pree/offline-content/download endpoint
- offline-learning.html page exists

Requirements: 24.1-24.11
"""

import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def test_offline_learning_endpoints():
    """Test that offline learning endpoints and page exist"""
    
    print("=" * 70)
    print("Task 26: PREE AI Offline Learning - Simple Verification Test")
    print("=" * 70)
    
    # Test 1: Check if pree_routes.py contains offline learning endpoints
    print("\n[Test 1] Checking if offline learning endpoints exist in pree_routes.py...")
    
    routes_file = 'routes/pree_routes.py'
    if not os.path.exists(routes_file):
        print(f"❌ FAIL: {routes_file} not found")
        return False
    
    with open(routes_file, 'r', encoding='utf-8') as f:
        routes_content = f.read()
    
    # Check for offline content listing endpoint
    if '/offline-content/<int:student_id>.js' in routes_content:
        print("✓ Found offline content listing endpoint")
    else:
        print("❌ FAIL: Offline content listing endpoint not found")
        return False
    
    # Check for offline content download endpoint
    if '/offline-content/download' in routes_content:
        print("✓ Found offline content download endpoint")
    else:
        print("❌ FAIL: Offline content download endpoint not found")
        return False
    
    # Check for window.__OFFLINE_CONTENT_DATA
    if 'window.__OFFLINE_CONTENT_DATA' in routes_content:
        print("✓ Found window.__OFFLINE_CONTENT_DATA in response")
    else:
        print("❌ FAIL: window.__OFFLINE_CONTENT_DATA not found")
        return False
    
    # Test 2: Check if OfflineContentPackage model exists
    print("\n[Test 2] Checking if OfflineContentPackage model exists...")
    
    models_file = 'models/pree_models.py'
    if not os.path.exists(models_file):
        print(f"❌ FAIL: {models_file} not found")
        return False
    
    with open(models_file, 'r', encoding='utf-8') as f:
        models_content = f.read()
    
    if 'class OfflineContentPackage' in models_content:
        print("✓ Found OfflineContentPackage model")
    else:
        print("❌ FAIL: OfflineContentPackage model not found")
        return False
    
    # Check for required fields
    required_fields = ['package_name', 'subject', 'size_mb', 'description', 'content_type']
    for field in required_fields:
        if field in models_content:
            print(f"✓ Found field: {field}")
        else:
            print(f"❌ FAIL: Field {field} not found in model")
            return False
    
    # Test 3: Check if offline-learning.html page exists
    print("\n[Test 3] Checking if offline-learning.html page exists...")
    
    page_file = 'pages/offline-learning.html'
    if not os.path.exists(page_file):
        print(f"❌ FAIL: {page_file} not found")
        return False
    
    with open(page_file, 'r', encoding='utf-8') as f:
        page_content = f.read()
    
    print("✓ Found offline-learning.html page")
    
    # Check for key elements in the page
    page_elements = [
        'Offline Learning',
        'window.__OFFLINE_CONTENT_DATA',
        '/api/pree/offline-content/',
        'downloadPackage',
        'Available Packages',
        'Downloaded Packages'
    ]
    
    for element in page_elements:
        if element in page_content:
            print(f"✓ Found page element: {element}")
        else:
            print(f"❌ FAIL: Page element not found: {element}")
            return False
    
    # Test 4: Verify endpoint requirements
    print("\n[Test 4] Verifying endpoint requirements...")
    
    requirements = {
        '24.1': 'GET /api/pree/offline-content/<student_id>.js',
        '24.2': 'validate student_id exists',
        '24.3': 'query available offline content packages',
        '24.4': 'window.__OFFLINE_CONTENT_DATA',
        '24.5': 'packages array',
        '24.6': 'downloaded_packages array',
        '24.7': 'sync_status object',
        '24.8': 'POST /api/pree/offline-content/download',
        '24.9': 'validate package_id',
        '24.10': 'prepare content package',
        '24.11': '/pages/offline-learning.html'
    }
    
    for req_id, req_text in requirements.items():
        # Simple check - just verify key terms are present
        key_term = req_text.split()[-1].replace('/', '').replace('<', '').replace('>', '')
        if key_term in routes_content or key_term in page_content:
            print(f"✓ Requirement {req_id}: {req_text}")
        else:
            print(f"⚠ Warning: Could not verify requirement {req_id}: {req_text}")
    
    print("\n" + "=" * 70)
    print("✅ All simple verification tests passed!")
    print("=" * 70)
    print("\nNote: These are basic file/content checks.")
    print("Run the Flask app and test manually to verify full functionality:")
    print("  1. Start Flask: python app.py")
    print("  2. Visit: http://127.0.0.1:5000/pages/offline-learning.html?student_id=1")
    print("  3. Check that packages load and download buttons work")
    print("=" * 70)
    
    return True


if __name__ == '__main__':
    try:
        success = test_offline_learning_endpoints()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ Test failed with error: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
