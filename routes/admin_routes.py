"""
Admin dashboard routes for office management.
Provides endpoints for dashboard data, user management, and statistics.
"""

from flask import Blueprint, jsonify, request
from models.user_models import User
from models import db

# Create admin blueprint
admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


@admin_bp.route('/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """
    Get dashboard statistics for admin overview.
    Returns counts of students, teachers, counselors, parents, and staff.
    """
    try:
        # Count users by role
        total_students = User.query.filter_by(role='student').count()
        total_teachers = User.query.filter_by(role='teacher').count()
        total_counselors = User.query.filter_by(role='counselor').count()
        total_parents = User.query.filter_by(role='parent').count()
        total_staff = total_teachers + total_counselors
        
        return jsonify({
            'success': True,
            'data': {
                'totalStudents': total_students,
                'totalTeachers': total_teachers,
                'totalCounselors': total_counselors,
                'totalParents': total_parents,
                'totalStaff': total_staff,
                'feeCollection': 0,  # Placeholder
                'scholarships': 0,   # Placeholder
                'staffMembers': total_staff
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/users/all', methods=['GET'])
def get_all_users():
    """
    Get all users grouped by role.
    Returns students, teachers, counselors, and parents.
    """
    try:
        # Get all users
        students = User.query.filter_by(role='student').all()
        teachers = User.query.filter_by(role='teacher').all()
        counselors = User.query.filter_by(role='counselor').all()
        parents = User.query.filter_by(role='parent').all()
        
        # Format user data
        def format_user(user):
            return {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user.role,
                'created_at': user.created_at.isoformat() if hasattr(user, 'created_at') and user.created_at else None
            }
        
        return jsonify({
            'success': True,
            'data': {
                'students': [format_user(s) for s in students],
                'teachers': [format_user(t) for t in teachers],
                'counselors': [format_user(c) for c in counselors],
                'parents': [format_user(p) for p in parents]
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/users/students', methods=['GET'])
def get_students():
    """
    Get all students with their details.
    """
    try:
        students = User.query.filter_by(role='student').all()
        
        student_list = []
        for student in students:
            student_list.append({
                'id': student.id,
                'rollNo': f'STU{student.id:04d}',
                'name': student.username,
                'email': student.email,
                'class': 'Class 10',  # Placeholder
                'section': 'A',       # Placeholder
                'contact': 'N/A',     # Placeholder
                'created_at': student.created_at.isoformat() if hasattr(student, 'created_at') and student.created_at else None
            })
        
        return jsonify({
            'success': True,
            'data': student_list
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/users/teachers', methods=['GET'])
def get_teachers():
    """
    Get all teachers with their details.
    """
    try:
        teachers = User.query.filter_by(role='teacher').all()
        
        teacher_list = []
        for teacher in teachers:
            teacher_list.append({
                'id': teacher.id,
                'employeeId': f'TCH{teacher.id:04d}',
                'name': teacher.username,
                'email': teacher.email,
                'designation': 'Teacher',  # Placeholder
                'department': 'N/A',       # Placeholder
                'contact': 'N/A',          # Placeholder
                'created_at': teacher.created_at.isoformat() if hasattr(teacher, 'created_at') and teacher.created_at else None
            })
        
        return jsonify({
            'success': True,
            'data': teacher_list
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/users/counselors', methods=['GET'])
def get_counselors():
    """
    Get all counselors with their details.
    """
    try:
        counselors = User.query.filter_by(role='counselor').all()
        
        counselor_list = []
        for counselor in counselors:
            counselor_list.append({
                'id': counselor.id,
                'employeeId': f'CNS{counselor.id:04d}',
                'name': counselor.username,
                'email': counselor.email,
                'designation': 'Counselor',
                'specialization': 'Student Wellbeing',  # Placeholder
                'contact': 'N/A',                       # Placeholder
                'created_at': counselor.created_at.isoformat() if hasattr(counselor, 'created_at') and counselor.created_at else None
            })
        
        return jsonify({
            'success': True,
            'data': counselor_list
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/users/parents', methods=['GET'])
def get_parents():
    """
    Get all parents with their details.
    """
    try:
        parents = User.query.filter_by(role='parent').all()
        
        parent_list = []
        for parent in parents:
            parent_list.append({
                'id': parent.id,
                'name': parent.username,
                'email': parent.email,
                'contact': 'N/A',      # Placeholder
                'children': [],        # Placeholder
                'created_at': parent.created_at.isoformat() if hasattr(parent, 'created_at') and parent.created_at else None
            })
        
        return jsonify({
            'success': True,
            'data': parent_list
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/beacon/at-risk-students', methods=['GET'])
def get_at_risk_students():
    """
    Get list of at-risk students from Beacon monitoring.
    Placeholder - will integrate with actual Beacon data.
    """
    try:
        # Placeholder data - will be replaced with actual Beacon integration
        at_risk_students = []
        
        return jsonify({
            'success': True,
            'data': at_risk_students,
            'message': 'Beacon integration pending'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@admin_bp.route('/interventions/active', methods=['GET'])
def get_active_interventions():
    """
    Get list of active interventions.
    Placeholder - will integrate with intervention tracking system.
    """
    try:
        # Placeholder data
        interventions = []
        
        return jsonify({
            'success': True,
            'data': interventions,
            'message': 'Intervention tracking pending'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
