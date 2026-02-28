"""
Chat and messaging models for AI interactions.
"""

from datetime import datetime
from . import db


class ChatMessage(db.Model):
    """
    Chat message model for storing conversations with AI.
    Used for both student chat and teacher assistant interactions.
    """
    __tablename__ = 'chat_message'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    
    # Message content
    message = db.Column(db.Text, nullable=False)
    response = db.Column(db.Text)
    confidence_score = db.Column(db.Float)  # Mock confidence metric
    
    # Metadata
    timestamp = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    context_type = db.Column(db.String(50))  # 'student_chat', 'teacher_assistant', 'rag_query'
    
    def __repr__(self):
        return f'<ChatMessage user_id={self.user_id} type={self.context_type}>'
