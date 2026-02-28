"""
Test for Task 24: PREE AI Career Mapping endpoint
Tests Requirements: 22.1, 22.2, 22.3, 22.4, 22.5, 22.6, 22.7, 22.8, 22.9, 22.10
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models.pree_models import Student
import json


def test_career_mapping_endpoint():
    """
    Test the career mapping endpoint implementation.
    
    Tests:
    - Requirement 22.1: GET /api/pree/career-mapping/<student_id>.js route exists
    - Requirement 22.2: Validates student_id exists
    - Requirement 22.3: Analyzes student performance and interests
    - Requirement 22.4: Generates career recommendations
    - Requirement 22.5: Formats response as JavaScript setting window.__CAREER_MAPPING_DATA
    - Requirement 22.6: recommended_careers array with career names and match scores
    - Requirement 22.7: skills_gap object identifying skills to develop
    - Requirement 22.8: career_paths array with educational pathways
    - Requirement 22.9: salary_projections object with expected salary ranges
    """
    print("\n" + "="*80)
    print("TEST: Career Mapping Endpoint (Task 24)")
    print("="*80)
    
    with app.app_context():
        # Create test student if not exists
        test_student = Student.query.filter_by(student_id=1).first()
        if not test_student:
            test_student = Student(
                student_id=1,
                name="Test Student",
                email="test@example.com",
                stream="PCM",
                target_exam="JEE",
                avg_marks=75.5,
                attendance_rate=85.0,
                assignment_completion=80.0
            )
            db.session.add(test_student)
            db.session.commit()
            print("✓ Created test student")
        else:
            print("✓ Using existing test student")
    
    with app.test_client() as client:
        print("\n--- Test 1: Valid student_id ---")
        # Requirement 22.1: Test GET /api/pree/career-mapping/<student_id>.js route
        response = client.get('/api/pree/career-mapping/1.js')
        
        print(f"Status Code: {response.status_code}")
        assert response.status_code == 200, "Expected status code 200"
        print("✓ Route exists and returns 200")
        
        # Requirement 22.5: Check Content-Type is application/javascript
        content_type = response.headers.get('Content-Type')
        print(f"Content-Type: {content_type}")
        assert 'javascript' in content_type.lower(), "Expected Content-Type to be application/javascript"
        print("✓ Content-Type is application/javascript")
        
        # Parse JavaScript response
        js_code = response.data.decode('utf-8')
        print(f"\nJavaScript Response (first 200 chars):\n{js_code[:200]}...")
        
        # Requirement 22.5: Check that response sets window.__CAREER_MAPPING_DATA
        assert 'window.__CAREER_MAPPING_DATA' in js_code, "Expected window.__CAREER_MAPPING_DATA in response"
        print("✓ Response sets window.__CAREER_MAPPING_DATA")
        
        # Extract JSON data from JavaScript
        json_start = js_code.find('{')
        json_end = js_code.rfind('}') + 1
        json_str = js_code[json_start:json_end]
        data = json.loads(json_str)
        
        print("\n--- Test 2: Data Structure ---")
        
        # Requirement 22.6: Check recommended_careers array exists
        assert 'recommended_careers' in data, "Expected recommended_careers in response"
        assert isinstance(data['recommended_careers'], list), "Expected recommended_careers to be an array"
        assert len(data['recommended_careers']) > 0, "Expected at least one career recommendation"
        print(f"✓ recommended_careers array exists with {len(data['recommended_careers'])} careers")
        
        # Check career structure
        first_career = data['recommended_careers'][0]
        assert 'name' in first_career, "Expected name field in career"
        assert 'match_score' in first_career, "Expected match_score field in career"
        print(f"✓ Career has name and match_score: {first_career['name']} ({first_career['match_score']}%)")
        
        # Requirement 22.7: Check skills_gap object exists
        assert 'skills_gap' in data, "Expected skills_gap in response"
        assert isinstance(data['skills_gap'], dict), "Expected skills_gap to be an object"
        print("✓ skills_gap object exists")
        
        # Check skills_gap structure
        skills_gap = data['skills_gap']
        assert 'current_skills' in skills_gap, "Expected current_skills in skills_gap"
        assert 'skills_to_develop' in skills_gap, "Expected skills_to_develop in skills_gap"
        print(f"✓ skills_gap has current_skills and skills_to_develop")
        print(f"  - Skills to develop: {len(skills_gap['skills_to_develop'])}")
        
        # Requirement 22.8: Check career_paths array exists
        assert 'career_paths' in data, "Expected career_paths in response"
        assert isinstance(data['career_paths'], list), "Expected career_paths to be an array"
        assert len(data['career_paths']) > 0, "Expected at least one career path"
        print(f"✓ career_paths array exists with {len(data['career_paths'])} pathways")
        
        # Check career path structure
        first_path = data['career_paths'][0]
        assert 'career' in first_path, "Expected career field in pathway"
        assert 'steps' in first_path, "Expected steps field in pathway"
        assert isinstance(first_path['steps'], list), "Expected steps to be an array"
        print(f"✓ Career path has career and steps: {first_path['career']} ({len(first_path['steps'])} steps)")
        
        # Requirement 22.9: Check salary_projections object exists
        assert 'salary_projections' in data, "Expected salary_projections in response"
        assert isinstance(data['salary_projections'], dict), "Expected salary_projections to be an object"
        assert len(data['salary_projections']) > 0, "Expected at least one salary projection"
        print(f"✓ salary_projections object exists with {len(data['salary_projections'])} careers")
        
        # Check salary projection structure
        first_salary_career = list(data['salary_projections'].keys())[0]
        first_salary = data['salary_projections'][first_salary_career]
        assert 'entry_level' in first_salary, "Expected entry_level in salary projection"
        assert 'mid_level' in first_salary, "Expected mid_level in salary projection"
        assert 'senior_level' in first_salary, "Expected senior_level in salary projection"
        print(f"✓ Salary projection has entry_level, mid_level, and senior_level")
        print(f"  - {first_salary_career}: Entry ₹{first_salary['entry_level']['average']:,}")
        
        print("\n--- Test 3: Invalid student_id ---")
        # Requirement 22.2: Test validation of student_id
        response = client.get('/api/pree/career-mapping/99999.js')
        
        print(f"Status Code: {response.status_code}")
        assert response.status_code == 200, "Expected status code 200 even for invalid ID"
        
        js_code = response.data.decode('utf-8')
        assert 'error' in js_code.lower(), "Expected error message for invalid student_id"
        print("✓ Returns error for invalid student_id")
        
        print("\n--- Test 4: Sample Data Display ---")
        print(f"\nTop 3 Career Recommendations:")
        for i, career in enumerate(data['recommended_careers'][:3], 1):
            print(f"  {i}. {career['name']} - {career['match_score']}% match")
            print(f"     Category: {career.get('category', 'N/A')}")
            print(f"     Required Skills: {', '.join(career.get('required_skills', [])[:3])}")
        
        if skills_gap['skills_to_develop']:
            print(f"\nTop 3 Skills to Develop:")
            for i, skill in enumerate(skills_gap['skills_to_develop'][:3], 1):
                print(f"  {i}. {skill['skill']} - Gap: {skill['gap']}% ({skill['priority']} priority)")
        
        print(f"\nCareer Pathways Available:")
        for i, path in enumerate(data['career_paths'][:2], 1):
            print(f"  {i}. {path['career']} - {len(path['steps'])} steps")
        
        print("\n" + "="*80)
        print("✓ ALL TESTS PASSED - Career Mapping endpoint working correctly!")
        print("="*80)


def test_frontend_page_exists():
    """Test that the career-mapping.html page exists."""
    print("\n" + "="*80)
    print("TEST: Career Mapping Frontend Page (Task 24.2)")
    print("="*80)
    
    with app.test_client() as client:
        # Requirement 22.10: Test that /pages/career-mapping.html exists
        response = client.get('/pages/career-mapping.html')
        
        print(f"Status Code: {response.status_code}")
        assert response.status_code == 200, "Expected status code 200"
        print("✓ Frontend page exists")
        
        html_content = response.data.decode('utf-8')
        
        # Check for key elements
        assert 'Career Mapping' in html_content, "Expected 'Career Mapping' in page title"
        print("✓ Page has correct title")
        
        assert 'window.__CAREER_MAPPING_DATA' in html_content, "Expected reference to window.__CAREER_MAPPING_DATA"
        print("✓ Page references career mapping data")
        
        assert 'student_id' in html_content, "Expected student_id input field"
        print("✓ Page has student_id input field")
        
        print("\n" + "="*80)
        print("✓ Frontend page test passed!")
        print("="*80)


if __name__ == '__main__':
    try:
        test_career_mapping_endpoint()
        test_frontend_page_exists()
        print("\n" + "="*80)
        print("SUCCESS: All Task 24 tests passed!")
        print("="*80)
    except AssertionError as e:
        print(f"\n❌ TEST FAILED: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
