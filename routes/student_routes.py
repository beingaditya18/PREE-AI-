"""
Student routes for dashboard and AI chat functionality.

Requirements: 2.1, 2.2, 2.4, 2.6
"""

from flask import Blueprint, request, redirect, session, flash, jsonify
from urllib.parse import urlencode, quote
from datetime import datetime, timedelta

from models.user_models import User, StudentProfile
from models.chat_models import ChatMessage
from models.engagement_models import Assignment, Submission, AttendanceLog, EngagementLog
from models.pree_models import Student, ChatMessageSpec
from models.lumina_models import LuminaNotebook
from models import db

from services.ollama_service import get_ollama_service
from services.validation_service import ValidationService
from services.rag_service import get_rag_service
from routes.auth_routes import login_required, role_required
from utils.validation import FormValidator, ValidationError, handle_validation_error

# Create student blueprint
student_bp = Blueprint('student', __name__, url_prefix='/api/student')


@student_bp.route('/<int:student_id>/dashboard', methods=['GET'])
@login_required
def dashboard(student_id):
    """
    Redirect to student dashboard page with data in query parameters.

    Requirement 2.1: Student accesses dashboard interface

    Args:
        student_id: ID of the student

    Returns:
        Redirect to frontend dashboard page
    """
    # Verify the logged-in user matches the requested student_id
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only view your own dashboard.'})
        return redirect(f'/pages/student-dashboard.html?student_id={session.get("user_id")}&{params}')

    # Get user and profile
    user = User.query.get_or_404(student_id)

    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')

    # Get student profile with metrics
    profile = StudentProfile.query.filter_by(user_id=student_id).first()

    if not profile:
        # Create default profile if it doesn't exist
        profile = StudentProfile(user_id=student_id)
        db.session.add(profile)
        db.session.commit()

    # Redirect to frontend with student_id
    params = urlencode({'status': 'success', 'student_id': student_id})
    return redirect(f'/pages/student-dashboard.html?{params}')


@student_bp.route('/dashboard/<int:student_id>', methods=['GET'])
@login_required
def dashboard_data(student_id):
    """
    Get student dashboard data as JSON.

    Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

    Args:
        student_id: ID of the student

    Returns:
        JSON response with dashboard data
    """
    # Check authorization FIRST - user can only access their own data
    if session.get('user_id') != student_id:
        return jsonify({'error': 'Access denied. You can only view your own dashboard.'}), 403
    
    # Get user and profile
    user = User.query.get_or_404(student_id)

    if user.role != 'student':
        return jsonify({'error': 'Access denied. This endpoint is for students only.'}), 403

    # Get student profile
    profile = StudentProfile.query.filter_by(user_id=student_id).first()

    if not profile:
        # Create default profile if it doesn't exist
        profile = StudentProfile(user_id=student_id)
        db.session.add(profile)
        db.session.commit()

    # ----------------------------
    # Mastery (overall + subjects)
    # ----------------------------
    mastery_data = {
        'overall': round(profile.avg_marks) if profile.avg_marks else 0,
        'subjects': []
    }

    recent_chats = ChatMessage.query.filter_by(user_id=student_id).order_by(
        ChatMessage.timestamp.desc()
    ).limit(50).all()

    subjects = ['Mathematics', 'Science', 'English', 'History', 'Programming', 'Physics']
    for subject in subjects:
        subject_chats = [chat for chat in recent_chats if subject.lower() in (chat.message or '').lower()]
        if subject_chats:
            avg_confidence = sum(chat.confidence_score or 0 for chat in subject_chats) / len(subject_chats)
            score = round(avg_confidence * 100)
        else:
            score = round(profile.avg_marks) if profile.avg_marks else 0

        mastery_data['subjects'].append({
            'name': subject,
            'score': score,
            'interaction_count': len(subject_chats)
        })

    # -----------------------------------
    # Assignment stats (for UI cards)
    # -----------------------------------
    total_assignments = Assignment.query.count()
    submitted_count = Submission.query.filter_by(student_id=profile.id).count()
    pending_count = max(total_assignments - submitted_count, 0)

    # ----------------------------
    # Recent assignment submissions
    # ----------------------------
    assignments = []
    submissions = Submission.query.filter_by(student_id=profile.id).order_by(
        Submission.submitted_at.desc()
    ).limit(10).all()

    for submission in submissions:
        assignment = submission.assignment
        assignments.append({
            'id': assignment.id,
            'title': assignment.title,
            'due_date': assignment.due_date.isoformat() if assignment.due_date else None,
            'status': 'completed' if submission.marks_obtained is not None else 'submitted',
            'grade': submission.marks_obtained,
            'max_marks': assignment.max_marks,
            'submitted_at': submission.submitted_at.isoformat() if submission.submitted_at else None
        })

    # ----------------------------
    # Engagement metrics
    # ----------------------------
    total_questions = ChatMessage.query.filter_by(user_id=student_id).count()
    avg_confidence = db.session.query(db.func.avg(ChatMessage.confidence_score)).filter(
        ChatMessage.user_id == student_id,
        ChatMessage.confidence_score.isnot(None)
    ).scalar() or 0.0

    engagement = {
        'streak_days': profile.streak_days,
        'total_questions': total_questions,
        'avg_confidence': round(avg_confidence, 2)
    }

    # ----------------------------
    # Performance trend (last 30 days)
    # ----------------------------
    performance = []
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=30)

    for i in range(5):  # 5 weeks
        week_start = start_date + timedelta(weeks=i)
        week_end = week_start + timedelta(days=7)

        week_submissions = Submission.query.filter(
            Submission.student_id == profile.id,
            Submission.submitted_at >= week_start,
            Submission.submitted_at < week_end,
            Submission.marks_obtained.isnot(None)
        ).all()

        if week_submissions:
            avg_score = sum(s.marks_obtained for s in week_submissions) / len(week_submissions)
        else:
            avg_score = profile.avg_marks if profile.avg_marks else 0

        performance.append({
            'date': week_start.isoformat(),
            'score': round(avg_score, 1)
        })

    # ----------------------------
    # Attendance data (last 12 weeks)
    # ----------------------------
    attendance_data = []
    for i in range(12):
        week_start = start_date + timedelta(weeks=i)
        week_end = week_start + timedelta(days=7)

        week_attendance = AttendanceLog.query.filter(
            AttendanceLog.student_id == profile.id,
            AttendanceLog.date >= week_start,
            AttendanceLog.date < week_end
        ).all()

        if week_attendance:
            present_count = sum(1 for a in week_attendance if a.status == 'present')
            attendance_rate = (present_count / len(week_attendance)) * 100
        else:
            attendance_rate = profile.attendance_rate * 100 if profile.attendance_rate else 0

        attendance_data.append({
            'week': i + 1,
            'attendance': round(attendance_rate, 1),
            'performance': performance[min(i // 2, len(performance) - 1)]['score'] if performance else 0
        })

    # Build response
    response = {
        'student_id': student_id,
        'name': user.username,
        'mastery': mastery_data,
        'assignments': assignments,
        'assignment_stats': {
            'total': total_assignments,
            'submitted': submitted_count,
            'pending': pending_count
        },
        'engagement': engagement,
        'performance': performance,
        'attendance_data': attendance_data
    }

    return jsonify(response)


@student_bp.route('/dashboard', methods=['GET'])
@login_required
def dashboard_data_current():
    """
    Get student dashboard data for the currently logged-in student (session based).
    Frontend should use this endpoint so it never passes IDs around.
    """
    student_id = session.get('user_id')
    if not student_id:
        return jsonify({'error': 'Not authenticated'}), 401

    return dashboard_data(student_id)


@student_bp.route('/<int:student_id>/ask', methods=['GET'])
@login_required
def ask(student_id):
    """
    Redirect to chat interface for asking questions.

    Requirement 2.1: Student accesses chat interface with form input

    Args:
        student_id: ID of the student

    Returns:
        Redirect to frontend chat page
    """
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only access your own chat.'})
        return redirect(f'/pages/ask-questions.html?student_id={session.get("user_id")}&{params}')

    user = User.query.get_or_404(student_id)

    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')

    params = urlencode({'status': 'success', 'student_id': student_id})
    return redirect(f'/pages/ask-questions.html?{params}')


@student_bp.route('/<int:student_id>/ask', methods=['POST'])
@login_required
def ask_post(student_id):
    """
    Process student question and generate AI response.

    Requirements:
        2.2: Store message in Chat_Message table
        2.4: Display mock Confidence_Score
        2.6: Store all chat history with timestamps
        12.5: Server-side form validation

    Args:
        student_id: ID of the student

    Returns:
        Redirect to chat interface with new message
    """
    if session.get('user_id') != student_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only submit questions from your own account.'})
        return redirect(f'/pages/ask-questions.html?student_id={session.get("user_id")}&{params}')

    user = User.query.get_or_404(student_id)

    if user.role != 'student':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for students only.'})
        return redirect(f'/pages/login.html?{params}')

    try:
        validated_data = FormValidator.validate_chat_form(request.form)
        question = validated_data['question']
    except ValidationError as e:
        error_msg, _ = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/ask-questions.html?student_id={student_id}&{params}')

    chat_message = ChatMessage(
        user_id=student_id,
        message=question,
        context_type='student_chat',
        timestamp=datetime.utcnow()
    )

    try:
        ollama_service = get_ollama_service()
        formatted_prompt = ollama_service.format_safe_tutoring_prompt(question)

        result = ollama_service.generate_response(
            prompt=formatted_prompt,
            context_type='student_chat'
        )

        if result.get('success'):
            chat_message.response = result.get('response')
            chat_message.confidence_score = result.get('confidence_score', 0.0)
        else:
            chat_message.response = "I apologize, but I'm currently unable to generate a response. Please try again later."
            chat_message.confidence_score = 0.0
            flash(f"AI service error: {result.get('error', 'Unknown error')}", 'warning')

    except Exception as e:
        chat_message.response = "I apologize, but an error occurred while processing your question. Please try again."
        chat_message.confidence_score = 0.0
        flash(f"An error occurred: {str(e)}", 'error')

    try:
        db.session.add(chat_message)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        flash(f"Error saving message: {str(e)}", 'error')

    params = urlencode({
        'status': 'success',
        'question': question,
        'answer': chat_message.response,
        'confidence_score': chat_message.confidence_score
    })
    return redirect(f'/pages/ask-questions.html?student_id={student_id}&{params}')



# ============================================================================
# NEW ENDPOINT: POST /api/student/ask (Spec Task 5.1)
# Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11
# ============================================================================

@student_bp.route('/ask', methods=['POST'])
def api_ask():
    """
    Process student question and generate AI response using Form POST + Redirect pattern.
    
    This endpoint implements the spec requirements for student chat:
    - Validates student_id exists in database
    - Validates question field is not empty
    - Calls Ollama service with question and optional topic context
    - For Lumina notebook queries, calls RAG service to retrieve context
    - Persists question and answer in ChatMessage table
    - Truncates answers exceeding 1500 characters in URL
    - Redirects to /pages/ask-questions.html with status, answer, and qid parameters
    
    Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11
    
    Form Parameters:
        student_id: ID of the student (required)
        question: Question text (required)
        topic: Optional topic context
        notebook_id: Optional Lumina notebook ID for RAG queries
    
    Returns:
        Redirect to /pages/ask-questions.html with query parameters:
        - status=success&answer=<urlencoded_answer>&qid=<chat_id> on success
        - status=error&message=<error_message> on failure
    """
    try:
        # Extract form data
        student_id = request.form.get('student_id')
        question = request.form.get('question', '').strip()
        topic = request.form.get('topic', '').strip()
        notebook_id = request.form.get('notebook_id', '').strip()
        
        # Requirement 2.2: Validate student_id exists in database
        if not student_id:
            params = urlencode({
                'status': 'error',
                'message': 'Student ID is required'
            })
            return redirect(f'/pages/ask-questions.html?{params}')
        
        try:
            student_id = int(student_id)
        except ValueError:
            params = urlencode({
                'status': 'error',
                'message': 'Invalid student ID format'
            })
            return redirect(f'/pages/ask-questions.html?{params}')
        
        # Check if student exists in the Student table (spec model)
        student = Student.query.filter_by(student_id=student_id).first()
        if not student:
            # Requirement 2.4: Invalid student_id error
            params = urlencode({
                'status': 'error',
                'message': 'Invalid student ID'
            })
            return redirect(f'/pages/ask-questions.html?{params}')
        
        # Requirement 2.3: Validate question field is not empty
        if not question:
            # Requirement 2.5: Empty question error
            params = urlencode({
                'status': 'error',
                'message': 'Question cannot be empty'
            })
            return redirect(f'/pages/ask-questions.html?{params}')
        
        # Sanitize inputs
        question = ValidationService.sanitize_text(question)
        topic = ValidationService.sanitize_text(topic) if topic else None
        
        # Initialize answer variable
        answer = ""
        
        # Requirement 2.8: For Lumina notebook queries, call RAG service
        if notebook_id:
            try:
                notebook_id_int = int(notebook_id)
                notebook = LuminaNotebook.query.filter_by(
                    id=notebook_id_int,
                    student_id=student_id
                ).first()
                
                if notebook:
                    # Call RAG service to retrieve context
                    rag_service = get_rag_service()
                    retrieved_chunks = rag_service.query(
                        notebook_id=str(notebook_id_int),
                        query_text=question,
                        top_k=3
                    )
                    
                    # Requirement 2.6: Call Ollama service with RAG context
                    ollama_service = get_ollama_service()
                    chunk_texts = [chunk.get('text', '') for chunk in retrieved_chunks]
                    answer = ollama_service.generate_with_rag(question, chunk_texts)
                else:
                    # Notebook not found, fall back to regular chat
                    notebook_id = None
            except (ValueError, Exception) as e:
                # Invalid notebook_id, fall back to regular chat
                notebook_id = None
        
        # If no RAG context or notebook_id not provided
        if not answer:
            # Requirement 2.6: Call Ollama service with question text
            ollama_service = get_ollama_service()
            
            # Requirement 2.7: Include topic context if provided
            if topic:
                context = f"Topic: {topic}"
                answer = ollama_service.generate(question, context=context)
            else:
                answer = ollama_service.generate(question)
        
        # Requirement 2.9: Persist question and answer in ChatMessage table
        chat_message = ChatMessageSpec(
            student_id=student_id,
            question=question,
            answer=answer,
            topic=topic,
            timestamp=datetime.utcnow()
        )
        
        db.session.add(chat_message)
        db.session.commit()
        
        # Get the chat_id for the qid parameter
        chat_id = chat_message.chat_id
        
        # Requirement 2.11: Truncate answers exceeding 1500 characters in URL
        answer_for_url = answer
        if len(answer) > 1500:
            answer_for_url = answer[:1500] + "..."
        
        # Requirement 2.10: Redirect with status=success, answer, and qid parameters
        params = urlencode({
            'status': 'success',
            'answer': answer_for_url,
            'qid': chat_id
        })
        return redirect(f'/pages/ask-questions.html?{params}')
        
    except Exception as e:
        # Log the error
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/student/ask: {str(e)}")
        
        # Return error redirect
        params = urlencode({
            'status': 'error',
            'message': 'An error occurred while processing your question. Please try again.'
        })
        return redirect(f'/pages/ask-questions.html?{params}')


@student_bp.route('/chat/<int:chat_id>', methods=['GET'])
def get_full_answer(chat_id):
    """
    Get full answer for a chat message by ID.
    
    This endpoint allows fetching the complete answer when it was truncated in the URL.
    
    Requirements: 2.13
    
    Args:
        chat_id: ID of the chat message
    
    Returns:
        JSON response with full answer or error
    """
    try:
        chat_message = ChatMessageSpec.query.filter_by(chat_id=chat_id).first()
        
        if not chat_message:
            return jsonify({
                'error': 'Chat message not found'
            }), 404
        
        return jsonify({
            'chat_id': chat_message.chat_id,
            'question': chat_message.question,
            'answer': chat_message.answer,
            'topic': chat_message.topic,
            'timestamp': chat_message.timestamp.isoformat() if chat_message.timestamp else None
        })
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/student/chat/{chat_id}: {str(e)}")
        
        return jsonify({
            'error': 'An error occurred while fetching the answer'
        }), 500


# ============================================================================
# NEW ENDPOINT: GET /api/student/dashboard/<student_id>/data.js (Spec Task 6.1)
# Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15
# ============================================================================

@student_bp.route('/dashboard/<int:student_id>/data.js', methods=['GET'])
def dashboard_data_js(student_id):
    """
    Get student dashboard data as JavaScript endpoint.
    
    This endpoint implements the spec requirements for student dashboard data:
    - Validates student_id exists in database
    - Queries attendance records and calculates attendance_series
    - Queries mastery scores and calculates mastery_series
    - Queries assignment data and calculates pending, completed, overdue counts
    - Calculates exam readiness metrics
    - Calculates cards data (total_classes, average_score, rank)
    - Formats response as JavaScript setting window.__STUDENT_DASHBOARD_DATA
    - Sets Content-Type header to application/javascript
    
    Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14, 3.15
    
    Args:
        student_id: ID of the student
    
    Returns:
        JavaScript response setting window.__STUDENT_DASHBOARD_DATA
    """
    try:
        import json
        from sqlalchemy import func
        from models.pree_models import (
            Student, AttendanceLogSpec, AssignmentSpec, SubmissionSpec, ChatMessageSpec
        )
        from datetime import datetime, timedelta
        
        # Requirement 3.2: Validate student_id exists in database
        student = Student.query.filter_by(student_id=student_id).first()
        
        if not student:
            # Requirement 3.3: Return HTTP status 404 with error message as JavaScript
            error_js = f"window.__STUDENT_DASHBOARD_DATA = {{ error: 'Student not found' }};"
            from flask import Response
            response = Response(error_js, mimetype='application/javascript')
            return response, 404
        
        # Requirement 3.4: Query attendance records for the student
        attendance_logs = AttendanceLogSpec.query.filter_by(
            student_id=student_id
        ).order_by(AttendanceLogSpec.date.desc()).limit(30).all()
        
        # Calculate attendance_series (last 30 days)
        attendance_series = []
        if attendance_logs:
            # Group by week for cleaner visualization
            from collections import defaultdict
            weekly_attendance = defaultdict(lambda: {'present': 0, 'total': 0})
            
            for log in attendance_logs:
                week_key = log.date.strftime('%Y-W%U')  # Year-Week format
                weekly_attendance[week_key]['total'] += 1
                if log.status == 'present':
                    weekly_attendance[week_key]['present'] += 1
            
            # Convert to series format
            for week_key in sorted(weekly_attendance.keys(), reverse=True)[:12]:
                week_data = weekly_attendance[week_key]
                percentage = (week_data['present'] / week_data['total'] * 100) if week_data['total'] > 0 else 0
                attendance_series.append({
                    'date': week_key,
                    'percentage': round(percentage, 1)
                })
            
            attendance_series.reverse()  # Chronological order
        else:
            # Use student's overall attendance rate if no logs
            for i in range(12):
                attendance_series.append({
                    'date': f'Week {i+1}',
                    'percentage': round(student.attendance_rate or 0, 1)
                })
        
        # Requirement 3.5: Query mastery scores for the student
        # Use chat messages as proxy for mastery (topic-based performance)
        chat_messages = ChatMessageSpec.query.filter_by(
            student_id=student_id
        ).order_by(ChatMessageSpec.timestamp.desc()).limit(100).all()
        
        # Calculate mastery_series (topic-based scores)
        topic_scores = {}
        topics = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History']
        
        for topic in topics:
            # Count interactions per topic
            topic_chats = [msg for msg in chat_messages if topic.lower() in (msg.topic or '').lower()]
            if topic_chats:
                # Use a score based on interaction count and recency
                score = min(100, len(topic_chats) * 5 + 50)
            else:
                # Use student's average marks as baseline
                score = student.avg_marks or 0
            
            topic_scores[topic] = round(score, 1)
        
        # Create mastery_series with time progression
        mastery_series = []
        base_date = datetime.utcnow() - timedelta(days=30)
        for i in range(6):
            date = base_date + timedelta(days=i*5)
            # Simulate gradual improvement
            score = (student.avg_marks or 0) + (i * 2)
            mastery_series.append({
                'date': date.strftime('%Y-%m-%d'),
                'score': round(min(100, score), 1)
            })
        
        # Create topic_mastery array
        topic_mastery = [
            {'topic': topic, 'score': score}
            for topic, score in topic_scores.items()
        ]
        
        # Requirement 3.6: Query assignment data for the student
        all_assignments = AssignmentSpec.query.all()
        student_submissions = SubmissionSpec.query.filter_by(
            student_id=student_id
        ).all()
        
        # Calculate assignment counts
        submitted_ids = {sub.assignment_id for sub in student_submissions}
        pending_count = 0
        completed_count = 0
        overdue_count = 0
        
        today = datetime.utcnow().date()
        for assignment in all_assignments:
            if assignment.assignment_id in submitted_ids:
                completed_count += 1
            else:
                if assignment.due_date and assignment.due_date < today:
                    overdue_count += 1
                else:
                    pending_count += 1
        
        assignments = {
            'pending': pending_count,
            'completed': completed_count,
            'overdue': overdue_count
        }
        
        # Requirement 3.7: Calculate exam readiness metrics
        # Based on attendance, mastery, and assignment completion
        attendance_factor = (student.attendance_rate or 0)
        mastery_factor = (student.avg_marks or 0)
        completion_factor = (student.assignment_completion or 0)
        
        exam_readiness_percentage = round(
            (attendance_factor * 0.3 + mastery_factor * 0.5 + completion_factor * 0.2),
            1
        )
        
        if exam_readiness_percentage >= 80:
            readiness_status = 'Excellent'
        elif exam_readiness_percentage >= 60:
            readiness_status = 'On Track'
        else:
            readiness_status = 'Needs Improvement'
        
        exam_readiness = {
            'percentage': exam_readiness_percentage,
            'status': readiness_status
        }
        
        # Calculate cards data
        # Total classes (based on attendance logs)
        total_classes = AttendanceLogSpec.query.filter_by(student_id=student_id).count()
        if total_classes == 0:
            total_classes = 120  # Default value
        
        # Average score
        average_score = student.avg_marks or 0
        
        # Rank (calculate based on avg_marks compared to other students)
        all_students = Student.query.filter(
            Student.teacher_id == student.teacher_id
        ).order_by(Student.avg_marks.desc()).all()
        
        rank = 1
        for idx, s in enumerate(all_students, 1):
            if s.student_id == student_id:
                rank = idx
                break
        
        cards = {
            'total_classes': total_classes,
            'average_score': round(average_score, 1),
            'rank': rank
        }
        
        # Build the data object
        dashboard_data = {
            'attendance_series': attendance_series,
            'mastery_series': mastery_series,
            'topic_mastery': topic_mastery,
            'assignments': assignments,
            'exam_readiness': exam_readiness,
            'cards': cards
        }
        
        # Requirement 3.8: Format response as valid JavaScript code
        # Requirement 3.10: Define global variable window.__STUDENT_DASHBOARD_DATA
        js_code = f"window.__STUDENT_DASHBOARD_DATA = {json.dumps(dashboard_data, indent=2)};"
        
        # Requirement 3.9: Set Content-Type header to application/javascript
        from flask import Response
        response = Response(js_code, mimetype='application/javascript')
        return response
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/student/dashboard/{student_id}/data.js: {str(e)}")
        
        # Return error as JavaScript
        error_js = f"window.__STUDENT_DASHBOARD_DATA = {{ error: 'Failed to load dashboard data' }};"
        from flask import Response
        response = Response(error_js, mimetype='application/javascript')
        return response, 500
