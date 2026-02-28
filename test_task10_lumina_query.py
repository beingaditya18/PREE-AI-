"""
Test script for Task 10: Lumina Query with RAG

This script tests the Lumina query endpoints:
- POST /api/lumina/query
- GET /api/lumina/result/<result_id>.js

Requirements tested: 7.1-7.16
"""

import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))

from app import app, db
from models.user_models import User
from models.lumina_models import LuminaNotebook
from models.pree_models import LuminaQuery
from services.rag_service import get_rag_service
from services.ollama_service import get_ollama_service
from datetime import datetime
import json


def test_lumina_query():
    """Test the Lumina query endpoint with RAG."""
    
    print("=" * 60)
    print("Testing Task 10: Lumina Query with RAG")
    print("=" * 60)
    
    with app.app_context():
        # Create test client
        client = app.test_client()
        
        # Step 1: Create test student
        print("\n1. Creating test student...")
        test_student = User.query.filter_by(email='test_lumina_query@example.com').first()
        
        if not test_student:
            test_student = User(
                name='Test Lumina Query Student',
                email='test_lumina_query@example.com',
                password='hashed_password',
                role='student'
            )
            db.session.add(test_student)
            db.session.commit()
        
        print(f"   ✓ Student created: ID={test_student.id}")
        
        # Step 2: Create test notebook
        print("\n2. Creating test notebook...")
        test_notebook = LuminaNotebook(
            student_id=test_student.id,
            name='Test Query Notebook',
            description='Notebook for testing RAG queries',
            created_at=datetime.utcnow()
        )
        db.session.add(test_notebook)
        db.session.commit()
        
        print(f"   ✓ Notebook created: ID={test_notebook.id}")
        
        # Step 3: Add test data to Chroma
        print("\n3. Adding test data to Chroma...")
        rag_service = get_rag_service()
        
        test_chunks = [
            "Python is a high-level programming language known for its simplicity and readability.",
            "Machine learning is a subset of artificial intelligence that enables systems to learn from data.",
            "Neural networks are computing systems inspired by biological neural networks in animal brains."
        ]
        
        test_metadata = [
            {'source_id': 'test_doc_1', 'page': 1, 'chunk_index': 0},
            {'source_id': 'test_doc_1', 'page': 2, 'chunk_index': 1},
            {'source_id': 'test_doc_1', 'page': 3, 'chunk_index': 2}
        ]
        
        rag_service.store_document(
            notebook_id=str(test_notebook.id),
            chunks=test_chunks,
            metadata=test_metadata,
            source_id='test_doc_1'
        )
        
        print(f"   ✓ Added {len(test_chunks)} chunks to Chroma")
        
        # Step 4: Test query endpoint with short response
        print("\n4. Testing query endpoint (short response)...")
        
        response = client.post('/api/lumina/query', data={
            'student_id': str(test_student.id),
            'notebook_id': str(test_notebook.id),
            'query': 'What is Python?'
        }, follow_redirects=False)
        
        print(f"   Status Code: {response.status_code}")
        print(f"   Location: {response.location}")
        
        if response.status_code == 302:
            # Check if redirect contains answer or result_id
            if 'answer=' in response.location:
                print("   ✓ Short response: Redirected with answer in query params")
            elif 'result_id=' in response.location:
                print("   ✓ Long response: Redirected with result_id")
            else:
                print(f"   ✗ Unexpected redirect: {response.location}")
        else:
            print(f"   ✗ Expected redirect (302), got {response.status_code}")
        
        # Step 5: Check if query was persisted
        print("\n5. Checking query persistence...")
        
        queries = LuminaQuery.query.filter_by(
            notebook_id=test_notebook.id,
            student_id=test_student.id
        ).all()
        
        print(f"   ✓ Found {len(queries)} persisted queries")
        
        if queries:
            latest_query = queries[-1]
            print(f"   Query ID: {latest_query.id}")
            print(f"   Query Text: {latest_query.query_text}")
            print(f"   Answer Length: {len(latest_query.answer)} chars")
            print(f"   Citations: {len(json.loads(latest_query.citations)) if latest_query.citations else 0}")
            
            # Step 6: Test result endpoint
            print("\n6. Testing result endpoint...")
            
            response = client.get(f'/api/lumina/result/{latest_query.id}.js')
            
            print(f"   Status Code: {response.status_code}")
            print(f"   Content-Type: {response.content_type}")
            
            if response.status_code == 200:
                if 'application/javascript' in response.content_type:
                    print("   ✓ Correct Content-Type")
                    
                    # Check if response contains window.__LUMINA_RESULT
                    response_text = response.data.decode('utf-8')
                    if 'window.__LUMINA_RESULT' in response_text:
                        print("   ✓ Response contains window.__LUMINA_RESULT")
                    else:
                        print("   ✗ Response missing window.__LUMINA_RESULT")
                else:
                    print(f"   ✗ Wrong Content-Type: {response.content_type}")
            else:
                print(f"   ✗ Expected 200, got {response.status_code}")
        
        # Step 7: Test validation errors
        print("\n7. Testing validation errors...")
        
        # Test empty query
        response = client.post('/api/lumina/query', data={
            'student_id': str(test_student.id),
            'notebook_id': str(test_notebook.id),
            'query': ''
        }, follow_redirects=False)
        
        if 'error' in response.location or 'Query cannot be empty' in response.location:
            print("   ✓ Empty query validation works")
        else:
            print("   ✗ Empty query validation failed")
        
        # Test invalid student_id
        response = client.post('/api/lumina/query', data={
            'student_id': '99999',
            'notebook_id': str(test_notebook.id),
            'query': 'Test query'
        }, follow_redirects=False)
        
        if 'error' in response.location or 'Invalid student ID' in response.location:
            print("   ✓ Invalid student_id validation works")
        else:
            print("   ✗ Invalid student_id validation failed")
        
        # Step 8: Cleanup
        print("\n8. Cleaning up test data...")
        
        # Delete queries
        LuminaQuery.query.filter_by(notebook_id=test_notebook.id).delete()
        
        # Delete notebook
        db.session.delete(test_notebook)
        
        # Delete student
        db.session.delete(test_student)
        
        db.session.commit()
        
        print("   ✓ Test data cleaned up")
        
        print("\n" + "=" * 60)
        print("Task 10 Testing Complete!")
        print("=" * 60)


if __name__ == '__main__':
    test_lumina_query()
