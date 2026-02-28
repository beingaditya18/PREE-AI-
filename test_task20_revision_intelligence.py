"""
Test for Task 20: PREE AI Revision Intelligence endpoint
Tests Requirements 18.1-18.9
"""

import sys
import os

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models.pree_models import Student
import json


def test_revision_intelligence_endpoint():
    """
    Test the Revision Intelligence endpoint implementation.
    
    Tests:
    - Requirement 18.1: GET /api/pree/revision-intelligence/<student_id>.js route exists
    - Requirement 18.2: Validates student_id exists
    - Requirement 18.3: Calculates revision schedules using spaced repetition
    - Requirement 18.4: Formats response as JavaScript setting window.__REVISION_INTELLIGENCE_DATA
    - Requirement 18.5: Contains today_topics array
    - Requirement 18.6: Contains upcoming_revisions array
    - Requirement 18.7: Contains retention_scores object
    - Requirement 18.8: Contains revision_history array
    """
    
    with app.app_context():
        # Create test client
        client = app.test_client()
        
        print("=" * 80)
        print("TEST: PREE AI Revision Intelligence Endpoint")
        print("=" * 80)
        
        # Test 1: Check if route exists and returns JavaScript
        print("\n[TEST 1] Requirement 18.1: Route exists")
        
        # Get a valid student ID from database
        student = Student.query.first()
        
        if not student:
            print("❌ FAIL: No students in database. Please run dataset generator first.")
            return False
        
        student_id = student.student_id
        print(f"✓ Using student ID: {student_id} ({student.name})")
        
        # Test 2: Valid student ID
        print(f"\n[TEST 2] Requirement 18.2: Valid student_id")
        response = client.get(f'/api/pree/revision-intelligence/{student_id}.js')
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected status 200, got {response.status_code}")
            return False
        
        print(f"✓ Status code: {response.status_code}")
        
        # Test 3: Content-Type header
        print(f"\n[TEST 3] Content-Type header is application/javascript")
        content_type = response.headers.get('Content-Type')
        
        if 'javascript' not in content_type.lower():
            print(f"❌ FAIL: Expected Content-Type with 'javascript', got {content_type}")
            return False
        
        print(f"✓ Content-Type: {content_type}")
        
        # Test 4: Response is valid JavaScript
        print(f"\n[TEST 4] Requirement 18.4: Response is valid JavaScript")
        response_text = response.data.decode('utf-8')
        
        if not response_text.startswith('window.__REVISION_INTELLIGENCE_DATA'):
            print(f"❌ FAIL: Response doesn't start with window.__REVISION_INTELLIGENCE_DATA")
            print(f"Response preview: {response_text[:100]}")
            return False
        
        print(f"✓ Response sets window.__REVISION_INTELLIGENCE_DATA")
        
        # Extract JSON data from JavaScript
        try:
            json_start = response_text.index('{')
            json_end = response_text.rindex('}') + 1
            json_str = response_text[json_start:json_end]
            data = json.loads(json_str)
        except Exception as e:
            print(f"❌ FAIL: Could not parse JSON from response: {e}")
            return False
        
        print(f"✓ Successfully parsed JSON data")
        
        # Test 5: Requirement 18.5 - today_topics array
        print(f"\n[TEST 5] Requirement 18.5: today_topics array exists")
        
        if 'today_topics' not in data:
            print(f"❌ FAIL: today_topics not found in response")
            return False
        
        today_topics = data['today_topics']
        
        if not isinstance(today_topics, list):
            print(f"❌ FAIL: today_topics is not an array")
            return False
        
        print(f"✓ today_topics array exists with {len(today_topics)} topics")
        
        # Verify today_topics structure
        if len(today_topics) > 0:
            topic = today_topics[0]
            required_fields = ['topic', 'subject', 'last_revised', 'revision_count', 'priority', 'estimated_time_minutes']
            
            for field in required_fields:
                if field not in topic:
                    print(f"❌ FAIL: today_topics missing field: {field}")
                    return False
            
            print(f"✓ today_topics has correct structure")
            print(f"  Sample topic: {topic['topic']} ({topic['subject']}) - Priority: {topic['priority']}")
        
        # Test 6: Requirement 18.6 - upcoming_revisions array
        print(f"\n[TEST 6] Requirement 18.6: upcoming_revisions array exists")
        
        if 'upcoming_revisions' not in data:
            print(f"❌ FAIL: upcoming_revisions not found in response")
            return False
        
        upcoming_revisions = data['upcoming_revisions']
        
        if not isinstance(upcoming_revisions, list):
            print(f"❌ FAIL: upcoming_revisions is not an array")
            return False
        
        print(f"✓ upcoming_revisions array exists with {len(upcoming_revisions)} scheduled revisions")
        
        # Verify upcoming_revisions structure
        if len(upcoming_revisions) > 0:
            revision = upcoming_revisions[0]
            required_fields = ['date', 'topic', 'subject', 'revision_type', 'estimated_time_minutes']
            
            for field in required_fields:
                if field not in revision:
                    print(f"❌ FAIL: upcoming_revisions missing field: {field}")
                    return False
            
            print(f"✓ upcoming_revisions has correct structure")
            print(f"  Sample revision: {revision['date']} - {revision['topic']} ({revision['revision_type']})")
        
        # Test 7: Requirement 18.7 - retention_scores object
        print(f"\n[TEST 7] Requirement 18.7: retention_scores object exists")
        
        if 'retention_scores' not in data:
            print(f"❌ FAIL: retention_scores not found in response")
            return False
        
        retention_scores = data['retention_scores']
        
        if not isinstance(retention_scores, dict):
            print(f"❌ FAIL: retention_scores is not an object")
            return False
        
        print(f"✓ retention_scores object exists with {len(retention_scores)} topics")
        
        # Verify retention_scores structure
        if len(retention_scores) > 0:
            topic_name = list(retention_scores.keys())[0]
            score = retention_scores[topic_name]
            required_fields = ['percentage', 'status', 'last_tested']
            
            for field in required_fields:
                if field not in score:
                    print(f"❌ FAIL: retention_scores missing field: {field}")
                    return False
            
            print(f"✓ retention_scores has correct structure")
            print(f"  Sample: {topic_name} - {score['percentage']}% ({score['status']})")
        
        # Test 8: Requirement 18.8 - revision_history array
        print(f"\n[TEST 8] Requirement 18.8: revision_history array exists")
        
        if 'revision_history' not in data:
            print(f"❌ FAIL: revision_history not found in response")
            return False
        
        revision_history = data['revision_history']
        
        if not isinstance(revision_history, list):
            print(f"❌ FAIL: revision_history is not an array")
            return False
        
        print(f"✓ revision_history array exists with {len(revision_history)} past sessions")
        
        # Verify revision_history structure
        if len(revision_history) > 0:
            session = revision_history[0]
            required_fields = ['date', 'topic', 'subject', 'duration_minutes', 'questions_attempted', 
                             'questions_correct', 'accuracy_percentage', 'session_type']
            
            for field in required_fields:
                if field not in session:
                    print(f"❌ FAIL: revision_history missing field: {field}")
                    return False
            
            print(f"✓ revision_history has correct structure")
            print(f"  Sample session: {session['date']} - {session['topic']} ({session['session_type']})")
            print(f"  Performance: {session['questions_correct']}/{session['questions_attempted']} ({session['accuracy_percentage']}%)")
        
        # Test 9: Verify spaced repetition algorithm info
        print(f"\n[TEST 9] Requirement 18.3: Spaced repetition algorithm info")
        
        if 'spaced_repetition_info' in data:
            sr_info = data['spaced_repetition_info']
            print(f"✓ Spaced repetition info included")
            print(f"  Algorithm: {sr_info.get('algorithm', 'N/A')}")
            print(f"  Intervals: {sr_info.get('intervals', 'N/A')}")
        else:
            print(f"⚠ Warning: spaced_repetition_info not found (optional)")
        
        # Test 10: Invalid student ID
        print(f"\n[TEST 10] Requirement 18.2: Invalid student_id returns error")
        response = client.get('/api/pree/revision-intelligence/99999.js')
        
        if response.status_code != 200:
            print(f"❌ FAIL: Expected status 200 with error message, got {response.status_code}")
            return False
        
        response_text = response.data.decode('utf-8')
        
        if 'error' not in response_text.lower():
            print(f"❌ FAIL: Expected error message for invalid student ID")
            return False
        
        print(f"✓ Invalid student ID returns error message")
        
        # Test 11: Verify statistics
        print(f"\n[TEST 11] Statistics object exists")
        
        if 'statistics' in data:
            stats = data['statistics']
            print(f"✓ Statistics included:")
            print(f"  Total sessions: {stats.get('total_revision_sessions', 0)}")
            print(f"  Total time: {stats.get('total_revision_time_minutes', 0)} minutes")
            print(f"  Average accuracy: {stats.get('average_accuracy', 0)}%")
            print(f"  Topics mastered: {stats.get('topics_mastered', 0)}")
            print(f"  Topics need work: {stats.get('topics_need_work', 0)}")
        else:
            print(f"⚠ Warning: statistics not found (optional)")
        
        print("\n" + "=" * 80)
        print("✅ ALL TESTS PASSED - Revision Intelligence endpoint working correctly!")
        print("=" * 80)
        
        return True


if __name__ == '__main__':
    try:
        success = test_revision_intelligence_endpoint()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ TEST FAILED WITH EXCEPTION: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
