"""
Lumina RAG system models for notebook management and document storage.
"""

from datetime import datetime
from . import db


class LuminaNotebook(db.Model):
    """
    Student notebook for organizing uploaded documents.
    Each notebook has its own FAISS index for RAG queries.
    """
    __tablename__ = 'lumina_notebook'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Notebook metadata
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    faiss_index_path = db.Column(db.String(500))  # Path to FAISS index file
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    sources = db.relationship('LuminaSource', backref='notebook', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<LuminaNotebook {self.name} student_id={self.student_id}>'


class LuminaSource(db.Model):
    """
    Source document uploaded to a notebook (typically PDF).
    """
    __tablename__ = 'lumina_source'
    
    id = db.Column(db.Integer, primary_key=True)
    notebook_id = db.Column(db.Integer, db.ForeignKey('lumina_notebook.id'), nullable=False, index=True)
    
    # File metadata
    filename = db.Column(db.String(500), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    page_count = db.Column(db.Integer)
    
    # Relationships
    chunks = db.relationship('LuminaChunk', backref='source', lazy='dynamic', cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<LuminaSource {self.filename} notebook_id={self.notebook_id}>'


class LuminaChunk(db.Model):
    """
    Text chunk extracted from a source document.
    Each chunk has an embedding stored in the FAISS index.
    """
    __tablename__ = 'lumina_chunk'
    
    id = db.Column(db.Integer, primary_key=True)
    source_id = db.Column(db.Integer, db.ForeignKey('lumina_source.id'), nullable=False, index=True)
    
    # Chunk data
    chunk_index = db.Column(db.Integer, nullable=False)  # Position in source document
    text = db.Column(db.Text, nullable=False)
    page_number = db.Column(db.Integer)
    embedding_index = db.Column(db.Integer)  # Position in FAISS index
    
    def __repr__(self):
        return f'<LuminaChunk source_id={self.source_id} chunk={self.chunk_index}>'
