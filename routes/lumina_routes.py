"""
Lumina RAG routes for notebook management and document querying.

Requirements: 4.1, 4.2, 4.3, 4.7, 4.8, 4.9
"""

from flask import Blueprint, request, redirect, session, flash
from urllib.parse import urlencode
import json
from werkzeug.utils import secure_filename
from datetime import datetime
import os
from models.user_models import User
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from models import db
from routes.auth_routes import login_required
from utils.validation import FormValidator, ValidationError, handle_validation_error

# Create lumina blueprint
lumina_bp = Blueprint('lumina', __name__, url_prefix='/lumina')

# Configuration
UPLOAD_FOLDER = 'backend/uploads'


# Lazy import for ML services to avoid loading heavy libraries on app startup
def _get_rag_service():
    """Lazy import of RAG service to avoid loading sentence transformers on startup."""
    from services.rag_service import get_rag_service
    return get_rag_service()


def _get_ollama_service():
    """Lazy import of Ollama service."""
    from services.ollama_service import get_ollama_service
    return get_ollama_service()


@lumina_bp.route('/<int:student_id>/dashboard', methods=['GET'])
@login_required
def dashboard(student_id):
    """
    Redirect to Lumina dashboard page.
    
    Requirement 4.1: Display all Lumina_Notebook entries for that student
    
    Args:
        student_id: ID of the student
    
    Returns:
        Redirect to frontend dashboard page
    """
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only view your own notebooks.'})
        return redirect(f'/pages/lumina-dashboard.html?student_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(student_id)
    
    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Redirect to frontend with student_id
    params = urlencode({'status': 'success', 'student_id': student_id})
    return redirect(f'/pages/lumina-dashboard.html?{params}')


@lumina_bp.route('/api/notebooks/list/<int:student_id>', methods=['GET'])
@login_required
def list_notebooks(student_id):
    """
    Get list of all notebooks for a student (API endpoint for AJAX).
    
    Requirement 4.1: Display all Lumina_Notebook entries for that student
    
    Args:
        student_id: ID of the student
    
    Returns:
        JSON response with list of notebooks
    """
    from flask import jsonify
    
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        return jsonify({'error': 'Access denied'}), 403
    
    # Get user
    user = User.query.get_or_404(student_id)
    
    if user.role != 'student':
        return jsonify({'error': 'Access denied. This endpoint is for students only.'}), 403
    
    # Get all notebooks for this student
    notebooks = LuminaNotebook.query.filter_by(student_id=student_id).order_by(LuminaNotebook.created_at.desc()).all()
    
    # Format response
    notebooks_data = []
    for notebook in notebooks:
        # Count sources
        source_count = LuminaSource.query.filter_by(notebook_id=notebook.id).count()
        
        # Count queries (if we had a query history table, we'd count from there)
        # For now, we'll use 0 as placeholder
        query_count = 0
        
        notebooks_data.append({
            'id': notebook.id,
            'name': notebook.name,
            'description': notebook.description,
            'created_at': notebook.created_at.isoformat() if notebook.created_at else None,
            'source_count': source_count,
            'query_count': query_count,
            'faiss_index_path': notebook.faiss_index_path
        })
    
    return jsonify({
        'success': True,
        'notebooks': notebooks_data,
        'total': len(notebooks_data)
    })


@lumina_bp.route('/<int:student_id>/notebook/create', methods=['POST'])
@login_required
def create_notebook(student_id):
    """
    Create a new Lumina notebook.
    
    Requirements:
        4.2: Create a new Lumina_Notebook record
        12.5: Server-side form validation
    
    Args:
        student_id: ID of the student
    
    Returns:
        Redirect to dashboard with success message
    """
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only create notebooks for your own account.'})
        return redirect(f'/pages/lumina-dashboard.html?student_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(student_id)
    
    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Validate form input
    try:
        validated_data = FormValidator.validate_notebook_form(request.form)
        name = validated_data['name']
        description = validated_data['description']
    except ValidationError as e:
        error_msg, error_type = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/lumina-dashboard.html?student_id={student_id}&{params}')
    
    # Create new notebook
    # Requirement 4.2: Create new Lumina_Notebook record with provided name and student_id
    notebook = LuminaNotebook(
        student_id=student_id,
        name=name,
        description=description,
        created_at=datetime.utcnow()
    )
    
    try:
        db.session.add(notebook)
        db.session.commit()
        params = urlencode({
            'status': 'success',
            'message': f'Notebook "{name}" created successfully!',
            'notebook_id': notebook.id
        })
    except Exception as e:
        db.session.rollback()
        params = urlencode({'status': 'error', 'message': f'Error creating notebook: {str(e)}'})
    
    return redirect(f'/pages/lumina-dashboard.html?student_id={student_id}&{params}')


@lumina_bp.route('/<int:student_id>/upload/pdf', methods=['POST'])
@login_required
def upload_pdf(student_id):
    """
    Upload and process a PDF document to a notebook.
    
    Requirements:
        4.3: Extract text using pdfplumber
        4.4: Chunk text into passages
        4.5: Generate embeddings using SentenceTransformers
        4.6: Store vectors in FAISS_Index and metadata in SQLite
        12.5: Server-side form validation (file type, size, content)
    
    Args:
        student_id: ID of the student
    
    Returns:
        Redirect to notebook view with success message
    """
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only upload to your own notebooks.'})
        return redirect(f'/pages/lumina-upload.html?student_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(student_id)
    
    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Validate form input
    try:
        validated_data = FormValidator.validate_pdf_upload_form(request.form, request.files)
        notebook_id = validated_data['notebook_id']
        file = validated_data['pdf_file']
    except ValidationError as e:
        error_msg, error_type = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/lumina-upload.html?student_id={student_id}&{params}')
    
    # Verify notebook belongs to this student
    notebook = LuminaNotebook.query.filter_by(id=notebook_id, student_id=student_id).first()
    
    if not notebook:
        params = urlencode({'status': 'error', 'message': 'Notebook not found or access denied.'})
        return redirect(f'/pages/lumina-upload.html?student_id={student_id}&{params}')
    
    try:
        # Secure the filename
        filename = secure_filename(file.filename)
        
        # Create upload directory if it doesn't exist
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        
        # Save file with unique name
        timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
        unique_filename = f"{student_id}_{notebook_id}_{timestamp}_{filename}"
        file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
        
        file.save(file_path)
        
        # Get RAG service
        rag_service = _get_rag_service()
        
        # Process PDF - Requirement 4.3: Extract text using pdfplumber
        pdf_result = rag_service.process_pdf(file_path)
        
        if not pdf_result['text'] or len(pdf_result['text'].strip()) == 0:
            params = urlencode({'status': 'error', 'message': 'PDF appears to be empty or text could not be extracted.'})
            os.remove(file_path)  # Clean up
            return redirect(f'/pages/lumina-upload.html?student_id={student_id}&notebook_id={notebook_id}&{params}')
        
        # Create source record
        source = LuminaSource(
            notebook_id=notebook_id,
            filename=filename,
            file_path=file_path,
            upload_date=datetime.utcnow(),
            page_count=pdf_result['pages_processed']
        )
        db.session.add(source)
        db.session.flush()  # Get source.id without committing
        
        # Chunk text with page information - Requirement 4.4: Chunk text into passages
        chunks_with_pages = rag_service.chunk_text_with_pages(
            pdf_result['page_texts'],
            chunk_size=500,
            overlap=50
        )
        
        if not chunks_with_pages:
            params = urlencode({'status': 'error', 'message': 'No text chunks could be created from the PDF.'})
            db.session.rollback()
            os.remove(file_path)
            return redirect(f'/pages/lumina-upload.html?student_id={student_id}&notebook_id={notebook_id}&{params}')
        
        # Generate embeddings - Requirement 4.5: Generate embeddings using SentenceTransformers
        chunk_texts = [chunk['text'] for chunk in chunks_with_pages]
        embeddings = rag_service.embed_chunks(chunk_texts)
        
        # Create or update FAISS index
        if notebook.faiss_index_path and os.path.exists(notebook.faiss_index_path):
            # Add to existing index
            rag_service.add_to_existing_index(notebook.faiss_index_path, embeddings)
            index_path = notebook.faiss_index_path
        else:
            # Create new index - Requirement 4.6: Store vectors in FAISS_Index
            index_path = rag_service.create_faiss_index(embeddings, notebook_id)
            notebook.faiss_index_path = index_path
        
        # Store chunk metadata in database - Requirement 4.6: Store metadata in SQLite
        for idx, chunk_info in enumerate(chunks_with_pages):
            chunk = LuminaChunk(
                source_id=source.id,
                chunk_index=chunk_info['chunk_index'],
                text=chunk_info['text'],
                page_number=chunk_info['page_number'],
                embedding_index=idx if not notebook.faiss_index_path else \
                    (LuminaChunk.query.filter_by(source_id=source.id).count() + idx)
            )
            db.session.add(chunk)
        
        # Commit all changes
        db.session.commit()
        
        params = urlencode({
            'status': 'success',
            'message': f'PDF "{filename}" uploaded and processed successfully!',
            'chunks': len(chunks_with_pages),
            'pages': pdf_result['pages_processed'],
            'filename': filename,
            'notebook_id': notebook_id
        })
    
    except Exception as e:
        db.session.rollback()
        params = urlencode({'status': 'error', 'message': f'Error processing PDF: {str(e)}'})
        # Clean up file if it was saved
        if 'file_path' in locals() and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except:
                pass  # Ignore cleanup errors
    
    return redirect(f'/pages/lumina-upload.html?student_id={student_id}&notebook_id={notebook_id}&{params}')


@lumina_bp.route('/<int:student_id>/query', methods=['POST'])
@login_required
def query(student_id):
    """
    Query a notebook using RAG to get AI-generated responses with citations.
    
    Requirements:
        4.7: Retrieve top relevant chunks from FAISS_Index
        4.8: Use retrieved chunks as context for Ollama
        4.9: Include citations [1][2][3] referencing source chunks
        12.5: Server-side form validation
    
    Args:
        student_id: ID of the student
    
    Returns:
        Rendered query results template with response and citations
    """
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only query your own notebooks.'})
        return redirect(f'/pages/lumina-chat.html?student_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(student_id)
    
    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Validate form input
    try:
        validated_data = FormValidator.validate_query_form(request.form)
        notebook_id = validated_data['notebook_id']
        query_text = validated_data['query']
    except ValidationError as e:
        error_msg, error_type = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/lumina-chat.html?student_id={student_id}&{params}')
    
    # Verify notebook belongs to this student
    notebook = LuminaNotebook.query.filter_by(id=notebook_id, student_id=student_id).first()
    
    if not notebook:
        params = urlencode({'status': 'error', 'message': 'Notebook not found or access denied.'})
        return redirect(f'/pages/lumina-chat.html?student_id={student_id}&{params}')
    
    # Check if notebook has any sources
    if not notebook.faiss_index_path or not os.path.exists(notebook.faiss_index_path):
        params = urlencode({'status': 'error', 'message': 'This notebook has no documents yet. Please upload a PDF first.'})
        return redirect(f'/pages/lumina-chat.html?student_id={student_id}&notebook_id={notebook_id}&{params}')
    
    try:
        # Get all chunks for this notebook (for metadata)
        chunks_query = db.session.query(
            LuminaChunk.id,
            LuminaChunk.text,
            LuminaChunk.page_number,
            LuminaChunk.embedding_index,
            LuminaSource.filename
        ).join(LuminaSource).filter(
            LuminaSource.notebook_id == notebook_id
        ).all()
        
        # Convert to list of dicts
        chunks_data = [
            {
                'id': chunk.id,
                'text': chunk.text,
                'page_number': chunk.page_number,
                'embedding_index': chunk.embedding_index,
                'source_filename': chunk.filename
            }
            for chunk in chunks_query
        ]
        
        if not chunks_data:
            params = urlencode({'status': 'error', 'message': 'No content found in this notebook.'})
            return redirect(f'/pages/lumina-chat.html?student_id={student_id}&notebook_id={notebook_id}&{params}')
        
        # Get RAG service
        rag_service = _get_rag_service()
        
        # Query notebook - Requirement 4.7: Retrieve top relevant chunks from FAISS_Index
        retrieved_chunks = rag_service.query_notebook(
            notebook_id=notebook_id,
            query=query_text,
            chunks_data=chunks_data,
            index_path=notebook.faiss_index_path,
            top_k=5
        )
        
        if not retrieved_chunks:
            params = urlencode({'status': 'warning', 'message': 'No relevant content found for your query.'})
            return redirect(f'/pages/lumina-chat.html?student_id={student_id}&notebook_id={notebook_id}&{params}')
        
        # Get Ollama service
        ollama_service = _get_ollama_service()
        
        # Format RAG prompt with context - Requirement 4.8: Use retrieved chunks as context
        formatted_prompt = ollama_service.format_rag_prompt(query_text, retrieved_chunks)
        
        # Generate response
        result = ollama_service.generate_response(
            prompt=formatted_prompt,
            context_type='rag_query'
        )
        
        if result['success']:
            response_text = result['response']
            confidence_score = result['confidence_score']
        else:
            response_text = "I apologize, but I'm currently unable to generate a response. Please try again later."
            confidence_score = 0.0
        
        # Format citations - Requirement 4.9: Include citations [1][2][3] referencing source chunks
        citations = []
        for idx, chunk in enumerate(retrieved_chunks, start=1):
            citations.append({
                'number': idx,
                'source': chunk['source_filename'],
                'page': chunk['page_number'],
                'text_preview': chunk['text'][:200] + '...' if len(chunk['text']) > 200 else chunk['text']
            })
        
        # Redirect with response and citations in query parameters
        params = urlencode({
            'status': 'success',
            'query': query_text,
            'response': response_text,
            'confidence_score': confidence_score,
            'citations': json.dumps(citations),
            'notebook_id': notebook_id
        })
        return redirect(f'/pages/lumina-chat.html?student_id={student_id}&{params}')
    
    except Exception as e:
        params = urlencode({'status': 'error', 'message': f'Error processing query: {str(e)}'})
        return redirect(f'/pages/lumina-chat.html?student_id={student_id}&notebook_id={notebook_id}&{params}')



@lumina_bp.route('/api/notebook/create', methods=['POST'])
def api_create_notebook():
    """
    Create a new Lumina notebook (API endpoint following spec pattern).

    Requirements: 5.1, 5.2, 5.3, 5.4, 5.5

    Form Parameters:
        student_id: ID of the student
        notebook_name: Name of the notebook

    Returns:
        Redirect to /pages/lumina-notebook.html with status and notebook_id
    """
    from services.validation_service import ValidationService

    # Get form data
    student_id = request.form.get('student_id')
    notebook_name = request.form.get('notebook_name')

    # Validate student_id exists - Requirement 5.2
    if not student_id:
        params = urlencode({'status': 'error', 'message': 'Student ID is required'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    try:
        student_id = int(student_id)
    except ValueError:
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    if not ValidationService.validate_student_id(student_id):
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Validate notebook_name is not empty - Requirement 5.3
    if not notebook_name or not notebook_name.strip():
        params = urlencode({'status': 'error', 'message': 'Notebook name cannot be empty'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Sanitize notebook name
    notebook_name = ValidationService.sanitize_text(notebook_name.strip())

    # Create new LuminaNotebook record - Requirement 5.4
    try:
        notebook = LuminaNotebook(
            student_id=student_id,
            name=notebook_name,
            created_at=datetime.utcnow()
        )

        db.session.add(notebook)
        db.session.commit()

        # Redirect with success - Requirement 5.5
        params = urlencode({
            'status': 'success',
            'notebook_id': notebook.id
        })
        return redirect(f'/pages/lumina-notebook.html?{params}')

    except Exception as e:
        db.session.rollback()
        params = urlencode({'status': 'error', 'message': f'Error creating notebook: {str(e)}'})
        return redirect(f'/pages/lumina-notebook.html?{params}')




@lumina_bp.route('/api/notebooks/<int:student_id>.js', methods=['GET'])
def api_notebooks_js(student_id):
    """
    Get list of notebooks for a student as JavaScript endpoint.
    
    Requirements: 5.6, 5.7
    
    Args:
        student_id: ID of the student
    
    Returns:
        JavaScript code setting window.__LUMINA_NOTEBOOKS
    """
    from flask import Response
    from services.validation_service import ValidationService
    
    # Validate student_id exists - Requirement 5.6
    if not ValidationService.validate_student_id(student_id):
        error_js = f"""
// Error: Invalid student ID
window.__LUMINA_NOTEBOOKS = {{
    error: 'Invalid student ID',
    notebooks: []
}};
"""
        return Response(error_js, mimetype='application/javascript')
    
    # Query all notebooks for the student - Requirement 5.7
    try:
        notebooks = LuminaNotebook.query.filter_by(student_id=student_id).order_by(
            LuminaNotebook.created_at.desc()
        ).all()
        
        # Format notebooks data
        notebooks_data = []
        for notebook in notebooks:
            # Count sources
            source_count = LuminaSource.query.filter_by(notebook_id=notebook.id).count()
            
            notebooks_data.append({
                'id': notebook.id,
                'name': notebook.name,
                'description': notebook.description if notebook.description else '',
                'created_at': notebook.created_at.isoformat() if notebook.created_at else None,
                'source_count': source_count,
                'faiss_index_path': notebook.faiss_index_path if notebook.faiss_index_path else ''
            })
        
        # Format response as JavaScript - Requirement 5.8
        js_response = f"""
// Lumina notebooks data for student {student_id}
window.__LUMINA_NOTEBOOKS = {json.dumps(notebooks_data, indent=2)};
"""
        
        # Set Content-Type header to application/javascript
        return Response(js_response, mimetype='application/javascript')
    
    except Exception as e:
        error_js = f"""
// Error loading notebooks
window.__LUMINA_NOTEBOOKS = {{
    error: 'Error loading notebooks: {str(e)}',
    notebooks: []
}};
"""
        return Response(error_js, mimetype='application/javascript')


@lumina_bp.route('/api/upload', methods=['POST'])
def api_upload_pdf():
    """
    Upload and process a PDF document to a notebook using RAG pipeline.

    Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 6.12, 6.13, 6.14, 6.15

    Form Parameters:
        student_id: ID of the student
        notebook_id: ID of the notebook
        file: PDF file to upload

    Returns:
        Redirect to /pages/lumina-notebook.html with status and doc_id
    """
    from services.validation_service import ValidationService
    from models.pree_models import LuminaDocument

    # Get form data
    student_id = request.form.get('student_id')
    notebook_id = request.form.get('notebook_id')

    # Validate student_id exists - Requirement 6.2
    if not student_id:
        params = urlencode({'status': 'error', 'message': 'Student ID is required'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    try:
        student_id = int(student_id)
    except ValueError:
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    if not ValidationService.validate_student_id(student_id):
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Validate notebook_id exists - Requirement 6.3
    if not notebook_id:
        params = urlencode({'status': 'error', 'message': 'Notebook ID is required'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    try:
        notebook_id = int(notebook_id)
    except ValueError:
        params = urlencode({'status': 'error', 'message': 'Invalid notebook ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Verify notebook exists and belongs to student
    notebook = LuminaNotebook.query.filter_by(id=notebook_id, student_id=student_id).first()
    if not notebook:
        params = urlencode({'status': 'error', 'message': 'Notebook not found or access denied'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Validate file is included - Requirement 6.4
    if 'file' not in request.files:
        params = urlencode({'status': 'error', 'message': 'No file provided'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    file = request.files['file']

    if not file or file.filename == '':
        params = urlencode({'status': 'error', 'message': 'No file selected'})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Validate file upload (type and size) - Requirements 6.5, 6.6
    is_valid, error_message = ValidationService.validate_file_upload(file)
    if not is_valid:
        # Check if it's a size error for HTTP 413
        if 'exceeds' in error_message:
            # Requirement 6.5: Return HTTP 413 for file size exceeded
            from flask import Response
            return Response(error_message, status=413)

        params = urlencode({'status': 'error', 'message': error_message})
        return redirect(f'/pages/lumina-notebook.html?{params}')

    # Sanitize filename - Requirement 6.15
    original_filename = file.filename
    sanitized_filename = ValidationService.sanitize_filename(original_filename)

    # Create upload directory if it doesn't exist
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    # Save file with pattern <student_id>_<notebook_id>_<timestamp>_<filename> - Requirement 6.7
    timestamp = datetime.utcnow().strftime('%Y%m%d_%H%M%S')
    unique_filename = f"{student_id}_{notebook_id}_{timestamp}_{sanitized_filename}"
    file_path = os.path.join(UPLOAD_FOLDER, unique_filename)

    try:
        # Save the file
        file.save(file_path)

        # Get RAG service
        rag_service = _get_rag_service()

        # Extract text from PDF - Requirement 6.8
        extracted_text = rag_service.extract_text_from_pdf(file_path)

        if not extracted_text or len(extracted_text.strip()) == 0:
            params = urlencode({'status': 'error', 'message': 'PDF appears to be empty or text could not be extracted'})
            os.remove(file_path)  # Clean up
            return redirect(f'/pages/lumina-notebook.html?{params}')

        # Chunk text - Requirement 6.8 (calls RAG_Service.chunk_text)
        chunks = rag_service.chunk_text(extracted_text, chunk_size=500, overlap=50)

        if not chunks:
            params = urlencode({'status': 'error', 'message': 'No text chunks could be created from the PDF'})
            os.remove(file_path)
            return redirect(f'/pages/lumina-notebook.html?{params}')

        # Generate embeddings - Requirement 6.9
        embeddings = rag_service.generate_embeddings(chunks)

        # Prepare metadata for each chunk
        metadata = []
        for idx, chunk in enumerate(chunks):
            metadata.append({
                'source_id': f"{student_id}_{notebook_id}_{timestamp}",
                'page': 1,  # Simplified - pdfplumber can track pages if needed
                'chunk_index': idx
            })

        # Store document in Chroma - Requirements 6.10, 6.11
        rag_service.store_document(
            notebook_id=str(notebook_id),
            chunks=chunks,
            metadata=metadata,
            source_id=f"{student_id}_{notebook_id}_{timestamp}"
        )

        # Create LuminaDocument record - Requirement 6.12
        document = LuminaDocument(
            notebook_id=notebook_id,
            filename=original_filename,
            file_path=file_path,
            upload_date=datetime.utcnow()
        )

        db.session.add(document)
        db.session.commit()

        # Redirect with success - Requirement 6.13
        params = urlencode({
            'status': 'success',
            'doc_id': document.id
        })
        return redirect(f'/pages/lumina-notebook.html?{params}')

    except Exception as e:
        # Handle processing failures - Requirement 6.14
        db.session.rollback()

        # Clean up file if it was saved
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except:
                pass  # Ignore cleanup errors

        params = urlencode({'status': 'error', 'message': f'Error processing PDF: {str(e)}'})
        return redirect(f'/pages/lumina-notebook.html?{params}')



@lumina_bp.route('/api/query', methods=['POST'])
def api_lumina_query():
    """
    Query a notebook using RAG to get AI-generated responses with citations.
    
    Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 7.11, 7.12
    
    Form Parameters:
        student_id: ID of the student
        notebook_id: ID of the notebook
        query: Query text
    
    Returns:
        Redirect to /pages/lumina-notebook.html with answer and citations (short)
        OR redirect to /pages/lumina-result.html with result_id (long)
    """
    from flask import Response
    from services.validation_service import ValidationService
    from models.pree_models import LuminaQuery
    import json
    
    # Get form data
    student_id = request.form.get('student_id')
    notebook_id = request.form.get('notebook_id')
    query_text = request.form.get('query')
    
    # Validate student_id exists - Requirement 7.2
    if not student_id:
        params = urlencode({'status': 'error', 'message': 'Student ID is required'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    try:
        student_id = int(student_id)
    except ValueError:
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    if not ValidationService.validate_student_id(student_id):
        params = urlencode({'status': 'error', 'message': 'Invalid student ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    # Validate notebook_id exists - Requirement 7.3
    if not notebook_id:
        params = urlencode({'status': 'error', 'message': 'Notebook ID is required'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    try:
        notebook_id = int(notebook_id)
    except ValueError:
        params = urlencode({'status': 'error', 'message': 'Invalid notebook ID'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    # Verify notebook exists and belongs to student
    notebook = LuminaNotebook.query.filter_by(id=notebook_id, student_id=student_id).first()
    if not notebook:
        params = urlencode({'status': 'error', 'message': 'Notebook not found or access denied'})
        return redirect(f'/pages/lumina-notebook.html?{params}')
    
    # Validate query field is not empty - Requirement 7.4
    if not query_text or not query_text.strip():
        params = urlencode({'status': 'error', 'message': 'Query cannot be empty'})
        return redirect(f'/pages/lumina-notebook.html?notebook_id={notebook_id}&{params}')
    
    # Sanitize query text
    query_text = ValidationService.sanitize_text(query_text.strip())
    
    try:
        # Get RAG service
        rag_service = _get_rag_service()
        
        # Query the notebook using Chroma - Requirements 7.5, 7.6, 7.7
        # Note: The spec mentions FAISS but the system uses Chroma (as per task 4)
        retrieved_chunks = rag_service.query(
            notebook_id=str(notebook_id),
            query_text=query_text,
            top_k=3
        )
        
        if not retrieved_chunks:
            params = urlencode({
                'status': 'warning',
                'message': 'No relevant content found for your query',
                'notebook_id': notebook_id
            })
            return redirect(f'/pages/lumina-notebook.html?{params}')
        
        # Format chunks as context for Ollama prompt - Requirement 7.8
        context_chunks = []
        for idx, chunk in enumerate(retrieved_chunks, start=1):
            context_chunks.append({
                'text': chunk['text'],
                'source_filename': chunk['metadata'].get('source_id', 'Unknown'),
                'page_number': chunk['metadata'].get('page', 1),
                'chunk_index': chunk['metadata'].get('chunk_index', idx)
            })
        
        # Get Ollama service
        ollama_service = _get_ollama_service()
        
        # Call Ollama service with query and context - Requirement 7.9
        # Using the generate_with_rag method which formats the RAG prompt
        chunk_texts = [chunk['text'] for chunk in context_chunks]
        answer = ollama_service.generate_with_rag(query_text, chunk_texts)
        
        # Format citations
        citations = []
        for idx, chunk in enumerate(context_chunks, start=1):
            citations.append({
                'number': idx,
                'source': chunk['source_filename'],
                'page': chunk['page_number'],
                'text_preview': chunk['text'][:200] + '...' if len(chunk['text']) > 200 else chunk['text']
            })
        
        citations_json = json.dumps(citations)
        
        # Persist query and answer in LuminaQuery table - Requirement 7.10
        lumina_query = LuminaQuery(
            notebook_id=notebook_id,
            student_id=student_id,
            query_text=query_text,
            answer=answer,
            citations=citations_json,
            timestamp=datetime.utcnow()
        )
        
        db.session.add(lumina_query)
        db.session.commit()
        
        # Check combined length of answer and citations - Requirements 7.11, 7.12
        combined_length = len(answer) + len(citations_json)
        
        if combined_length > 2000:
            # Redirect to result page with result_id - Requirement 7.11
            params = urlencode({
                'result_id': lumina_query.id
            })
            return redirect(f'/pages/lumina-result.html?{params}')
        else:
            # Redirect with query parameters - Requirement 7.12
            params = urlencode({
                'status': 'success',
                'answer': answer,
                'citations': citations_json,
                'notebook_id': notebook_id
            })
            return redirect(f'/pages/lumina-notebook.html?{params}')
    
    except Exception as e:
        db.session.rollback()
        params = urlencode({
            'status': 'error',
            'message': f'Error processing query: {str(e)}',
            'notebook_id': notebook_id
        })
        return redirect(f'/pages/lumina-notebook.html?{params}')



@lumina_bp.route('/api/result/<int:result_id>.js', methods=['GET'])
def api_lumina_result(result_id):
    """
    Get Lumina query result as JavaScript endpoint.
    
    Requirements: 7.13, 7.14, 7.15
    
    Args:
        result_id: ID of the LuminaQuery record
    
    Returns:
        JavaScript code setting window.__LUMINA_RESULT
    """
    from flask import Response
    from models.pree_models import LuminaQuery
    import json
    
    # Query LuminaQuery record by result_id - Requirement 7.14
    lumina_query = LuminaQuery.query.get(result_id)
    
    if not lumina_query:
        error_js = f"""
// Error: Query result not found
window.__LUMINA_RESULT = {{
    error: 'Query result not found',
    answer: '',
    citations: []
}};
"""
        return Response(error_js, mimetype='application/javascript')
    
    # Parse citations JSON
    try:
        citations = json.loads(lumina_query.citations) if lumina_query.citations else []
    except:
        citations = []
    
    # Format response as JavaScript setting window.__LUMINA_RESULT - Requirement 7.15
    result_data = {
        'answer': lumina_query.answer,
        'citations': citations,
        'query_text': lumina_query.query_text,
        'timestamp': lumina_query.timestamp.isoformat() if lumina_query.timestamp else None
    }
    
    js_response = f"""
// Lumina query result for result_id {result_id}
window.__LUMINA_RESULT = {json.dumps(result_data, indent=2)};
"""
    
    # Set Content-Type header to application/javascript
    return Response(js_response, mimetype='application/javascript')
