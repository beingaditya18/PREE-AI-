"""
Simple test suite for Task 20: PREE AI Revision Intelligence endpoint

This test validates the basic structure and imports without requiring
a full Flask app setup.

Requirements: 18.1-18.9
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def test_pree_routes_imports():
    """Test that pree_routes module can be imported."""
    try:
        from routes import pree_routes
        assert hasattr(pree_routes, 'pree_bp')
        print("✓ pree_routes module imports successfully")
        return True
    except ImportError as e:
        print(f"✗ Failed to import pree_routes: {e}")
        return False


def test_revision_intelligence_endpoint_exists():
    """Test that Revision Intelligence endpoint is defined in pree_routes."""
    try:
        from routes import pree_routes
        import inspect
        
        # Get the source code of the module
        source = inspect.getsource(pree_routes)
        
        # Check for revision intelligence endpoint
        revision_intelligence_exists = "@pree_bp.route('/revision-intelligence/<int:student_id>.js'" in source
        
        if revision_intelligence_exists:
            print("✓ GET /api/pree/revision-intelligence/<student_id>.js endpoint exists")
        else:
            print("✗ GET /api/pree/revision-intelligence/<student_id>.js endpoint not found")
            return False
        
        # Check for function definition
        function_exists = "def revision_intelligence_js(student_id):" in source
        
        if function_exists:
            print("✓ revision_intelligence_js function defined")
        else:
            print("✗ revision_intelligence_js function not found")
            return False
        
        return True
        
    except Exception as e:
        print(f"✗ Error checking endpoint: {e}")
        return False


def test_revision_intelligence_requirements():
    """Test that Revision Intelligence endpoint implements required fields."""
    try:
        from routes import pree_routes
        import inspect
        
        # Get the source code of the module
        source = inspect.getsource(pree_routes)
        
        # Check for required data fields in the implementation
        required_fields = [
            'today_topics',
            'upcoming_revisions',
            'retention_scores',
            'revision_history',
            'window.__REVISION_INTELLIGENCE_DATA'
        ]
        
        all_found = True
        for field in required_fields:
            if field in source:
                print(f"✓ Field '{field}' found in implementation")
            else:
                print(f"✗ Field '{field}' not found in implementation")
                all_found = False
        
        return all_found
        
    except Exception as e:
        print(f"✗ Error checking requirements: {e}")
        return False


def test_spaced_repetition_algorithm():
    """Test that spaced repetition algorithm is mentioned."""
    try:
        from routes import pree_routes
        import inspect
        
        # Get the source code of the module
        source = inspect.getsource(pree_routes)
        
        # Check for spaced repetition references
        has_spaced_repetition = 'spaced repetition' in source.lower() or 'sm-2' in source.lower()
        
        if has_spaced_repetition:
            print("✓ Spaced repetition algorithm referenced in implementation")
        else:
            print("✗ Spaced repetition algorithm not found")
            return False
        
        return True
        
    except Exception as e:
        print(f"✗ Error checking algorithm: {e}")
        return False


def test_helper_function_exists():
    """Test that helper function for subject mapping exists."""
    try:
        from routes import pree_routes
        import inspect
        
        # Get the source code of the module
        source = inspect.getsource(pree_routes)
        
        # Check for helper function
        helper_exists = "def get_subject_for_topic(" in source
        
        if helper_exists:
            print("✓ get_subject_for_topic helper function defined")
        else:
            print("✗ get_subject_for_topic helper function not found")
            return False
        
        return True
        
    except Exception as e:
        print(f"✗ Error checking helper function: {e}")
        return False


def test_revision_intelligence_html_exists():
    """Test that revision-intelligence.html page exists."""
    try:
        html_path = os.path.join(os.path.dirname(__file__), 'pages', 'revision-intelligence.html')
        
        if os.path.exists(html_path):
            print(f"✓ revision-intelligence.html page exists at {html_path}")
            
            # Check file content
            with open(html_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Check for key elements
            required_elements = [
                'Revision Intelligence',
                'window.__REVISION_INTELLIGENCE_DATA',
                'today_topics',
                'upcoming_revisions',
                'retention_scores',
                'revision_history',
                'Chart.js'
            ]
            
            all_found = True
            for element in required_elements:
                if element in content:
                    print(f"  ✓ Contains '{element}'")
                else:
                    print(f"  ✗ Missing '{element}'")
                    all_found = False
            
            return all_found
        else:
            print(f"✗ revision-intelligence.html page not found at {html_path}")
            return False
        
    except Exception as e:
        print(f"✗ Error checking HTML page: {e}")
        return False


def run_all_tests():
    """Run all tests and report results."""
    print("=" * 80)
    print("TASK 20: PREE AI Revision Intelligence - Simple Test Suite")
    print("=" * 80)
    
    tests = [
        ("Import pree_routes module", test_pree_routes_imports),
        ("Revision Intelligence endpoint exists", test_revision_intelligence_endpoint_exists),
        ("Required fields implemented", test_revision_intelligence_requirements),
        ("Spaced repetition algorithm", test_spaced_repetition_algorithm),
        ("Helper function exists", test_helper_function_exists),
        ("HTML page exists", test_revision_intelligence_html_exists),
    ]
    
    results = []
    
    for test_name, test_func in tests:
        print(f"\n[TEST] {test_name}")
        print("-" * 80)
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"✗ Test failed with exception: {e}")
            results.append((test_name, False))
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED!")
        return True
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        return False


if __name__ == '__main__':
    try:
        success = run_all_tests()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ TEST SUITE FAILED WITH EXCEPTION: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
