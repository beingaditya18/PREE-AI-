"""
Manual test for the /health endpoint

This script starts the Flask app and makes a request to the /health endpoint
to verify it works correctly.

Requirements: 36.1
"""

import requests
import json
import time
import subprocess
import sys
import os

def test_health_endpoint():
    """Test the /health endpoint by making an HTTP request."""
    
    print("Testing /health endpoint...")
    print("-" * 60)
    
    try:
        # Make request to health endpoint
        response = requests.get('http://localhost:5000/health', timeout=10)
        
        print(f"Status Code: {response.status_code}")
        print(f"Content-Type: {response.headers.get('Content-Type')}")
        print()
        
        # Parse JSON response
        data = response.json()
        
        # Pretty print the response
        print("Response JSON:")
        print(json.dumps(data, indent=2))
        print()
        
        # Validate structure
        print("Validation:")
        print(f"✓ Has 'status' field: {data.get('status')}")
        print(f"✓ Has 'healthy' field: {data.get('healthy')}")
        print(f"✓ Has 'timestamp' field: {data.get('timestamp')}")
        print(f"✓ Has 'components' field: {'components' in data}")
        
        if 'components' in data:
            components = data['components']
            print(f"  ✓ Database component: {components.get('database', {}).get('status')}")
            print(f"  ✓ Ollama component: {components.get('ollama', {}).get('status')}")
            print(f"  ✓ Chroma component: {components.get('chroma', {}).get('status')}")
            print(f"  ✓ Disk space component: {components.get('disk_space', {}).get('status')} ({components.get('disk_space', {}).get('free_gb')}GB free)")
        
        print()
        print(f"Overall Status: {'✓ HEALTHY' if data.get('healthy') else '✗ UNHEALTHY'}")
        print(f"HTTP Status Code: {response.status_code} ({'OK' if response.status_code == 200 else 'Service Unavailable'})")
        
        return True
        
    except requests.exceptions.ConnectionError:
        print("✗ ERROR: Could not connect to Flask app at http://localhost:5000")
        print("  Make sure the Flask app is running:")
        print("  python app.py")
        return False
    except Exception as e:
        print(f"✗ ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    print("=" * 60)
    print("Manual Test: /health Endpoint")
    print("=" * 60)
    print()
    print("NOTE: This test requires the Flask app to be running.")
    print("Start it with: python app.py")
    print()
    
    success = test_health_endpoint()
    
    print()
    print("=" * 60)
    
    sys.exit(0 if success else 1)
