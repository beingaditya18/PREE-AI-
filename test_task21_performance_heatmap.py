"""
Comprehensive test for Task 21: Performance Heatmap endpoint
Tests all requirements from Requirement 19
"""

import sys
import os
import json
import re

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models.pree_models import Student


def setup_test_data():
    """Create test student data"""
    with app.app_context():
        # Check if test student exists
        student = Student.query.filter_by(student_id=1).first()
        
        if not student:
            # Create test student
            student = Student(
                student_id=1,
                name="Test Student",
                email="test@example.com",
                stream="PCM",
                target_exam="JEE",
                avg_marks=75.5,
                attendance_rate=85.0
            )
            db.session.add(student)
            db.session.commit()
            print("✓ Created test student")
        else:
            print("✓ Test student already exists")
        
        return student


def test_requirement_19_1():
    """Requirement 19.1: Backend exposes GET /api/pree/heatmap/<student_id>.js"""
    print("\nTest: Requirement 19.1 - Endpoint exists")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        
        assert response.status_code == 200, \
            f"Endpoint should return 200, got {response.status_code}"
        
        print("  ✓ GET /api/pree/heatmap/<student_id>.js endpoint exists")


def test_requirement_19_2():
    """Requirement 19.2: Validates student_id exists"""
    print("\nTest: Requirement 19.2 - Student ID validation")
    
    with app.test_client() as client:
        # Test with non-existent student
        response = client.get('/api/pree/heatmap/99999.js')
        response_text = response.data.decode('utf-8')
        
        assert 'error' in response_text.lower() or 'invalid' in response_text.lower(), \
            "Should return error for invalid student ID"
        
        print("  ✓ Validates student_id exists in database")


def test_requirement_19_3():
    """Requirement 19.3: Queries performance data across all topics and dates"""
    print("\nTest: Requirement 19.3 - Queries performance data")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        # Extract JSON
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        assert match, "Should contain performance data"
        
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            # Should have data for multiple topics
            assert len(data['topic_labels']) > 0, "Should have topics"
            
            # Should have data for multiple weeks
            assert len(data['week_labels']) > 0, "Should have weeks"
            
            print(f"  ✓ Queries data for {len(data['topic_labels'])} topics across {len(data['week_labels'])} weeks")
        else:
            print(f"  ⚠ Skipping (student doesn't exist): {data['error']}")


def test_requirement_19_4():
    """Requirement 19.4: Aggregates scores by topic and week"""
    print("\nTest: Requirement 19.4 - Aggregates scores by topic and week")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        assert match, "Should contain data"
        
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            # Check matrix structure (topics × weeks)
            assert 'heatmap_matrix' in data, "Should have heatmap_matrix"
            
            num_topics = len(data['topic_labels'])
            num_weeks = len(data['week_labels'])
            
            # Each topic should have scores for all weeks
            for topic_idx, topic_row in enumerate(data['heatmap_matrix']):
                assert len(topic_row) == num_weeks, \
                    f"Topic {topic_idx} should have {num_weeks} weekly scores"
            
            print(f"  ✓ Aggregates scores: {num_topics} topics × {num_weeks} weeks = {num_topics * num_weeks} data points")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_requirement_19_5():
    """Requirement 19.5: Formats response as JavaScript setting window.__PERFORMANCE_HEATMAP_DATA"""
    print("\nTest: Requirement 19.5 - JavaScript response format")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        # Check JavaScript format
        assert 'window.__PERFORMANCE_HEATMAP_DATA' in response_text, \
            "Should set window.__PERFORMANCE_HEATMAP_DATA"
        
        # Check it's valid JavaScript assignment
        assert '=' in response_text, "Should have assignment operator"
        
        # Check Content-Type
        assert response.content_type == 'application/javascript', \
            f"Content-Type should be application/javascript, got {response.content_type}"
        
        print("  ✓ Response formatted as JavaScript setting window.__PERFORMANCE_HEATMAP_DATA")


def test_requirement_19_6():
    """Requirement 19.6: heatmap_matrix array with rows for topics and columns for weeks"""
    print("\nTest: Requirement 19.6 - heatmap_matrix structure")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            assert 'heatmap_matrix' in data, "Should have heatmap_matrix field"
            assert isinstance(data['heatmap_matrix'], list), "heatmap_matrix should be array"
            
            # Check it's a 2D array (rows for topics, columns for weeks)
            assert len(data['heatmap_matrix']) > 0, "Should have at least one row"
            assert isinstance(data['heatmap_matrix'][0], list), "Each row should be an array"
            
            print(f"  ✓ heatmap_matrix is 2D array: {len(data['heatmap_matrix'])} rows × {len(data['heatmap_matrix'][0])} columns")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_requirement_19_7():
    """Requirement 19.7: topic_labels array with topic names"""
    print("\nTest: Requirement 19.7 - topic_labels array")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            assert 'topic_labels' in data, "Should have topic_labels field"
            assert isinstance(data['topic_labels'], list), "topic_labels should be array"
            assert len(data['topic_labels']) > 0, "Should have at least one topic"
            
            # Check all labels are strings
            for label in data['topic_labels']:
                assert isinstance(label, str), f"Topic label should be string, got {type(label)}"
                assert len(label) > 0, "Topic label should not be empty"
            
            print(f"  ✓ topic_labels array with {len(data['topic_labels'])} topics")
            print(f"    Examples: {', '.join(data['topic_labels'][:3])}")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_requirement_19_8():
    """Requirement 19.8: week_labels array with week identifiers"""
    print("\nTest: Requirement 19.8 - week_labels array")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            assert 'week_labels' in data, "Should have week_labels field"
            assert isinstance(data['week_labels'], list), "week_labels should be array"
            assert len(data['week_labels']) > 0, "Should have at least one week"
            
            # Check all labels are strings
            for label in data['week_labels']:
                assert isinstance(label, str), f"Week label should be string, got {type(label)}"
                assert len(label) > 0, "Week label should not be empty"
            
            print(f"  ✓ week_labels array with {len(data['week_labels'])} weeks")
            print(f"    Examples: {', '.join(data['week_labels'][:3])}")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_requirement_19_9():
    """Requirement 19.9: color_scale object with min and max values"""
    print("\nTest: Requirement 19.9 - color_scale object")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            assert 'color_scale' in data, "Should have color_scale field"
            assert isinstance(data['color_scale'], dict), "color_scale should be object"
            
            # Check min and max values
            assert 'min' in data['color_scale'], "color_scale should have min value"
            assert 'max' in data['color_scale'], "color_scale should have max value"
            
            min_val = data['color_scale']['min']
            max_val = data['color_scale']['max']
            
            assert isinstance(min_val, (int, float)), "min should be a number"
            assert isinstance(max_val, (int, float)), "max should be a number"
            assert min_val <= max_val, "min should be <= max"
            
            print(f"  ✓ color_scale object with min={min_val}, max={max_val}")
            
            # Check if ranges are provided
            if 'ranges' in data['color_scale']:
                print(f"    Color ranges: {len(data['color_scale']['ranges'])} defined")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_requirement_19_10():
    """Requirement 19.10: Frontend page displays heatmap visualization"""
    print("\nTest: Requirement 19.10 - Frontend page exists")
    
    page_path = os.path.join(os.path.dirname(__file__), 'pages', 'performance-heatmap.html')
    assert os.path.exists(page_path), f"Frontend page should exist at {page_path}"
    
    with open(page_path, 'r', encoding='utf-8') as f:
        content = f.read()
        
        # Check for required elements
        assert 'Performance Heatmap' in content, "Page should have title"
        assert 'window.__PERFORMANCE_HEATMAP_DATA' in content, "Page should reference data variable"
        assert 'heatmap' in content.lower(), "Page should mention heatmap"
        assert 'student_id' in content.lower(), "Page should have student ID input"
        
        # Check for visualization elements
        assert 'table' in content.lower() or 'canvas' in content.lower(), \
            "Page should have visualization elements"
        
    print("  ✓ Frontend page /pages/performance-heatmap.html exists")
    print("  ✓ Page contains heatmap visualization elements")


def test_data_quality():
    """Additional test: Check data quality and consistency"""
    print("\nTest: Data Quality - Score values and consistency")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            # Check all scores are valid (0-100)
            for topic_idx, topic_row in enumerate(data['heatmap_matrix']):
                for week_idx, score in enumerate(topic_row):
                    assert isinstance(score, (int, float)), \
                        f"Score at [{topic_idx}][{week_idx}] should be number"
                    assert 0 <= score <= 100, \
                        f"Score at [{topic_idx}][{week_idx}] should be 0-100, got {score}"
            
            # Check dimensions match
            assert len(data['heatmap_matrix']) == len(data['topic_labels']), \
                "Matrix rows should match number of topics"
            
            for row in data['heatmap_matrix']:
                assert len(row) == len(data['week_labels']), \
                    "Matrix columns should match number of weeks"
            
            print("  ✓ All scores are valid (0-100)")
            print("  ✓ Matrix dimensions match labels")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


def test_statistics_present():
    """Additional test: Check if statistics are included"""
    print("\nTest: Additional Features - Statistics and insights")
    
    with app.test_client() as client:
        response = client.get('/api/pree/heatmap/1.js')
        response_text = response.data.decode('utf-8')
        
        match = re.search(r'window\.__PERFORMANCE_HEATMAP_DATA\s*=\s*({.*?});', response_text, re.DOTALL)
        data = json.loads(match.group(1))
        
        if 'error' not in data:
            # Check for statistics
            if 'statistics' in data:
                stats = data['statistics']
                print(f"  ✓ Statistics included:")
                print(f"    - Average performance: {stats.get('average_performance', 'N/A')}")
                print(f"    - Strongest topics: {stats.get('strongest_topics', [])}")
                print(f"    - Weakest topics: {stats.get('weakest_topics', [])}")
            
            # Check for insights
            if 'insights' in data:
                insights = data['insights']
                print(f"  ✓ Insights included:")
                print(f"    - Trend: {insights.get('trend', 'N/A')}")
                print(f"    - Consistency: {insights.get('consistency', 'N/A')}")
        else:
            print(f"  ⚠ Skipping (student doesn't exist)")


if __name__ == '__main__':
    print("=" * 70)
    print("Task 21 Comprehensive Tests: Performance Heatmap")
    print("Testing Requirements 19.1 - 19.10")
    print("=" * 70)
    
    try:
        # Setup test data
        setup_test_data()
        
        # Run all requirement tests
        test_requirement_19_1()
        test_requirement_19_2()
        test_requirement_19_3()
        test_requirement_19_4()
        test_requirement_19_5()
        test_requirement_19_6()
        test_requirement_19_7()
        test_requirement_19_8()
        test_requirement_19_9()
        test_requirement_19_10()
        
        # Run additional tests
        test_data_quality()
        test_statistics_present()
        
        print("\n" + "=" * 70)
        print("✓ All comprehensive tests passed!")
        print("=" * 70)
        
    except AssertionError as e:
        print(f"\n✗ Test failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
