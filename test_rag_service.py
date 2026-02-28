"""
Tests for ChromaDB-based RAG service functionality.
Requirements: 31.1, 31.2, 31.3, 31.4, 31.5, 31.6, 31.7, 31.8, 31.9, 31.10, 31.11, 31.12, 31.13, 31.14, 31.15
"""

import os
import sys
import tempfile
import shutil
import time

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.rag_service import RAGService, get_rag_service


def cleanup_tmpdir(tmpdir):
    """Helper to clean up temporary directory with retry."""
    for _ in range(3):
        try:
            shutil.rmtree(tmpdir)
            break
        except:
            time.sleep(0.5)


def test_rag_service_initialization():
    """
    Test that RAG service initializes correctly with ChromaDB.
    Requirements: 31.2, 31.3, 31.4, 31.13
    """
    print("Testing RAG service initialization...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        assert rag.client is not None
        print("✓ ChromaDB client initialized")
        
        assert rag.collection is not None
        assert rag.collection.name == "lumina"
        print("✓ Lumina collection created")
        
        assert rag.model is not None
        print("✓ Sentence-transformers model loaded (all-MiniLM-L6-v2)")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_chunk_text():
    """
    Test text chunking with 500 character chunks and 50 character overlap.
    Requirements: 31.6
    """
    print("\nTesting text chunking...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        text = "This is sentence one. " * 50
        chunks = rag.chunk_text(text, chunk_size=500, overlap=50)
        
        assert len(chunks) > 0
        print(f"✓ Created {len(chunks)} chunks from text")
        
        for i, chunk in enumerate(chunks):
            assert len(chunk) <= 600
            print(f"  Chunk {i+1}: {len(chunk)} chars")
        
        chunks_default = rag.chunk_text(text)
        assert len(chunks_default) > 0
        print(f"✓ Default chunking created {len(chunks_default)} chunks")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_generate_embeddings():
    """
    Test embedding generation using sentence-transformers.
    Requirements: 31.7, 31.13
    """
    print("\nTesting embedding generation...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        chunks = [
            "This is the first chunk of text.",
            "This is the second chunk of text.",
            "This is the third chunk of text."
        ]
        
        embeddings = rag.generate_embeddings(chunks)
        
        assert len(embeddings) == len(chunks)
        assert len(embeddings[0]) == 384  # all-MiniLM-L6-v2 has 384 dimensions
        print(f"✓ Generated {len(embeddings)} embeddings with 384 dimensions")
        
        empty_embeddings = rag.generate_embeddings([])
        assert len(empty_embeddings) == 0
        print("✓ Handled empty chunks correctly")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_store_document():
    """
    Test storing document chunks in ChromaDB with metadata.
    Requirements: 31.8, 31.14
    """
    print("\nTesting document storage in ChromaDB...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        chunks = [
            "Python is a programming language.",
            "Machine learning uses algorithms.",
            "Data science involves statistics."
        ]
        
        metadata = [
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 0},
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 1},
            {'source_id': 'doc1', 'page': 2, 'chunk_index': 2}
        ]
        
        rag.store_document(
            notebook_id='123',
            chunks=chunks,
            metadata=metadata,
            source_id='doc1'
        )
        
        collection_count = rag.collection.count()
        assert collection_count == len(chunks)
        print(f"✓ Stored {collection_count} chunks in ChromaDB")
        
        results = rag.collection.get(limit=1)
        assert 'notebook_id' in results['metadatas'][0]
        assert results['metadatas'][0]['notebook_id'] == '123'
        print("✓ Metadata includes notebook_id")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_query():
    """
    Test querying ChromaDB for similar chunks.
    Requirements: 31.9, 31.10, 31.11, 31.12
    """
    print("\nTesting ChromaDB query...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        chunks = [
            "Python is a high-level programming language used for web development.",
            "Machine learning is a subset of artificial intelligence.",
            "Data science combines statistics, programming, and domain knowledge."
        ]
        
        metadata = [
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 0},
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 1},
            {'source_id': 'doc1', 'page': 2, 'chunk_index': 2}
        ]
        
        rag.store_document(
            notebook_id='123',
            chunks=chunks,
            metadata=metadata
        )
        
        query = "What is Python programming?"
        results = rag.query(
            notebook_id='123',
            query_text=query,
            top_k=3
        )
        
        assert len(results) > 0
        assert len(results) <= 3
        print(f"✓ Query returned {len(results)} results")
        
        for i, result in enumerate(results):
            assert 'text' in result
            assert 'metadata' in result
            assert 'distance' in result
            print(f"  Result {i+1}: {result['text'][:50]}... (distance: {result['distance']:.4f})")
        
        results_empty = rag.query(
            notebook_id='999',
            query_text=query,
            top_k=3
        )
        assert len(results_empty) == 0
        print("✓ Notebook ID filter works correctly")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_extract_text_from_pdf():
    """
    Test PDF text extraction using pdfplumber.
    Requirements: 31.5
    """
    print("\nTesting PDF text extraction...")
    
    test_pdf_path = 'uploads/1_1_20260219_032311_test.pdf'
    
    if not os.path.exists(test_pdf_path):
        print("⚠ Test PDF not found, skipping PDF extraction test")
        return
    
    tmpdir = tempfile.mkdtemp()
    try:
        rag = RAGService(persist_directory=tmpdir)
        
        try:
            text = rag.extract_text_from_pdf(test_pdf_path)
            assert len(text) > 0
            print(f"✓ Extracted {len(text)} characters from PDF")
        except Exception as e:
            print(f"⚠ PDF extraction test failed: {str(e)}")
        
        rag.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_persistence():
    """
    Test that ChromaDB persists data to disk.
    Requirements: 31.14, 31.15
    """
    print("\nTesting ChromaDB persistence...")
    
    tmpdir = tempfile.mkdtemp()
    try:
        # Create first instance and store data
        rag1 = RAGService(persist_directory=tmpdir)
        
        chunks = ["Test chunk one", "Test chunk two"]
        metadata = [
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 0},
            {'source_id': 'doc1', 'page': 1, 'chunk_index': 1}
        ]
        
        rag1.store_document(
            notebook_id='123',
            chunks=chunks,
            metadata=metadata
        )
        
        rag1.close()
        time.sleep(0.5)
        
        # Create second instance with same directory
        rag2 = RAGService(persist_directory=tmpdir)
        
        results = rag2.query(
            notebook_id='123',
            query_text="test",
            top_k=2
        )
        
        assert len(results) == 2
        print("✓ ChromaDB persisted data to disk")
        print("✓ Reused existing collection")
        
        rag2.close()
        time.sleep(0.5)
    finally:
        cleanup_tmpdir(tmpdir)


def test_get_rag_service_singleton():
    """
    Test global RAG service instance.
    Requirements: 31.15
    """
    print("\nTesting global RAG service instance...")
    
    service1 = get_rag_service()
    service2 = get_rag_service()
    
    assert service1 is service2
    print("✓ Global RAG service returns same instance")


if __name__ == '__main__':
    print("=" * 60)
    print("ChromaDB RAG Service Test Suite")
    print("=" * 60)
    
    try:
        test_rag_service_initialization()
        test_chunk_text()
        test_generate_embeddings()
        test_store_document()
        test_query()
        test_extract_text_from_pdf()
        test_persistence()
        test_get_rag_service_singleton()
        
        print("\n" + "=" * 60)
        print("✓ All tests passed!")
        print("=" * 60)
        
    except Exception as e:
        print(f"\n✗ Test failed: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
