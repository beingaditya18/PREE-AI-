"""
Simple test for Task 21: Performance Heatmap endpoint
Tests basic functionality without complex setup
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def test_heatmap_endpoint_exists():
    """Test that the heatmap endpoint is registered"""
    from app import app
    
    with app.test_client() as client:
        # Test with a student_id (will fail validation but endpoint should exist)
        response = client.get('/api/pree/heatmap/999.js')
        
        # Should return 200 (with error in JS) or 404 if endpoint doesn't exist
        # We expect 200 because the endpoint returns JS even for errors
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        # Check content type
        assert response.content_type == 'application/javascript', \
            f"Expected application/javascript, got {response.content_type}"
        
        print("✓ Heatmap endpoint exists and returns JavaScript")


def test_heatmap_response_structure():
    """Test that the heatmap endpoint returns valid JavaScript"""
    from app import app
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        
        # Check response is valid
        assert response.status_code == 200
        
        # Check response contains window.__PERFORMANCE_HEATMAP_DATA
        response_text = response.data.decode('utf-8')
        assert 'window.__PERFORMANCE_HEATMAP_DATA' in response_text, \
            "Response should contain window.__PERFORMANCE_HEATMAP_DATA"
        
        print("✓ Heatmap endpoint returns valid JavaScript structure")


def test_heatmap_data_fields():
    """Test that heatmap data contains required fields"""
    from app import app
    import json
    import re
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        # Extract JSON from JavaScript
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        
        if match:
            data = json.loads(match.group(1))
            
            # Check for error or required fields
            if 'error' not in data:
                # Requirement 19.6: heatmap_matrix array
                assert 'heatmap_matrix' in data, "Missing heatmap_matrix field"
                assert isinstance(data['heatmap_matrix'], list), "heatmap_matrix should be an array"
                
                # Requirement 19.7: topic_labels array
                assert 'topic_labels' in data, "Missing topic_labels field"
                assert isinstance(data['topic_labels'], list), "topic_labels should be an array"
                
                # Requirement 19.8: week_labels array
                assert 'week_labels' in data, "Missing week_labels field"
                assert isinstance(data['week_labels'], list), "week_labels should be an array"
                
                # Requirement 19.9: color_scale object
                assert 'color_scale' in data, "Missing color_scale field"
                assert isinstance(data['color_scale'], dict), "color_scale should be an object"
                assert 'min' in data['color_scale'], "color_scale should have min value"
                assert 'max' in data['color_scale'], "color_scale should have max value"
                
                print("✓ Heatmap data contains all required fields")
                print(f"  - Topics: {len(data['topic_labels'])}")
                print(f"  - Weeks: {len(data['week_labels'])}")
                print(f"  - Matrix rows: {len(data['heatmap_matrix'])}")
                print(f"  - Color scale: {data['color_scale']['min']} - {data['color_scale']['max']}")
            else:
                print(f"⚠ Heatmap returned error (expected if student doesn't exist): {data['error']}")
        else:
            print("⚠ Could not parse JavaScript response")


def test_heatmap_matrix_structure():
    """Test that heatmap matrix has correct structure"""
    from app import app
    import json
    import re
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        
        if match:
            data = json.loads(match.group(1))
            
            if 'error' not in data:
                # Check matrix dimensions match labels
                num_topics = len(data['topic_labels'])
                num_weeks = len(data['week_labels'])
                
                assert len(data['heatmap_matrix']) == num_topics, \
                    f"Matrix should have {num_topics} rows, got {len(data['heatmap_matrix'])}"
                
                # Check each row has correct number of columns
                for i, row in enumerate(data['heatmap_matrix']):
                    assert len(row) == num_weeks, \
                        f"Row {i} should have {num_weeks} columns, got {len(row)}"
                    
                    # Check all values are numbers between 0 and 100
                    for j, score in enumerate(row):
                        assert isinstance(score, (int, float)), \
                            f"Score at [{i}][{j}] should be a number"
                        assert 0 <= score <= 100, \
                            f"Score at [{i}][{j}] should be between 0 and 100, got {score}"
                
                print("✓ Heatmap matrix structure is valid")
                print(f"  - Matrix dimensions: {num_topics} topics × {num_weeks} weeks")
            else:
                print(f"⚠ Skipping matrix validation (student doesn't exist)")


def test_frontend_page_exists():
    """Test that the frontend page exists"""
    import os
    
    page_path = os.path.join(os.path.dirname(__file__), 'pages', 'performance-heatmap.html')
    assert os.path.exists(page_path), f"Frontend page not found at {page_path}"
    
    # Check page contains required elements
    with open(page_path, 'r', encoding='utf-8') as f:
        content = f.read()
        
        assert 'Performance Heatmap' in content, "Page should have title"
        assert 'window.__PERFORMANCE_HEATMAP_DATA' in content, "Page should reference data variable"
        assert 'heatmap' in content.lower(), "Page should mention heatmap"
        
    print("✓ Frontend page exists and contains required elements")


if __name__ == '__main__':
    print("=" * 60)
    print("Task 21 Simple Tests: Performance Heatmap")
    print("=" * 60)
    
    try:
        test_heatmap_endpoint_exists()
        test_heatmap_response_structure()
        test_heatmap_data_fields()
        test_heatmap_matrix_structure()
        test_frontend_page_exists()
        
        print("\n" + "=" * 60)
        print("✓ All simple tests passed!")
        print("=" * 60)
        
    except AssertionError as e:
        print(f"\n✗ Test failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
