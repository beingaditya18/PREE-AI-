"""
RAG (Retrieval-Augmented Generation) service for Lumina notebook system.
Handles PDF processing, text chunking, embedding generation, and vector search using ChromaDB.

Requirements: 31.1, 31.2, 31.3, 31.4, 31.5, 31.6, 31.7, 31.8, 31.9, 31.10, 31.11, 31.12, 31.13, 31.14, 31.15
"""

import os
import logging
from typing import List, Dict, Optional
import pdfplumber
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.config import Settings

# Configure logging
logger = logging.getLogger(__name__)


class RAGService:
    """
    Service for managing RAG pipeline with ChromaDB: PDF processing, embeddings, and retrieval.
    
    Requirements: 31.2, 31.3, 31.4
    """
    
    def __init__(self, persist_directory: str = './chroma_db'):
        """
        Initialize RAG service with ChromaDB and sentence-transformers.
        
        Args:
            persist_directory: Directory for ChromaDB persistence
            
        Requirements: 31.3, 31.4, 31.13, 31.14, 31.15
        """
        # Initialize ChromaDB PersistentClient
        # Requirement 31.3: Create PersistentClient with persist_directory
        self.persist_directory = persist_directory
        self.client = chromadb.PersistentClient(path=persist_directory)
        
        # Get or create the "lumina" collection
        # Requirement 31.4: Get or create collection named "lumina"
        # Using cosine similarity for semantic search
        self.collection = self.client.get_or_create_collection(
            name="lumina",
            metadata={"hnsw:space": "cosine"}
        )
        
        # Load sentence-transformers model
        # Requirement 31.13: Use all-MiniLM-L6-v2 model
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        
        logger.info(f"RAG Service initialized with ChromaDB at {persist_directory}")
    
    def extract_text_from_pdf(self, pdf_path: str) -> str:
        """
        Extract text from PDF file using pdfplumber.
        
        Args:
            pdf_path: Path to PDF file
            
        Returns:
            Extracted text content
            
        Raises:
            FileNotFoundError: If PDF file doesn't exist
            Exception: If PDF parsing fails
            
        Requirements: 31.5
        """
        if not os.path.exists(pdf_path):
            raise FileNotFoundError(f"PDF file not found: {pdf_path}")
        
        try:
            text_parts = []
            
            with pdfplumber.open(pdf_path) as pdf:
                for page_num, page in enumerate(pdf.pages, start=1):
                    try:
                        text = page.extract_text()
                        if text:
                            text_parts.append(text.strip())
                    except Exception as page_error:
                        logger.warning(f"Failed to extract text from page {page_num}: {str(page_error)}")
                        continue
            
            # Concatenate all page texts
            full_text = '\n\n'.join(text_parts)
            
            logger.info(f"Extracted {len(full_text)} characters from {len(text_parts)} pages")
            return full_text
            
        except Exception as e:
            logger.error(f"Failed to process PDF {pdf_path}: {str(e)}")
            raise Exception(f"Failed to process PDF: {str(e)}")
    
    def chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """
        Split text into overlapping chunks to preserve context.
        
        Args:
            text: Input text to chunk
            chunk_size: Target size of each chunk in characters (default: 500)
            overlap: Number of overlapping characters between chunks (default: 50)
            
        Returns:
            List of text chunks
            
        Requirements: 31.6
        """
        if not text or len(text.strip()) == 0:
            return []
        
        chunks = []
        start = 0
        text_length = len(text)
        
        while start < text_length:
            # Calculate end position
            end = start + chunk_size
            
            # If this is not the last chunk, try to break at sentence boundary
            if end < text_length:
                # Look for sentence endings (., !, ?) within the last 100 chars
                search_start = max(start, end - 100)
                sentence_end = max(
                    text.rfind('.', search_start, end),
                    text.rfind('!', search_start, end),
                    text.rfind('?', search_start, end)
                )
                
                # If found a sentence boundary, use it
                if sentence_end > start:
                    end = sentence_end + 1
            else:
                # Last chunk - take everything remaining
                end = text_length
            
            # Extract chunk
            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            
            # Move start position with overlap
            start = end - overlap if end < text_length else text_length
        
        logger.info(f"Created {len(chunks)} chunks from {text_length} characters")
        return chunks
    
    def generate_embeddings(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for text chunks using sentence-transformers.
        
        Args:
            texts: List of text chunks to embed
            
        Returns:
            List of embeddings (each embedding is a list of floats)
            
        Requirements: 31.7, 31.13
        """
        if not texts:
            return []
        
        # Generate embeddings using sentence-transformers
        embeddings = self.model.encode(texts, convert_to_numpy=False, show_progress_bar=False)
        
        # Convert to list of lists for ChromaDB
        embeddings_list = [emb.tolist() if hasattr(emb, 'tolist') else list(emb) for emb in embeddings]
        
        logger.info(f"Generated {len(embeddings_list)} embeddings")
        return embeddings_list
    
    def store_document(self, notebook_id: str, chunks: List[str], 
                      metadata: List[Dict], source_id: str = None) -> None:
        """
        Store document chunks and embeddings in ChromaDB collection.
        
        Args:
            notebook_id: ID of the notebook
            chunks: List of text chunks
            metadata: List of metadata dicts for each chunk (must include source_id, page, chunk_index)
            source_id: Optional source document ID
            
        Requirements: 31.8, 31.14
        """
        if not chunks:
            logger.warning("No chunks to store")
            return
        
        # Generate embeddings for chunks
        embeddings = self.generate_embeddings(chunks)
        
        # Create unique IDs for each chunk
        ids = [f"{notebook_id}_{meta.get('source_id', source_id)}_{meta.get('chunk_index', i)}" 
               for i, meta in enumerate(metadata)]
        
        # Add notebook_id to all metadata entries
        for meta in metadata:
            meta['notebook_id'] = str(notebook_id)
        
        # Store in ChromaDB
        # Requirement 31.8: Store chunks with metadata (source_id, page, chunk_index)
        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadata
        )
        
        logger.info(f"Stored {len(chunks)} chunks for notebook {notebook_id}")
    
    def query(self, notebook_id: str, query_text: str, top_k: int = 3) -> List[Dict]:
        """
        Query ChromaDB for similar chunks using semantic search.
        
        Args:
            notebook_id: ID of the notebook to query
            query_text: User's query text
            top_k: Number of top results to return (default: 3)
            
        Returns:
            List of dicts containing:
                - text: Chunk text
                - metadata: Chunk metadata (source_id, page, chunk_index, notebook_id)
                - distance: Similarity distance (lower is better)
                
        Requirements: 31.9, 31.10, 31.11, 31.12
        """
        # Generate query embedding
        # Requirement 31.9: Generate query embedding
        query_embedding = self.generate_embeddings([query_text])[0]
        
        # Query ChromaDB collection
        # Requirement 31.10: Search collection for top_k similar chunks with notebook_id filter
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            where={"notebook_id": str(notebook_id)}
        )
        
        # Format results
        # Requirement 31.11: Return chunks with metadata and distance
        formatted_results = []
        
        if results['documents'] and len(results['documents'][0]) > 0:
            for i in range(len(results['documents'][0])):
                formatted_results.append({
                    'text': results['documents'][0][i],
                    'metadata': results['metadatas'][0][i] if results['metadatas'] else {},
                    'distance': results['distances'][0][i] if results['distances'] else None
                })
        
        logger.info(f"Query returned {len(formatted_results)} results for notebook {notebook_id}")
        return formatted_results
    
    def close(self):
        """
        Close ChromaDB client and release resources.
        Useful for cleanup in tests and when shutting down.
        """
        try:
            if hasattr(self, 'client') and self.client is not None:
                # ChromaDB doesn't have an explicit close method, but we can clear references
                self.collection = None
                self.client = None
                logger.info("RAG Service closed")
        except Exception as e:
            logger.warning(f"Error closing RAG service: {str(e)}")


# Global instance
_rag_service = None


def get_rag_service() -> RAGService:
    """
    Get or create global RAG service instance.
    
    Returns:
        RAGService instance
        
    Requirements: 31.15
    """
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service
