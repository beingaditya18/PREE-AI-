"""
Test script for Ollama Service

This script tests the basic functionality of the Ollama service
without requiring a full Flask application setup.
"""

import sys
import os

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.ollama_service import OllamaService, get_ollama_service


def test_service_initialization():
    """Test that the service initializes correctly."""
    print("Testing service initialization...")
    service = OllamaService()
    assert service.base_url == "http://localhost:11434"
    assert service.model == "llama3"
    assert service.api_endpoint == "http://localhost:11434/api/generate"
    print("✓ Service initialization successful")


def test_safe_tutoring_prompt():
    """Test safe tutoring prompt formatting."""
    print("\nTesting safe tutoring prompt formatting...")
    service = OllamaService()
    
    question = "What is the quadratic formula?"
    formatted = service.format_safe_tutoring_prompt(question)
    
    # Check that safety guidelines are included
    assert "NEVER provide direct answers" in formatted
    assert "stepwise hints" in formatted
    assert question in formatted
    print("✓ Safe tutoring prompt formatted correctly")
    print(f"  Prompt length: {len(formatted)} characters")


def test_rag_prompt():
    """Test RAG prompt formatting with context chunks."""
    print("\nTesting RAG prompt formatting...")
    service = OllamaService()
    
    question = "What are the key concepts in machine learning?"
    context_chunks = [
        {
            "text": "Machine learning is a subset of artificial intelligence that enables systems to learn from data.",
            "source_filename": "ml_basics.pdf",
            "page_number": 1,
            "chunk_id": 1
        },
        {
            "text": "Supervised learning uses labeled data to train models.",
            "source_filename": "ml_basics.pdf",
            "page_number": 2,
            "chunk_id": 2
        }
    ]
    
    formatted = service.format_rag_prompt(question, context_chunks)
    
    # Check that context and citations are included
    assert "[1]" in formatted
    assert "[2]" in formatted
    assert "ml_basics.pdf" in formatted
    assert question in formatted
    assert "cite your sources" in formatted.lower()
    print("✓ RAG prompt formatted correctly")
    print(f"  Prompt length: {len(formatted)} characters")
    print(f"  Number of citations: 2")


def test_confidence_score_generation():
    """Test mock confidence score generation."""
    print("\nTesting confidence score generation...")
    service = OllamaService()
    
    # Test with short response
    short_response = "Yes, that's correct."
    score1 = service._generate_confidence_score(short_response)
    assert 0.0 <= score1 <= 1.0
    print(f"✓ Short response confidence: {score1}")
    
    # Test with long response
    long_response = "This is a detailed explanation that covers multiple aspects of the topic. " * 5
    score2 = service._generate_confidence_score(long_response)
    assert 0.0 <= score2 <= 1.0
    print(f"✓ Long response confidence: {score2}")
    
    # Test with confident keywords
    confident_response = "According to research shows and studies indicate, this is specifically correct."
    score3 = service._generate_confidence_score(confident_response)
    assert 0.0 <= score3 <= 1.0
    print(f"✓ Confident response confidence: {score3}")


def test_error_response():
    """Test error response formatting."""
    print("\nTesting error response formatting...")
    service = OllamaService()
    
    error_msg = "Connection failed"
    error_response = service._error_response(error_msg)
    
    assert error_response["success"] is False
    assert error_response["error"] == error_msg
    assert error_response["confidence_score"] == 0.0
    assert "unable to generate" in error_response["response"].lower()
    print("✓ Error response formatted correctly")


def test_singleton_pattern():
    """Test that get_ollama_service returns singleton."""
    print("\nTesting singleton pattern...")
    service1 = get_ollama_service()
    service2 = get_ollama_service()
    
    assert service1 is service2
    print("✓ Singleton pattern working correctly")


def test_generate_response_error_handling():
    """Test error handling when Ollama is unavailable."""
    print("\nTesting error handling (Ollama unavailable)...")
    service = OllamaService(base_url="http://localhost:99999")  # Invalid port
    
    result = service.generate_response("Test question")
    
    assert result["success"] is False
    assert result["error"] is not None
    assert result["confidence_score"] == 0.0
    print("✓ Error handling works correctly")
    print(f"  Error message: {result['error']}")


def main():
    """Run all tests."""
    print("=" * 60)
    print("Ollama Service Test Suite")
    print("=" * 60)
    
    try:
        test_service_initialization()
        test_safe_tutoring_prompt()
        test_rag_prompt()
        test_confidence_score_generation()
        test_error_response()
        test_singleton_pattern()
        test_generate_response_error_handling()
        
        print("\n" + "=" * 60)
        print("All tests passed! ✓")
        print("=" * 60)
        print("\nNote: To test actual Ollama communication, ensure Ollama is")
        print("running locally and uncomment the live test section.")
        
    except AssertionError as e:
        print(f"\n✗ Test failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
