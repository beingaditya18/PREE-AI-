"""
Teacher routes for dashboard and AI assistant functionality.

Requirements: 3.1, 3.2, 3.3, 3.4
"""

from flask import Blueprint, request, redirect, session, flash, jsonify
from urllib.parse import urlencode
from datetime import datetime, timedelta
from sqlalchemy import func
from models.user_models import User, TeacherProfile, StudentProfile
from models.chat_models import ChatMessage
from models.engagement_models import Assignment, Submission, IntegrityAlert, EngagementLog
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models import db
from services.ollama_service import get_ollama_service
from routes.auth_routes import login_required, role_required
from utils.validation import FormValidator, ValidationError, handle_validation_error

# Create teacher blueprint
teacher_bp = Blueprint('teacher', __name__, url_prefix='/teacher')


@teacher_bp.route('/<int:teacher_id>/dashboard', methods=['GET'])
@login_required
def dashboard(teacher_id):
    """
    Redirect to teacher dashboard page.
    
    Requirement 3.1: Teacher accesses dashboard interface
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        Redirect to frontend dashboard page
    """
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only view your own dashboard.'})
        return redirect(f'/pages/teacher-dashboard.html?teacher_id={session.get("user_id")}&{params}')
    
    # Get user and profile
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for teachers only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Get teacher profile
    profile = TeacherProfile.query.filter_by(user_id=teacher_id).first()
    
    if not profile:
        # Create default profile if it doesn't exist
        profile = TeacherProfile(user_id=teacher_id)
        db.session.add(profile)
        db.session.commit()
    
    # Redirect to frontend with teacher_id
    params = urlencode({'status': 'success', 'teacher_id': teacher_id})
    return redirect(f'/pages/teacher-dashboard.html?{params}')


@teacher_bp.route('/api/dashboard/<int:teacher_id>', methods=['GET'])
@login_required
def api_dashboard(teacher_id):
    """
    Get teacher dashboard data as JSON.
    
    Requirements:
        5.1: Teacher navigates to dashboard and fetches data
        5.2: Backend queries database for class-wide metrics
        5.3: Render Chart.js graphs with real data
        5.4: Display list of students with performance metrics
        5.5: Show intervention recommendations from Beacon
        5.6: Display assignment submission statistics
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        JSON response with dashboard data
    """
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        return jsonify({'error': 'Access denied'}), 403
    
    # Get user and profile
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        return jsonify({'error': 'Access denied. This endpoint is for teachers only.'}), 403
    
    # Get teacher profile
    profile = TeacherProfile.query.filter_by(user_id=teacher_id).first()
    
    if not profile:
        # Create default profile if it doesn't exist
        profile = TeacherProfile(user_id=teacher_id)
        db.session.add(profile)
        db.session.commit()
    
    # Get all students for this teacher's class
    # For now, get all students (in production, filter by class/teacher assignment)
    students = StudentProfile.query.all()
    
    # Calculate class metrics
    total_students = len(students)
    
    # Calculate average mastery (based on avg_marks)
    avg_mastery = 0
    if total_students > 0:
        avg_mastery = sum(s.avg_marks for s in students) / total_students
    
    # Get at-risk students (those with recent high risk scores)
    at_risk_students = []
    for student in students:
        latest_report = BeaconRiskReport.query.filter_by(
            student_id=student.id
        ).order_by(BeaconRiskReport.generated_at.desc()).first()
        
        if latest_report and latest_report.risk_score > 70:
            at_risk_students.append({
                'student_id': student.user_id,
                'name': student.user.username,
                'risk_score': latest_report.risk_score,
                'risk_level': latest_report.risk_level
            })
    
    # Get integrity flags count
    integrity_flags = IntegrityAlert.query.filter(
        IntegrityAlert.student_id.in_([s.id for s in students]),
        IntegrityAlert.resolved == False
    ).count()
    
    # Get assignment statistics
    assignments = Assignment.query.filter_by(teacher_id=profile.id).all()
    total_assignments = len(assignments)
    
    # Calculate submission statistics
    pending_submissions = 0
    completed_submissions = 0
    for assignment in assignments:
        submissions = Submission.query.filter_by(assignment_id=assignment.id).all()
        completed_submissions += len(submissions)
        pending_submissions += (total_students - len(submissions))
    
    # Build student list with performance data
    student_list = []
    for student in students:
        # Get latest risk report
        latest_report = BeaconRiskReport.query.filter_by(
            student_id=student.id
        ).order_by(BeaconRiskReport.generated_at.desc()).first()
        
        risk_score = latest_report.risk_score if latest_report else 0
        risk_level = latest_report.risk_level if latest_report else 'low'
        
        # Calculate engagement (based on recent activity)
        recent_engagement = EngagementLog.query.filter(
            EngagementLog.student_id == student.id,
            EngagementLog.timestamp >= datetime.utcnow() - timedelta(days=7)
        ).count()
        
        # Normalize engagement to percentage (assume 20 activities per week is 100%)
        engagement_pct = min(100, (recent_engagement / 20) * 100)
        
        # Get last active time
        last_activity = EngagementLog.query.filter_by(
            student_id=student.id
        ).order_by(EngagementLog.timestamp.desc()).first()
        
        last_active = 'Never'
        if last_activity:
            delta = datetime.utcnow() - last_activity.timestamp
            if delta.days > 0:
                last_active = f'{delta.days} day{"s" if delta.days > 1 else ""} ago'
            elif delta.seconds >= 3600:
                hours = delta.seconds // 3600
                last_active = f'{hours} hour{"s" if hours > 1 else ""} ago'
            else:
                minutes = delta.seconds // 60
                last_active = f'{minutes} minute{"s" if minutes > 1 else ""} ago'
        
        student_list.append({
            'id': student.user_id,
            'name': student.user.username,
            'email': student.user.email,
            'avatar': f'https://ui-avatars.com/api/?name={student.user.username}&background=random',
            'masteryLevel': round(student.avg_marks, 1),
            'riskScore': round(risk_score, 1),
            'riskLevel': risk_level,
            'engagement': round(engagement_pct, 1),
            'lastActive': last_active,
            'attendanceRate': round(student.attendance_rate * 100, 1),
            'assignmentCompletion': round(student.assignment_completion * 100, 1),
            'integrityFlags': student.integrity_flags
        })
    
    # Get mastery distribution for chart
    mastery_distribution = {
        'labels': ['0-20%', '21-40%', '41-60%', '61-80%', '81-100%'],
        'data': [0, 0, 0, 0, 0]
    }
    
    for student in students:
        mastery = student.avg_marks
        if mastery <= 20:
            mastery_distribution['data'][0] += 1
        elif mastery <= 40:
            mastery_distribution['data'][1] += 1
        elif mastery <= 60:
            mastery_distribution['data'][2] += 1
        elif mastery <= 80:
            mastery_distribution['data'][3] += 1
        else:
            mastery_distribution['data'][4] += 1
    
    # Get recent alerts
    recent_alerts = []
    alerts = IntegrityAlert.query.filter(
        IntegrityAlert.student_id.in_([s.id for s in students]),
        IntegrityAlert.resolved == False
    ).order_by(IntegrityAlert.created_at.desc()).limit(5).all()
    
    for alert in alerts:
        student = StudentProfile.query.get(alert.student_id)
        delta = datetime.utcnow() - alert.created_at
        
        time_ago = 'Just now'
        if delta.days > 0:
            time_ago = f'{delta.days} day{"s" if delta.days > 1 else ""} ago'
        elif delta.seconds >= 3600:
            hours = delta.seconds // 3600
            time_ago = f'{hours} hour{"s" if hours > 1 else ""} ago'
        else:
            minutes = delta.seconds // 60
            time_ago = f'{minutes} minute{"s" if minutes > 1 else ""} ago'
        
        recent_alerts.append({
            'id': alert.id,
            'type': alert.alert_type,
            'student': student.user.username,
            'message': alert.description or f'{alert.alert_type} detected',
            'severity': alert.severity,
            'time': time_ago
        })
    
    # Get intervention recommendations (high-risk students)
    interventions = []
    for student_data in at_risk_students[:5]:  # Top 5 high-risk students
        interventions.append({
            'student_id': student_data['student_id'],
            'student_name': student_data['name'],
            'risk_score': student_data['risk_score'],
            'risk_level': student_data['risk_level'],
            'recommendation': _get_intervention_recommendation(student_data['risk_score'])
        })
    
    # Build response
    response_data = {
        'teacher_id': teacher_id,
        'teacher_name': user.username,
        'overview': {
            'totalStudents': total_students,
            'avgMastery': round(avg_mastery, 1),
            'atRiskCount': len(at_risk_students),
            'integrityFlags': integrity_flags
        },
        'assignments': {
            'total': total_assignments,
            'pendingSubmissions': pending_submissions,
            'completedSubmissions': completed_submissions
        },
        'students': student_list,
        'masteryDistribution': mastery_distribution,
        'recentAlerts': recent_alerts,
        'interventions': interventions,
        'atRiskStudents': at_risk_students
    }
    
    return jsonify(response_data), 200


def _get_intervention_recommendation(risk_score):
    """
    Get intervention recommendation based on risk score.
    
    Args:
        risk_score: Risk score (0-100)
    
    Returns:
        Intervention recommendation string
    """
    if risk_score >= 90:
        return 'Immediate intervention required. Schedule parent meeting and counselor session.'
    elif risk_score >= 80:
        return 'High priority. Arrange one-on-one meeting and create support plan.'
    elif risk_score >= 70:
        return 'Monitor closely. Provide additional academic support and check-ins.'
    else:
        return 'Low risk. Continue regular monitoring.'


@teacher_bp.route('/<int:teacher_id>/assistant', methods=['GET'])
@login_required
def assistant(teacher_id):
    """
    Redirect to AI assistant interface for teacher queries.
    
    Requirement 3.1: Teacher accesses AI assistant interface
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        Redirect to frontend assistant page
    """
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only access your own assistant.'})
        return redirect(f'/pages/teacher-assistant.html?teacher_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for teachers only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Redirect to frontend assistant page
    params = urlencode({'status': 'success', 'teacher_id': teacher_id})
    return redirect(f'/pages/teacher-assistant.html?{params}')


@teacher_bp.route('/<int:teacher_id>/assistant', methods=['POST'])
@login_required
def assistant_post(teacher_id):
    """
    Process teacher query and generate AI assistant response.
    
    Requirements:
        3.2: Generate responses for class summaries, assignment generation, 
             intervention plans, parent message drafts
        3.3: Store teacher assistant interactions in database
        3.4: Render responses with appropriate formatting
        12.5: Server-side form validation
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        Redirect to assistant interface with new response
    """
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only submit queries from your own account.'})
        return redirect(f'/pages/teacher-assistant.html?teacher_id={session.get("user_id")}&{params}')
    
    # Get user
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for teachers only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Validate form input
    try:
        validated_data = FormValidator.validate_chat_form(request.form)
        query = validated_data['question']
        query_type = validated_data.get('query_type', 'general')
    except ValidationError as e:
        error_msg, error_type = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/teacher-assistant.html?teacher_id={teacher_id}&{params}')
    
    # Create chat message record (before getting response)
    # Requirement 3.3: Store teacher interactions in database
    chat_message = ChatMessage(
        user_id=teacher_id,
        message=query,
        context_type='teacher_assistant',
        timestamp=datetime.utcnow()
    )
    
    try:
        # Get Ollama service
        ollama_service = get_ollama_service()
        
        # Format prompt based on query type
        # Requirement 3.2: Support different query types
        formatted_prompt = _format_teacher_assistant_prompt(query, query_type)
        
        # Generate response
        result = ollama_service.generate_response(
            prompt=formatted_prompt,
            context_type='teacher_assistant'
        )
        
        if result['success']:
            # Store response and confidence score
            chat_message.response = result['response']
            chat_message.confidence_score = result['confidence_score']
        else:
            # Handle error gracefully
            chat_message.response = "I apologize, but I'm currently unable to generate a response. Please try again later."
            chat_message.confidence_score = 0.0
            flash(f"AI service error: {result.get('error', 'Unknown error')}", 'warning')
    
    except Exception as e:
        # Catch any unexpected errors
        chat_message.response = "I apologize, but an error occurred while processing your query. Please try again."
        chat_message.confidence_score = 0.0
        flash(f"An error occurred: {str(e)}", 'error')
    
    # Save to database
    # Requirement 3.3: Store all interactions with timestamps
    try:
        db.session.add(chat_message)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        flash(f"Error saving message: {str(e)}", 'error')
    
    # Redirect back to assistant interface with response in query parameters
    params = urlencode({
        'status': 'success',
        'query': query,
        'response': chat_message.response,
        'confidence_score': chat_message.confidence_score
    })
    return redirect(f'/pages/teacher-assistant.html?teacher_id={teacher_id}&{params}')


def _format_teacher_assistant_prompt(query: str, query_type: str) -> str:
    """
    Format prompt for teacher assistant based on query type.
    
    Supports different query types:
    - class_summary: Analyze class performance and identify weaknesses
    - assignment_generation: Generate assignment ideas and rubrics
    - intervention_plan: Create intervention strategies for at-risk students
    - parent_message: Draft parent communication messages
    - general: General teaching assistance
    
    Args:
        query: Teacher's query
        query_type: Type of query
    
    Returns:
        Formatted prompt with appropriate instructions
    
    Requirement 3.2: Generate responses for different query types
    """
    # Base system instructions for all teacher queries
    base_instructions = """You are an AI assistant helping teachers with classroom management and instruction.
You provide professional, actionable advice based on educational best practices."""
    
    # Type-specific instructions
    type_instructions = {
        'class_summary': """
Focus on:
- Identifying patterns in student performance
- Highlighting areas where the class struggles
- Suggesting targeted teaching strategies
- Providing data-driven insights""",
        
        'assignment_generation': """
Focus on:
- Creating engaging, age-appropriate assignments
- Aligning with learning objectives
- Including clear rubrics and assessment criteria
- Suggesting differentiation strategies
- Providing example questions or prompts""",
        
        'intervention_plan': """
Focus on:
- Evidence-based intervention strategies
- Specific, actionable steps
- Timeline and milestones
- Resources and support needed
- Ways to monitor progress""",
        
        'parent_message': """
Focus on:
- Professional, empathetic tone
- Clear, specific information
- Constructive framing
- Actionable next steps
- Encouraging partnership between home and school""",
        
        'general': """
Focus on:
- Practical, actionable advice
- Evidence-based teaching strategies
- Classroom management techniques
- Student engagement methods"""
    }
    
    # Get instructions for the query type (default to general)
    specific_instructions = type_instructions.get(query_type, type_instructions['general'])
    
    # Build the complete prompt
    formatted_prompt = f"""{base_instructions}

{specific_instructions}

Teacher Query: {query}

Your Response:"""
    
    return formatted_prompt


@teacher_bp.route('/api/dashboard/<int:teacher_id>/data.js', methods=['GET'])
def dashboard_data_js(teacher_id):
    """
    Get teacher dashboard data as JavaScript endpoint.
    
    This endpoint implements the spec requirements for teacher dashboard data:
    - Validates teacher_id exists in database
    - Queries all students assigned to the teacher
    - Calculates aggregate class performance metrics
    - Identifies at-risk students using Beacon risk scores
    - Formats response as JavaScript setting window.__TEACHER_DASHBOARD_DATA
    - Sets Content-Type header to application/javascript
    
    Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11, 4.12, 4.13, 4.14
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        JavaScript response setting window.__TEACHER_DASHBOARD_DATA
    """
    try:
        import json
        from flask import Response
        from models.pree_models import Teacher, Student
        
        # Requirement 4.2: Validate teacher_id exists in database
        teacher = Teacher.query.filter_by(teacher_id=teacher_id).first()
        
        if not teacher:
            # Requirement 4.3: Return HTTP status 404 with error message
            return jsonify({
                'error': 'Teacher not found'
            }), 404
        
        # Requirement 4.4: Query all students assigned to the teacher
        students = Student.query.filter_by(teacher_id=teacher_id).all()
        
        # Requirement 4.5: Calculate aggregate class performance metrics
        student_count = len(students)
        
        if student_count == 0:
            # No students assigned - return empty data
            dashboard_data = {
                'student_count': 0,
                'class_average': 0,
                'at_risk_count': 0,
                'risk_distribution': [
                    {'level': 'low', 'count': 0},
                    {'level': 'medium', 'count': 0},
                    {'level': 'high', 'count': 0}
                ],
                'interventions': []
            }
        else:
            # Calculate class average from student avg_marks
            total_marks = sum(student.avg_marks or 0 for student in students)
            class_average = total_marks / student_count if student_count > 0 else 0
            
            # Requirement 4.6: Identify at-risk students using Beacon risk scores
            # For now, use placeholder risk score calculation based on student metrics
            # (Beacon ML service will be implemented in later tasks)
            
            at_risk_students = []
            low_risk_count = 0
            medium_risk_count = 0
            high_risk_count = 0
            
            for student in students:
                # Calculate placeholder risk score based on performance metrics
                # Risk factors: low attendance, low marks, low completion
                attendance_factor = (100 - (student.attendance_rate or 0)) * 0.3
                marks_factor = (100 - (student.avg_marks or 0)) * 0.5
                completion_factor = (100 - (student.assignment_completion or 0)) * 0.2
                
                risk_score = attendance_factor + marks_factor + completion_factor
                
                # Categorize risk level
                if risk_score >= 40:  # High risk
                    high_risk_count += 1
                    at_risk_students.append({
                        'student_id': student.student_id,
                        'student_name': student.name,
                        'risk_score': round(risk_score, 1),
                        'status': 'pending'
                    })
                elif risk_score >= 20:  # Medium risk
                    medium_risk_count += 1
                else:  # Low risk
                    low_risk_count += 1
            
            at_risk_count = high_risk_count
            
            # Requirement 4.13: Create risk_distribution array with risk level counts
            risk_distribution = [
                {'level': 'low', 'count': low_risk_count},
                {'level': 'medium', 'count': medium_risk_count},
                {'level': 'high', 'count': high_risk_count}
            ]
            
            # Requirement 4.14: Create interventions array with pending intervention records
            # Sort by risk score descending and take top 10
            interventions = sorted(at_risk_students, key=lambda x: x['risk_score'], reverse=True)[:10]
            
            # Build the data object
            # Requirement 4.10: student_count field
            # Requirement 4.11: class_average field
            # Requirement 4.12: at_risk_count field
            dashboard_data = {
                'student_count': student_count,
                'class_average': round(class_average, 1),
                'at_risk_count': at_risk_count,
                'risk_distribution': risk_distribution,
                'interventions': interventions
            }
        
        # Requirement 4.7: Format response as valid JavaScript code
        # Requirement 4.9: Define global variable window.__TEACHER_DASHBOARD_DATA
        js_code = f"window.__TEACHER_DASHBOARD_DATA = {json.dumps(dashboard_data, indent=2)};"
        
        # Requirement 4.8: Set Content-Type header to application/javascript
        response = Response(js_code, mimetype='application/javascript')
        return response
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/teacher/dashboard/{teacher_id}/data.js: {str(e)}")
        
        # Return error as JavaScript
        error_js = f"window.__TEACHER_DASHBOARD_DATA = {{ error: 'Failed to load teacher dashboard data' }};"
        response = Response(error_js, mimetype='application/javascript')
        return response, 500
