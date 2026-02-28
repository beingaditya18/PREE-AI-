"""
Manual test for student dashboard endpoint.
This script makes a direct HTTP request to test the endpoint without importing all models.
"""

import requests
import json

def test_dashboard_endpoint():
    """Test the dashboard endpoint with a simple HTTP request."""
    
    # Assuming the Flask server is running on localhost:5000
    base_url = "http://localhost:5000"
    
    # Test with student_id = 1 (assuming this exists in the database)
    student_id = 1
    url = f"{base_url}/api/student/dashboard/{student_id}/data.js"
    
    print(f"Testing endpoint: {url}")
    print("-" * 60)
    
    try:
        response = requests.get(url, timeout=5)
        
        print(f"Status Code: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print(f"Response Length: {len(response.text)} characters")
        print()
        
        if response.status_code == 200:
            # Check if it's valid JavaScript
            if response.text.startswith('window.__STUDENT_DASHBOARD_DATA = '):
                print("✓ Response starts with correct variable assignment")
                
                # Extract and parse JSON
                json_start = response.text.index('{')
                json_end = response.text.rindex('}') + 1
                json_str = response.text[json_start:json_end]
                data = json.loads(json_str)
                
                print("✓ Response contains valid JSON")
                print()
                print("Data structure:")
                for key in data.keys():
                    print(f"  - {key}: {type(data[key]).__name__}")
                
                # Check required keys
                required_keys = [
                    'attendance_series',
                    'mastery_series',
                    'topic_mastery',
                    'assignments',
                    'exam_readiness',
                    'cards'
                ]
                
                missing_keys = [key for key in required_keys if key not in data]
                if missing_keys:
                    print(f"\n❌ Missing required keys: {missing_keys}")
                else:
                    print("\n✓ All required keys present")
                
                # Show sample data
                print("\nSample data:")
                print(f"  Exam Readiness: {data.get('exam_readiness', {})}")
                print(f"  Cards: {data.get('cards', {})}")
                print(f"  Assignments: {data.get('assignments', {})}")
                
                print("\n✅ Test PASSED!")
                return True
            else:
                print("❌ Response doesn't start with expected variable assignment")
                print(f"First 100 chars: {response.text[:100]}")
                return False
        else:
            print(f"❌ Unexpected status code: {response.status_code}")
            print(f"Response: {response.text[:500]}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to server. Is the Flask app running?")
        print("   Start the server with: python start_backend.py")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_invalid_student():
    """Test with invalid student ID."""
    base_url = "http://localhost:5000"
    url = f"{base_url}/api/student/dashboard/99999/data.js"
    
    print(f"\nTesting invalid student ID: {url}")
    print("-" * 60)
    
    try:
        response = requests.get(url, timeout=5)
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 404:
            print("✓ Correctly returns 404 for invalid student")
            return True
        else:
            print(f"❌ Expected 404, got {response.status_code}")
            return False
            
    except requests.exceptions.ConnectionError:
        print("❌ Could not connect to server")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


if __name__ == '__main__':
    print("=" * 60)
    print("Manual Test: Student Dashboard Endpoint")
    print("=" * 60)
    print()
    
    # Test 1: Valid student
    result1 = test_dashboard_endpoint()
    
    # Test 2: Invalid student
    result2 = test_invalid_student()
    
    print()
    print("=" * 60)
    if result1 and result2:
        print("All tests PASSED!")
    else:
        print("Some tests FAILED")
    print("=" * 60)
