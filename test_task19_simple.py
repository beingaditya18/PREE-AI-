"""
Simple test suite for Task 19: PREE AI Hybrid Doubt Engine endpoints

This test validates the basic structure and imports without requiring
a full Flask app setup.

Requirements: 17.1-17.11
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


def test_hybrid_doubt_endpoints_exist():
    """Test that Hybrid Doubt endpoints are defined in pree_routes."""
    try:
        from routes import pree_routes
        import inspect
        
        # Get the source code of the module
        source = inspect.getsource(pree_routes)
        
        # Check for doubt submission endpoint
        doubt_ask_exists = "@pree_bp.route('/doubt/ask'" in source
        
        # Check for doubt history endpoint  
        doubts_history_exists = "@pree_bp.route('/doubts/<int:student_id>.js'" in source
        
        if doubt_ask_exists:
            print("✓ POST /api/pree/doubt/ask endpoint exists")
        else:
            print("✗ POST /api/pree/doubt/ask endpoint not found")
        
        if doubts_history_exists:
            print("✓ GET /api/pree/doubts/<student_id>.js endpoint exists")
        else:
            print("✗ GET /api/pree/doubts/<student_id>.js endpoint not found")
        
        return doubt_ask_exists and doubts_history_exists
        
    except Exception as e:
        print(f"✗ Error checking endpoints: {e}")
        return False


def test_hybrid_doubt_models_exist():
    """Test that HybridDoubt and DoubtEscalation models exist."""
    try:
        from models.pree_models import HybridDoubt, DoubtEscalation
        
        # Check HybridDoubt model attributes
        assert hasattr(HybridDoubt, 'id')
        assert hasattr(HybridDoubt, 'student_id')
        assert hasattr(HybridDoubt, 'doubt_text')
        assert hasattr(HybridDoubt, 'ai_answer')
        assert hasattr(HybridDoubt, 'confidence_score')
        assert hasattr(HybridDoubt, 'escalated')
        assert hasattr(HybridDoubt, 'timestamp')
        print("✓ HybridDoubt model has all required fields")
        
        # Check DoubtEscalation model attributes
        assert hasattr(DoubtEscalation, 'id')
        assert hasattr(DoubtEscalation, 'doubt_id')
        assert hasattr(DoubtEscalation, 'teacher_id')
        assert hasattr(DoubtEscalation, 'status')
        assert hasattr(DoubtEscalation, 'teacher_response')
        print("✓ DoubtEscalation model has all required fields")
        
        return True
        
    except ImportError as e:
        print(f"✗ Failed to import models: {e}")
        return False
    except AssertionError as e:
        print(f"✗ Model missing required field: {e}")
        return False


def test_frontend_page_exists():
    """Test that hybrid-doubt.html page exists."""
    page_path = os.path.join(os.path.dirname(__file__), 'pages', 'hybrid-doubt.html')
    
    if os.path.exists(page_path):
        print("✓ /pages/hybrid-doubt.html exists")
        
        # Check page content
        with open(page_path, 'r', encoding='utf-8') as f:
            content = f.read()
            
            checks = [
                ('Hybrid Doubt Engine' in content, "Page title 'Hybrid Doubt Engine'"),
                ('action="/api/pree/doubt/ask"' in content, "Form action to /api/pree/doubt/ask"),
                ('name="student_id"' in content, "Student ID input field"),
                ('name="doubt_text"' in content, "Doubt text input field"),
                ('historyContainer' in content, "Doubt history container"),
                ('window.__STUDENT_DOUBTS_DATA' in content, "JavaScript data variable reference")
            ]
            
            all_passed = True
            for check, description in checks:
                if check:
                    print(f"  ✓ {description}")
                else:
                    print(f"  ✗ {description}")
                    all_passed = False
            
            return all_passed
    else:
        print(f"✗ /pages/hybrid-doubt.html not found at {page_path}")
        return False


def test_route_implementation_structure():
    """Test that the route implementations have the correct structure."""
    try:
        import inspect
        from routes import pree_routes
        
        # Check doubt_ask function
        if hasattr(pree_routes, 'doubt_ask'):
            doubt_ask_func = getattr(pree_routes, 'doubt_ask')
            source = inspect.getsource(doubt_ask_func)
            
            checks = [
                ('student_id' in source, "Validates student_id"),
                ('doubt_text' in source, "Validates doubt_text"),
                ('ollama_service' in source.lower(), "Calls Ollama service"),
                ('confidence_score' in source, "Checks confidence score"),
                ('escalated' in source, "Handles escalation"),
                ('HybridDoubt' in source, "Creates HybridDoubt record"),
                ('DoubtEscalation' in source, "Creates DoubtEscalation record"),
                ('redirect' in source, "Redirects with parameters")
            ]
            
            print("\n✓ doubt_ask endpoint implementation:")
            all_passed = True
            for check, description in checks:
                if check:
                    print(f"  ✓ {description}")
                else:
                    print(f"  ✗ {description}")
                    all_passed = False
            
            return all_passed
        else:
            print("✗ doubt_ask function not found")
            return False
            
    except Exception as e:
        print(f"✗ Error checking route implementation: {e}")
        return False


def run_all_tests():
    """Run all tests and report results."""
    print("=" * 70)
    print("Task 19: PREE AI Hybrid Doubt Engine - Simple Test Suite")
    print("=" * 70)
    print()
    
    tests = [
        ("Module Imports", test_pree_routes_imports),
        ("Endpoint Definitions", test_hybrid_doubt_endpoints_exist),
        ("Database Models", test_hybrid_doubt_models_exist),
        ("Frontend Page", test_frontend_page_exists),
        ("Route Implementation", test_route_implementation_structure)
    ]
    
    results = []
    for test_name, test_func in tests:
        print(f"\n{test_name}:")
        print("-" * 70)
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"✗ Test failed with exception: {e}")
            results.append((test_name, False))
    
    # Summary
    print("\n" + "=" * 70)
    print("Test Summary:")
    print("=" * 70)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} tests passed")
    
    if passed == total:
        print("\n✅ All tests passed! Task 19 implementation is complete.")
        return True
    else:
        print(f"\n⚠️  {total - passed} test(s) failed. Please review the implementation.")
        return False


if __name__ == '__main__':
    success = run_all_tests()
    sys.exit(0 if success else 1)
