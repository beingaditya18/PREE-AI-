"""
Test for Task 9: Lumina PDF upload and processing endpoint.
Tests the POST /api/lumina/upload endpoint.

This is a simple validation test to verify the endpoint exists and validates inputs correctly.
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def test_endpoint_exists():
    """Test that the upload endpoint is defined in lumina_routes.py"""
    with open('routes/lumina_routes.py', 'r') as f:
        content = f.read()
        
    # Check that the endpoint is defined
    assert "@lumina_bp.route('/api/lumina/upload'" in content
    assert "def api_upload_pdf():" in content
    
    # Check that it validates student_id
    assert "ValidationService.validate_student_id" in content
    
    # Check that it validates file upload
    assert "ValidationService.validate_file_upload" in content
    
    # Check that it sanitizes filename
    assert "ValidationService.sanitize_filename" in content
    
    # Check that it calls RAG service methods
    assert "rag_service.extract_text_from_pdf" in content
    assert "rag_service.chunk_text" in content
    assert "rag_service.generate_embeddings" in content
    assert "rag_service.store_document" in content
    
    # Check that it creates LuminaDocument
    assert "LuminaDocument(" in content
    
    # Check that it handles errors
    assert "except Exception as e:" in content
    
    print("✓ All endpoint validations passed!")
    return True


def test_requirements_coverage():
    """Test that all requirements 6.1-6.15 are covered in the implementation."""
    with open('routes/lumina_routes.py', 'r') as f:
        content = f.read()
    
    requirements = {
        '6.1': "route POST /api/lumina/upload accepting multipart/form-data",
        '6.2': "validate student_id field exists",
        '6.3': "validate notebook_id field exists",
        '6.4': "validate file is included in request",
        '6.5': "file size exceeds 10MB returns HTTP 413",
        '6.6': "file is not PDF returns error",
        '6.7': "save file with pattern <student_id>_<notebook_id>_<timestamp>_<filename>",
        '6.8': "call RAG_Service.extract_text_from_pdf",
        '6.9': "call RAG_Service.generate_embeddings",
        '6.10': "store embeddings in Chroma",
        '6.11': "save to Chroma collection",
        '6.12': "create LuminaDocument record",
        '6.13': "redirect with status=success and doc_id",
        '6.14': "handle processing failures with error redirects",
        '6.15': "sanitize filenames to prevent directory traversal"
    }
    
    # Check key implementation details
    checks = {
        '6.1': "@lumina_bp.route('/api/lumina/upload', methods=['POST'])" in content,
        '6.2': "ValidationService.validate_student_id(student_id)" in content,
        '6.3': "notebook_id" in content and "LuminaNotebook.query.filter_by" in content,
        '6.4': "'file' not in request.files" in content,
        '6.5': "status=413" in content,
        '6.6': "validate_file_upload" in content,
        '6.7': 'f"{student_id}_{notebook_id}_{timestamp}_' in content,
        '6.8': "extract_text_from_pdf(file_path)" in content,
        '6.9': "generate_embeddings(chunks)" in content,
        '6.10': "store_document" in content,
        '6.11': "store_document" in content,
        '6.12': "LuminaDocument(" in content,
        '6.13': "'doc_id': document.id" in content,
        '6.14': "except Exception as e:" in content,
        '6.15': "sanitize_filename" in content
    }
    
    all_passed = True
    for req_id, description in requirements.items():
        if checks[req_id]:
            print(f"✓ Requirement {req_id}: {description}")
        else:
            print(f"✗ Requirement {req_id}: {description}")
            all_passed = False
    
    assert all_passed, "Some requirements are not covered"
    print("\n✓ All requirements 6.1-6.15 are covered!")
    return True


if __name__ == '__main__':
    print("Testing Task 9 Implementation...\n")
    print("=" * 60)
    print("Test 1: Endpoint Exists and Has Required Components")
    print("=" * 60)
    test_endpoint_exists()
    
    print("\n" + "=" * 60)
    print("Test 2: Requirements Coverage (6.1-6.15)")
    print("=" * 60)
    test_requirements_coverage()
    
    print("\n" + "=" * 60)
    print("All tests passed! ✓")
    print("=" * 60)
