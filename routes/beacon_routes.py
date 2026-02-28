"""
Beacon routes for dropout risk analytics and SHAP explanations.

Requirements: 5.1, 5.3, 5.4, 5.5, 5.6, 5.7
"""

from flask import Blueprint, request, redirect, session, flash
from urllib.parse import urlencode
import json
from datetime import datetime
import numpy as np
from models.user_models import User, StudentProfile, TeacherProfile
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models import db
from routes.auth_routes import login_required

# Create beacon blueprint
beacon_bp = Blueprint('beacon', __name__, url_prefix='/api/beacon')


# Lazy import for ML services to avoid loading TensorFlow on app startup
def _get_beacon_service():
    """Lazy import of beacon service to avoid loading ML libraries on startup."""
    from services.beacon_ml_service import get_beacon_service
    return get_beacon_service()


def _get_shap_service():
    """Lazy import of SHAP service to avoid loading TensorFlow on startup."""
    from services.shap_service import get_shap_service
    return get_shap_service()


@beacon_bp.route('/teacher/<int:teacher_id>/dashboard', methods=['GET'])
@login_required
def teacher_dashboard(teacher_id):
    """
    Redirect to risk overview page for all students in teacher's classes.
    
    Requirement 5.1: Display risk scores for all students in teacher's classes
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        Redirect to frontend dashboard page
    """
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only view your own dashboard.'})
        return redirect(f'/pages/beacon-dashboard.html?teacher_id={session.get("user_id")}&{params}')
    
    # Get user and profile
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        params = urlencode({'status': 'error', 'message': 'Access denied. This page is for teachers only.'})
        return redirect(f'/pages/login.html?{params}')
    
    # Redirect to frontend with teacher_id
    params = urlencode({'status': 'success', 'teacher_id': teacher_id})
    return redirect(f'/pages/beacon-dashboard.html?{params}')


@beacon_bp.route('/student/<int:student_id>/report', methods=['GET'])
@login_required
def student_report(student_id):
    """
    Redirect to individual student risk report page with SHAP explanations.
    
    Requirements:
        5.3: Display Risk_Score (0-100) and risk_level
        5.4: Compute SHAP values for each student's features
        5.5: Display top 5 SHAP_Driver values
        5.6: Store SHAP values in database for historical tracking
        5.7: Render SHAP explanations as HTML tables with directional indicators
    
    Args:
        student_id: ID of the student (StudentProfile ID)
    
    Returns:
        Redirect to frontend report page
    """
    # Get student profile
    student = StudentProfile.query.get_or_404(student_id)
    student_user = User.query.get_or_404(student.user_id)
    
    # Check access permissions
    # Teachers can view any student, students can only view their own
    logged_in_user_id = session.get('user_id')
    logged_in_user = User.query.get(logged_in_user_id)
    
    if logged_in_user.role == 'student' and logged_in_user_id != student.user_id:
        params = urlencode({'status': 'error', 'message': 'Access denied. You can only view your own report.'})
        return redirect(f'/pages/beacon-student-profile.html?student_id={logged_in_user_id}&{params}')
    
    # Redirect to frontend with student_id
    params = urlencode({'status': 'success', 'student_id': student_id})
    return redirect(f'/pages/beacon-student-profile.html?{params}')


@beacon_bp.route('/student/<int:student_id>/data', methods=['GET'])
@login_required
def student_data(student_id):
    """
    Return JSON data for student risk report including SHAP drivers and trends.
    
    Requirements:
        5.3: Display Risk_Score (0-100) and risk_level
        5.4: Compute SHAP values for each student's features
        5.5: Display top 5 SHAP_Driver values
        7.1, 7.2, 7.3, 7.4, 7.5, 7.7: Beacon student risk report integration
    
    Args:
        student_id: ID of the student (StudentProfile ID)
    
    Returns:
        JSON response with risk data, SHAP drivers, and trends
    """
    from flask import jsonify
    
    # Get student profile
    student = StudentProfile.query.get_or_404(student_id)
    student_user = User.query.get_or_404(student.user_id)
    
    # Check access permissions
    logged_in_user_id = session.get('user_id')
    logged_in_user = User.query.get(logged_in_user_id)
    
    if logged_in_user.role == 'student' and logged_in_user_id != student.user_id:
        return jsonify({'error': 'Access denied'}), 403
    
    try:
        # Get or generate risk report
        beacon_service = _get_beacon_service()
        
        # Get most recent risk report or generate new one
        latest_report = BeaconRiskReport.query.filter_by(
            student_id=student_id
        ).order_by(BeaconRiskReport.generated_at.desc()).first()
        
        if not latest_report:
            # Generate new risk prediction
            student_features = {
                'attendance_rate': student.attendance_rate or 0.85,
                'assignment_completion': student.assignment_completion or 0.80,
                'avg_marks': student.avg_marks or 75.0,
                'safe_room_engagement': student.safe_room_engagement or 25,
                'mindshield_alerts': student.mindshield_alerts or 2,
                'streak_days': student.streak_days or 15,
                'integrity_flags': student.integrity_flags or 0
            }
            
            # Predict risk
            result = beacon_service.predict_risk(student_features)
            risk_score = result['risk_score']
            risk_level = result['risk_level']
            
            # Create new report
            latest_report = BeaconRiskReport(
                student_id=student_id,
                risk_score=float(risk_score),
                risk_level=risk_level,
                generated_at=datetime.utcnow()
            )
            db.session.add(latest_report)
            db.session.commit()
            
            # Compute and store SHAP drivers
            _compute_and_store_shap_drivers(latest_report.id, student_features, beacon_service)
        
        # Get SHAP drivers for this report
        shap_drivers = BeaconShapDriver.query.filter_by(
            report_id=latest_report.id
        ).order_by(BeaconShapDriver.rank).all()
        
        # Get historical risk reports for trend
        historical_reports = BeaconRiskReport.query.filter_by(
            student_id=student_id
        ).order_by(BeaconRiskReport.generated_at.desc()).limit(10).all()
        
        # Format response
        response_data = {
            'student_id': student_id,
            'student_name': student_user.username,  # Use username as display name
            'risk_score': latest_report.risk_score,
            'risk_level': latest_report.risk_level,
            'timestamp': latest_report.generated_at.isoformat(),
            'shap_drivers': [
                {
                    'feature_name': driver.feature_name,
                    'feature_value': driver.feature_value,
                    'shap_value': driver.shap_value,
                    'impact_direction': driver.impact_direction,
                    'rank': driver.rank,
                    'display_text': _format_driver_display(driver)
                }
                for driver in shap_drivers
            ],
            'trend': [
                {
                    'date': report.generated_at.isoformat(),
                    'risk_score': report.risk_score,
                    'risk_level': report.risk_level
                }
                for report in reversed(historical_reports)
            ],
            'student_metrics': {
                'attendance': student.attendance_rate or 0.85,
                'mastery': student.avg_marks or 75.0,
                'assignments_completed': int((student.assignment_completion or 0.80) * 100),
                'assignments_total': 100,
                'grade': 10  # Default grade, would need to be added to model
            }
        }
        
        return jsonify(response_data), 200
        
    except Exception as e:
        print(f"Error generating student risk data: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to generate risk report'}), 500


def _compute_and_store_shap_drivers(report_id, student_features, beacon_service):
    """
    Compute SHAP values and store top 5 drivers in database.
    
    Requirements:
        5.4: Compute SHAP values for each student's features
        5.5: Store top 5 SHAP_Driver values
        5.6: Store SHAP values in database for historical tracking
        17.5: Add error logging to all service methods
    
    Args:
        report_id: ID of the BeaconRiskReport
        student_features: Dictionary of student feature values
        beacon_service: BeaconMLService instance
    """
    try:
        # Get SHAP service
        shap_service = _get_shap_service()
        
        # Initialize explainer if not already done
        if shap_service.explainer is None:
            # Generate background data for SHAP
            X_train, _, _, _ = beacon_service.generate_training_data(n_samples=100)
            shap_service.initialize_explainer(beacon_service.model, X_train)
        
        # Prepare normalized features for SHAP (same as prediction)
        features_array = np.array([[
            student_features.get('attendance_rate', 0.0),
            student_features.get('assignment_completion', 0.0),
            student_features.get('avg_marks', 0.0) / 100,
            student_features.get('safe_room_engagement', 0) / 50,
            student_features.get('mindshield_alerts', 0) / 20,
            student_features.get('streak_days', 0) / 100,
            student_features.get('integrity_flags', 0) / 10
        ]])
        
        # Compute SHAP values - Requirement 5.4
        shap_values_dict = shap_service.compute_shap_values(features_array)
        
        # Get top 5 drivers - Requirement 5.5
        top_drivers = shap_service.get_top_drivers(shap_values_dict, student_features, n=5)
        
        # Store drivers in database - Requirement 5.6
        for driver in top_drivers:
            shap_driver = BeaconShapDriver(
                report_id=report_id,
                feature_name=driver['feature_name'],
                feature_value=driver['feature_value'],
                shap_value=driver['shap_value'],
                impact_direction=driver['impact_direction'],
                rank=driver['rank']
            )
            db.session.add(shap_driver)
        
        db.session.commit()
        
    except Exception as e:
        # Log error but don't fail the entire report generation
        # Requirement 17.5: Add error logging to all service methods
        print(f"Error computing SHAP drivers for report {report_id}: {str(e)}")
        db.session.rollback()
        # Continue without SHAP drivers - the risk score is still valid


def _format_driver_display(driver):
    """
    Format SHAP driver for human-readable display.
    
    Requirement 5.7: Render SHAP explanations with directional indicators
    
    Args:
        driver: BeaconShapDriver model instance
    
    Returns:
        str: Formatted display text
    """
    # Get SHAP service for formatting
    shap_service = _get_shap_service()
    
    # Use the service's formatting method
    return shap_service.format_driver_text(
        driver.feature_name,
        driver.shap_value,
        driver.feature_value
    )


@beacon_bp.route('/student/<int:student_id>/report.js', methods=['GET'])
def student_report_js(student_id):
    """
    Get Beacon student risk report as JavaScript endpoint.
    
    This endpoint implements the spec requirements for Beacon student risk report:
    - Validates student_id exists in database
    - Queries attendance, grades, and engagement data for student
    - Calls Beacon_ML_Service.predict_risk to calculate risk score
    - Calls Beacon_ML_Service.explain_prediction to generate SHAP values
    - Calls Beacon_ML_Service.generate_recommendations for suggestions
    - Queries historical risk scores for trend_data
    - Formats response as JavaScript setting window.__BEACON_STUDENT_REPORT
    - Sets Content-Type header to application/javascript
    
    Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 8.12, 8.13, 8.14, 8.15
    
    Args:
        student_id: ID of the student
    
    Returns:
        JavaScript response setting window.__BEACON_STUDENT_REPORT
    """
    from flask import Response, jsonify
    from models.pree_models import Student, BeaconRiskAssessment, BeaconSHAP
    
    try:
        # Requirement 8.2: Validate student_id exists in database
        student = Student.query.filter_by(student_id=student_id).first()
        
        if not student:
            # Requirement 8.3: Return HTTP status 404 with error message
            return jsonify({
                'error': 'Student not found'
            }), 404
        
        # Requirement 8.4: Query attendance, grades, and engagement data for student
        student_features = {
            'attendance_rate': student.attendance_rate or 0.0,
            'avg_marks': student.avg_marks or 0.0,
            'assignment_completion': student.assignment_completion or 0.0,
            'streak_days': student.streak_days or 0,
            'safe_room_engagement': student.safe_room_engagement or 0,
            'mindshield_alerts': student.mindshield_alerts or 0,
            'integrity_flags': student.integrity_flags or 0
        }
        
        # Get Beacon ML service
        beacon_service = _get_beacon_service()
        
        # Requirement 8.5: Call Beacon_ML_Service.predict_risk to calculate risk score
        prediction_result = beacon_service.predict_risk(student_features)
        risk_score = prediction_result['risk_score']
        risk_level = prediction_result['risk_level']
        
        # Requirement 8.6: Call Beacon_ML_Service.explain_prediction to generate SHAP values
        shap_values = beacon_service.explain_prediction(student_features)
        
        # Requirement 8.7: Call Beacon_ML_Service.generate_recommendations for suggestions
        recommendations = beacon_service.generate_recommendations(shap_values)
        
        # Store the assessment in database for historical tracking
        assessment = BeaconRiskAssessment(
            student_id=student_id,
            risk_score=risk_score,
            risk_level=risk_level,
            assessment_date=datetime.utcnow()
        )
        db.session.add(assessment)
        db.session.flush()  # Get assessment_id without committing
        
        # Store SHAP values in database
        for shap_item in shap_values:
            shap_record = BeaconSHAP(
                assessment_id=assessment.assessment_id,
                feature_name=shap_item['feature'],
                impact_value=shap_item['importance']
            )
            db.session.add(shap_record)
        
        db.session.commit()
        
        # Requirement 8.15: Query historical risk scores for trend_data
        historical_assessments = BeaconRiskAssessment.query.filter_by(
            student_id=student_id
        ).order_by(BeaconRiskAssessment.assessment_date.desc()).limit(10).all()
        
        # Format trend_data (reverse to show chronological order)
        trend_data = []
        for hist_assessment in reversed(historical_assessments):
            trend_data.append({
                'date': hist_assessment.assessment_date.strftime('%Y-%m-%d'),
                'risk_score': round(hist_assessment.risk_score, 1)
            })
        
        # Format SHAP values for frontend
        shap_values_formatted = []
        for shap_item in shap_values:
            shap_values_formatted.append({
                'feature': shap_item['feature'],
                'importance': round(shap_item['importance'], 3),
                'value': round(shap_item['value'], 1)
            })
        
        # Build the report data object
        # Requirement 8.11: risk_score field with value between 0 and 100
        # Requirement 8.12: risk_level field with value low, medium, or high
        # Requirement 8.13: shap_values array with feature names and importance scores
        # Requirement 8.14: recommendations array with actionable suggestions
        # Requirement 8.15: trend_data array with historical risk scores
        report_data = {
            'risk_score': round(risk_score, 1),
            'risk_level': risk_level,
            'shap_values': shap_values_formatted,
            'recommendations': recommendations,
            'trend_data': trend_data
        }
        
        # Requirement 8.8: Format response as valid JavaScript code
        # Requirement 8.10: Define global variable window.__BEACON_STUDENT_REPORT
        js_code = f"window.__BEACON_STUDENT_REPORT = {json.dumps(report_data, indent=2)};"
        
        # Requirement 8.9: Set Content-Type header to application/javascript
        response = Response(js_code, mimetype='application/javascript')
        return response
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/beacon/student/{student_id}/report.js: {str(e)}")
        
        # Return error as JavaScript
        error_js = f"window.__BEACON_STUDENT_REPORT = {{ error: 'Failed to load student risk report' }};"
        response = Response(error_js, mimetype='application/javascript')
        return response, 500


@beacon_bp.route('/students/<int:student_id>/self-report', methods=['GET'])
@login_required
def student_self_report(student_id):
    """
    Get student's self-view of their success factors (limited view - no full risk score).
    
    This endpoint provides students with:
    - Their current status on key success factors
    - Personalized tips for improvement
    - Recommendations for resources
    
    Does NOT expose:
    - Full risk scores
    - Detailed risk predictions
    - Sensitive intervention data
    
    Args:
        student_id: ID of the student
    
    Returns:
        JSON response with success factors and recommendations
    """
    from flask import jsonify
    from models.pree_models import Student
    from models.beacon_models import BeaconRiskReport
    
    try:
        # Verify student exists and get their data
        student = Student.query.filter_by(student_id=student_id).first()
        if not student:
            return jsonify({'error': 'Student not found'}), 404
        
        # Get latest Beacon risk report
        beacon_report = BeaconRiskReport.query.filter_by(
            student_id=student_id
        ).order_by(BeaconRiskReport.generated_at.desc()).first()
        
        # Build success factors (student-friendly view)
        factors = []
        recommendations = []
        
        # Use student data for factors
        # Attendance factor
        attendance_rate = student.attendance_rate or 0
        if attendance_rate >= 90:
            factors.append({
                'name': 'Attendance',
                'status': 'Excellent',
                'icon': 'check-circle-fill',
                'color': 'success',
                'tip': 'Keep up your great attendance!'
            })
        elif attendance_rate >= 75:
            factors.append({
                'name': 'Attendance',
                'status': 'Good',
                'icon': 'check-circle',
                'color': 'primary',
                'tip': 'Try to attend all your classes for best results.'
            })
        else:
            factors.append({
                'name': 'Attendance',
                'status': 'Needs Attention',
                'icon': 'exclamation-circle',
                'color': 'warning',
                'tip': 'Regular attendance helps you stay on track.'
            })
            recommendations.append({
                'title': 'Improve Attendance',
                'description': 'Set reminders and plan your schedule to attend all classes.',
                'icon': 'calendar-check',
                'action': 'study-planner'
            })
        
        # Assignment completion factor
        assignment_completion = student.assignment_completion or 0
        if assignment_completion >= 90:
            factors.append({
                'name': 'Engagement',
                'status': 'Highly Engaged',
                'icon': 'star-fill',
                'color': 'success',
                'tip': 'Your active participation is paying off!'
            })
        elif assignment_completion >= 70:
            factors.append({
                'name': 'Engagement',
                'status': 'Engaged',
                'icon': 'star',
                'color': 'primary',
                'tip': 'Keep participating in class activities.'
            })
        else:
            factors.append({
                'name': 'Engagement',
                'status': 'Could Improve',
                'icon': 'star-half',
                'color': 'warning',
                'tip': 'Try asking more questions and participating in discussions.'
            })
            recommendations.append({
                'title': 'Boost Engagement',
                'description': 'Join study groups and participate more in class.',
                'icon': 'people',
                'action': 'safe-rooms'
            })
        
        # Academic performance
        avg_marks = student.avg_marks or 0
        if avg_marks >= 85:
            factors.append({
                'name': 'Academic Performance',
                'status': 'Outstanding',
                'icon': 'trophy-fill',
                'color': 'success',
                'tip': 'Excellent work! Keep it up!'
            })
        elif avg_marks >= 70:
            factors.append({
                'name': 'Academic Performance',
                'status': 'Good',
                'icon': 'trophy',
                'color': 'primary',
                'tip': 'You\'re doing well. Keep studying consistently.'
            })
        else:
            factors.append({
                'name': 'Academic Performance',
                'status': 'Needs Support',
                'icon': 'book',
                'color': 'warning',
                'tip': 'Consider getting extra help with challenging subjects.'
            })
            recommendations.append({
                'title': 'Academic Support',
                'description': 'Get personalized help with Lumina AI tutor.',
                'icon': 'lightbulb',
                'action': 'lumina'
            })
        
        # Add risk level indicator if beacon report exists
        if beacon_report:
            risk_level = beacon_report.risk_level
            if risk_level == 'low':
                factors.append({
                    'name': 'Overall Progress',
                    'status': 'On Track',
                    'icon': 'check-circle-fill',
                    'color': 'success',
                    'tip': 'You\'re doing great! Keep it up!'
                })
            elif risk_level == 'medium':
                factors.append({
                    'name': 'Overall Progress',
                    'status': 'Good',
                    'icon': 'check-circle',
                    'color': 'primary',
                    'tip': 'Stay focused on your goals.'
                })
                recommendations.append({
                    'title': 'Study Planner',
                    'description': 'Create a personalized study schedule.',
                    'icon': 'calendar3',
                    'action': 'study-planner'
                })
            else:
                factors.append({
                    'name': 'Overall Progress',
                    'status': 'Needs Attention',
                    'icon': 'exclamation-circle',
                    'color': 'warning',
                    'tip': 'Let\'s work together to improve your performance.'
                })
                recommendations.append({
                    'title': 'Get Support',
                    'description': 'Talk to your teacher or counselor for personalized guidance.',
                    'icon': 'person-check',
                    'action': 'support'
                })
        
        # Always add general recommendations
        if not recommendations:
            recommendations = [
                {
                    'title': 'Explore Lumina',
                    'description': 'Get personalized tutoring and homework help.',
                    'icon': 'lightbulb',
                    'action': 'lumina'
                },
                {
                    'title': 'Join Safe Rooms',
                    'description': 'Collaborate with peers in a safe environment.',
                    'icon': 'people',
                    'action': 'safe-rooms'
                }
            ]
        
        return jsonify({
            'factors': factors,
            'recommendations': recommendations
        })
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in student self-report for student {student_id}: {str(e)}")
        return jsonify({'error': 'Failed to load success factors'}), 500


@beacon_bp.route('/teacher/<int:teacher_id>/dashboard', methods=['GET'])
@login_required
def teacher_dashboard_data(teacher_id):
    """
    Return JSON data for teacher dashboard with all students' risk scores.
    
    Requirement 7.6: Display list of all students with risk scores for teacher
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        JSON response with all students' risk data and class-wide statistics
    """
    from flask import jsonify
    
    # Verify the logged-in user matches the requested teacher_id
    if session.get('user_id') != teacher_id:
        return jsonify({'error': 'Access denied'}), 403
    
    # Get user and verify role
    user = User.query.get_or_404(teacher_id)
    
    if user.role != 'teacher':
        return jsonify({'error': 'Access denied. This endpoint is for teachers only.'}), 403
    
    try:
        # Get all students (in a real system, this would be filtered by teacher's classes)
        # For now, we'll get all students in the database
        all_students = StudentProfile.query.all()
        
        beacon_service = _get_beacon_service()
        
        students_data = []
        risk_distribution = {'Low': 0, 'Medium': 0, 'High': 0, 'Critical': 0}
        
        for student in all_students:
            student_user = User.query.get(student.user_id)
            
            # Get or generate risk report
            latest_report = BeaconRiskReport.query.filter_by(
                student_id=student.id
            ).order_by(BeaconRiskReport.generated_at.desc()).first()
            
            if not latest_report:
                # Generate new risk prediction
                student_features = {
                    'attendance_rate': student.attendance_rate or 0.85,
                    'assignment_completion': student.assignment_completion or 0.80,
                    'avg_marks': student.avg_marks or 75.0,
                    'safe_room_engagement': student.safe_room_engagement or 25,
                    'mindshield_alerts': student.mindshield_alerts or 2,
                    'streak_days': student.streak_days or 15,
                    'integrity_flags': student.integrity_flags or 0
                }
                
                # Predict risk
                result = beacon_service.predict_risk(student_features)
                risk_score = result['risk_score']
                risk_level = result['risk_level']
                
                # Create new report
                latest_report = BeaconRiskReport(
                    student_id=student.id,
                    risk_score=float(risk_score),
                    risk_level=risk_level,
                    generated_at=datetime.utcnow()
                )
                db.session.add(latest_report)
            
            # Add to distribution count
            risk_distribution[latest_report.risk_level] = risk_distribution.get(latest_report.risk_level, 0) + 1
            
            # Add student data
            students_data.append({
                'id': student.id,
                'name': student_user.username,
                'grade': 10,  # Default grade
                'risk_score': latest_report.risk_score,
                'risk_level': latest_report.risk_level,
                'attendance': int((student.attendance_rate or 0.85) * 100),
                'mastery': int(student.avg_marks or 75),
                'assignments_completed': int((student.assignment_completion or 0.80) * 100),
                'timestamp': latest_report.generated_at.isoformat()
            })
        
        # Commit any new reports
        db.session.commit()
        
        # Sort students by risk score (highest first)
        students_data.sort(key=lambda x: x['risk_score'], reverse=True)
        
        # Calculate class-wide statistics
        total_students = len(students_data)
        avg_risk_score = sum(s['risk_score'] for s in students_data) / total_students if total_students > 0 else 0
        high_risk_count = risk_distribution.get('High', 0) + risk_distribution.get('Critical', 0)
        
        response_data = {
            'teacher_id': teacher_id,
            'students': students_data,
            'statistics': {
                'total_students': total_students,
                'avg_risk_score': round(avg_risk_score, 2),
                'high_risk_count': high_risk_count,
                'risk_distribution': risk_distribution
            }
        }
        
        return jsonify(response_data), 200
        
    except Exception as e:
        print(f"Error generating teacher dashboard data: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to generate dashboard data'}), 500


@beacon_bp.route('/teacher/<int:teacher_id>/dashboard.js', methods=['GET'])
def teacher_dashboard_js(teacher_id):
    """
    Get Beacon teacher dashboard as JavaScript endpoint.
    
    This endpoint implements the spec requirements for Beacon teacher dashboard:
    - Validates teacher_id exists in database
    - Queries all students assigned to teacher
    - Calculates risk scores for each student using Beacon_ML_Service
    - Aggregates statistics by risk level (low, medium, high)
    - Queries pending interventions from database
    - Formats response as JavaScript setting window.__BEACON_TEACHER_DASHBOARD
    - Sets Content-Type header to application/javascript
    
    Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10
    
    Args:
        teacher_id: ID of the teacher
    
    Returns:
        JavaScript response setting window.__BEACON_TEACHER_DASHBOARD
    """
    from flask import Response, jsonify
    from models.pree_models import Teacher, Student, BeaconRiskAssessment
    
    try:
        # Requirement 9.2: Validate teacher_id exists in database
        teacher = Teacher.query.filter_by(teacher_id=teacher_id).first()
        
        if not teacher:
            return jsonify({
                'error': 'Teacher not found'
            }), 404
        
        # Requirement 9.3: Query all students assigned to the teacher
        students = Student.query.filter_by(teacher_id=teacher_id).all()
        
        # Get Beacon ML service
        beacon_service = _get_beacon_service()
        
        students_data = []
        risk_distribution = {'low': 0, 'medium': 0, 'high': 0}
        
        # Requirement 9.4: Calculate risk scores for each student using Beacon_ML_Service
        for student in students:
            # Prepare student features
            student_features = {
                'attendance_rate': student.attendance_rate or 0.0,
                'avg_marks': student.avg_marks or 0.0,
                'assignment_completion': student.assignment_completion or 0.0,
                'streak_days': student.streak_days or 0,
                'safe_room_engagement': student.safe_room_engagement or 0,
                'mindshield_alerts': student.mindshield_alerts or 0,
                'integrity_flags': student.integrity_flags or 0
            }
            
            # Calculate risk score
            prediction_result = beacon_service.predict_risk(student_features)
            risk_score = prediction_result['risk_score']
            risk_level = prediction_result['risk_level']
            
            # Requirement 9.8: Students array with id, name, and risk_score fields
            students_data.append({
                'id': student.student_id,
                'name': student.name,
                'risk_score': round(risk_score, 1),
                'risk_level': risk_level
            })
            
            # Requirement 9.5: Aggregate statistics by risk level
            risk_distribution[risk_level] = risk_distribution.get(risk_level, 0) + 1
        
        # Sort students by risk score (highest first)
        students_data.sort(key=lambda x: x['risk_score'], reverse=True)
        
        # Requirement 9.6: Query pending interventions from database
        # For now, we'll use DoubtEscalation as a proxy for interventions
        from models.pree_models import DoubtEscalation, HybridDoubt
        
        interventions = []
        pending_escalations = DoubtEscalation.query.filter_by(status='pending').all()
        
        for escalation in pending_escalations:
            doubt = HybridDoubt.query.get(escalation.doubt_id)
            if doubt:
                student = Student.query.filter_by(student_id=doubt.student_id).first()
                if student and student.teacher_id == teacher_id:
                    # Get risk score for this student
                    student_risk = next((s for s in students_data if s['id'] == student.student_id), None)
                    risk_score = student_risk['risk_score'] if student_risk else 50.0
                    
                    # Requirement 9.10: Interventions array with pending intervention records
                    interventions.append({
                        'student_id': student.student_id,
                        'student_name': student.name,
                        'risk_score': risk_score,
                        'status': 'pending',
                        'type': 'doubt_escalation',
                        'created_at': escalation.escalated_at.strftime('%Y-%m-%d')
                    })
        
        # Build the dashboard data object
        # Requirement 9.8: students array with id, name, and risk_score fields
        # Requirement 9.9: risk_distribution object with counts for low, medium, and high risk
        # Requirement 9.10: interventions array with pending intervention records
        dashboard_data = {
            'students': students_data,
            'risk_distribution': risk_distribution,
            'interventions': interventions
        }
        
        # Requirement 9.7: Format response as JavaScript setting window.__BEACON_TEACHER_DASHBOARD
        js_code = f"window.__BEACON_TEACHER_DASHBOARD = {json.dumps(dashboard_data, indent=2)};"
        
        # Set Content-Type header to application/javascript
        response = Response(js_code, mimetype='application/javascript')
        return response
        
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in /api/beacon/teacher/{teacher_id}/dashboard.js: {str(e)}")
        
        # Return error as JavaScript
        error_js = f"window.__BEACON_TEACHER_DASHBOARD = {{ error: 'Failed to load teacher dashboard' }};"
        response = Response(error_js, mimetype='application/javascript')
        return response, 500
