"""
Authentication routes for login, logout, and session management.

Requirements: 20.1, 20.2, 20.3, 20.4, 20.5
"""

from flask import Blueprint, request, redirect, session, jsonify
from urllib.parse import urlencode
from werkzeug.security import check_password_hash, generate_password_hash
from functools import wraps

from models.user_models import User
from models import db
from utils.validation import FormValidator, ValidationError, handle_validation_error, handle_api_validation_error

# Create authentication blueprint
auth_bp = Blueprint('auth', __name__)


# -------------------------------------------------------------------
# Session validation helper functions
# -------------------------------------------------------------------

def login_required(f):
    """
    Decorator to require login for protected routes.
    
    Requirements:
        3.4: Update @login_required decorator to check session
        7.1: Redirect to login when session is invalid
        7.5: Clear session when validation fails
        7.6: Allow access with valid session
        16.1: Expire session after 1 hour of inactivity
        16.2: Redirect to login with timeout message
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Check if user_id exists in session
        if 'user_id' not in session:
            # For API routes, return JSON error
            if request.path.startswith('/api/'):
                return jsonify({
                    'success': False,
                    'error': 'Authentication required',
                    'code': 'AUTH_REQUIRED'
                }), 401
            # For page routes, redirect to login
            params = urlencode({'status': 'warning', 'message': 'Please log in to access this page.'})
            return redirect(f'/pages/login.html?{params}')
        
        # Check session expiration
        from datetime import datetime, timedelta
        from flask import current_app
        
        last_activity = session.get('last_activity')
        if last_activity:
            # Convert string to datetime if needed
            if isinstance(last_activity, str):
                last_activity = datetime.fromisoformat(last_activity)
            
            # Get session timeout from config
            timeout_seconds = current_app.permanent_session_lifetime.total_seconds() if session.permanent else 3600
            
            # Check if session has expired
            if datetime.utcnow() - last_activity > timedelta(seconds=timeout_seconds):
                # Session expired, clear it
                session.clear()
                if request.path.startswith('/api/'):
                    return jsonify({
                        'success': False,
                        'error': 'Session expired',
                        'code': 'SESSION_EXPIRED'
                    }), 401
                params = urlencode({'status': 'warning', 'message': 'Your session has expired. Please log in again.'})
                return redirect(f'/pages/login.html?{params}')
        
        # Validate session by checking if user still exists
        user = User.query.get(session['user_id'])
        if not user:
            # User no longer exists, clear session
            session.clear()
            if request.path.startswith('/api/'):
                return jsonify({
                    'success': False,
                    'error': 'Session invalid',
                    'code': 'SESSION_INVALID'
                }), 401
            params = urlencode({'status': 'error', 'message': 'Your session is invalid. Please log in again.'})
            return redirect(f'/pages/login.html?{params}')
        
        # Update last activity timestamp (session refresh - handled in 13.3)
        session['last_activity'] = datetime.utcnow().isoformat()
        
        return f(*args, **kwargs)
    return decorated_function


def role_required(role):
    """
    Decorator to require specific role for protected routes.
    
    Requirements:
        3.4: Implement @role_required(role) decorator
        7.2: Verify session role matches required role
        7.5: Clear session when validation fails
        7.6: Allow access with valid session and role
        16.1: Expire session after 1 hour of inactivity
        16.2: Redirect to login with timeout message
    
    Args:
        role: Required role ('student', 'teacher', 'admin', etc.)
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Check if user is authenticated
            if 'user_id' not in session:
                if request.path.startswith('/api/'):
                    return jsonify({
                        'success': False,
                        'error': 'Authentication required',
                        'code': 'AUTH_REQUIRED'
                    }), 401
                params = urlencode({'status': 'warning', 'message': 'Please log in to access this page.'})
                return redirect(f'/pages/login.html?{params}')
            
            # Check session expiration
            from datetime import datetime, timedelta
            from flask import current_app
            
            last_activity = session.get('last_activity')
            if last_activity:
                # Convert string to datetime if needed
                if isinstance(last_activity, str):
                    last_activity = datetime.fromisoformat(last_activity)
                
                # Get session timeout from config
                timeout_seconds = current_app.permanent_session_lifetime.total_seconds() if session.permanent else 3600
                
                # Check if session has expired
                if datetime.utcnow() - last_activity > timedelta(seconds=timeout_seconds):
                    # Session expired, clear it
                    session.clear()
                    if request.path.startswith('/api/'):
                        return jsonify({
                            'success': False,
                            'error': 'Session expired',
                            'code': 'SESSION_EXPIRED'
                        }), 401
                    params = urlencode({'status': 'warning', 'message': 'Your session has expired. Please log in again.'})
                    return redirect(f'/pages/login.html?{params}')
            
            # Validate session by checking if user still exists
            user = User.query.get(session['user_id'])
            if not user:
                # User no longer exists, clear session
                session.clear()
                if request.path.startswith('/api/'):
                    return jsonify({
                        'success': False,
                        'error': 'Session invalid',
                        'code': 'SESSION_INVALID'
                    }), 401
                params = urlencode({'status': 'error', 'message': 'Your session is invalid. Please log in again.'})
                return redirect(f'/pages/login.html?{params}')
            
            # Check if user has required role
            if session.get('role') != role:
                if request.path.startswith('/api/'):
                    return jsonify({
                        'success': False,
                        'error': f'Access denied. This resource requires {role} role.',
                        'code': 'ACCESS_DENIED'
                    }), 403
                params = urlencode({'status': 'error', 'message': f'Access denied. This page requires {role} role.'})
                return redirect(f'/pages/login.html?{params}')
            
            # Update last activity timestamp (session refresh - handled in 13.3)
            session['last_activity'] = datetime.utcnow().isoformat()

            return f(*args, **kwargs)
        return decorated_function
    return decorator


def get_current_user():
    """
    Get the currently logged-in user from session.

    Returns:
        User object if logged in, None otherwise
    """
    if 'user_id' in session:
        return User.query.get(session['user_id'])
    return None


def is_authenticated():
    """
    Check if user is authenticated.

    Returns:
        bool: True if user is logged in, False otherwise
    """
    return 'user_id' in session


# -------------------------------------------------------------------
# Authentication routes (existing)
# -------------------------------------------------------------------

@auth_bp.route('/login', methods=['GET'])
def login():
    """
    Redirect to login page.

    Requirement 20.1: Use Flask sessions for user state management
    """
    if is_authenticated():
        params = urlencode({'status': 'info', 'message': 'You are already logged in.'})
        return redirect(f'/pages/login.html?{params}')

    return redirect('/pages/login.html')


@auth_bp.route('/login', methods=['POST'])
def login_post():
    """
    Process login form submission and create session.

    Requirements:
        20.2: Store user_id and role in session after login
        12.5: Server-side form validation
    """
    # Validate form input
    try:
        validated_data = FormValidator.validate_login_form(request.form)
        username = validated_data['username']
        password = validated_data['password']
    except ValidationError as e:
        error_msg, _ = handle_validation_error(e)
        params = urlencode({'status': 'error', 'message': error_msg})
        return redirect(f'/pages/login.html?{params}')

    # Find user by username
    user = User.query.filter_by(username=username).first()

    # Verify user exists and password is correct
    if not user or not check_password_hash(user.password_hash, password):
        params = urlencode({'status': 'error', 'message': 'Invalid username or password.'})
        return redirect(f'/pages/login.html?{params}')

    # Create session
    session['user_id'] = user.id
    session['role'] = user.role
    session['username'] = user.username

    # Redirect to appropriate dashboard based on role
    params = urlencode({'status': 'success', 'message': f'Welcome back, {user.username}!'})

    if user.role == 'student':
        return redirect(f'/pages/student-dashboard.html?student_id={user.id}&{params}')
    elif user.role == 'teacher':
        return redirect(f'/pages/teacher-dashboard.html?teacher_id={user.id}&{params}')
    elif user.role == 'parent':
        return redirect(f'/pages/parent-dashboard.html?parent_id={user.id}&{params}')
    elif user.role == 'counselor':
        return redirect(f'/pages/counselor-dashboard.html?counselor_id={user.id}&{params}')
    elif user.role == 'admin':
        return redirect(f'/pages/admin-dashboard.html?admin_id={user.id}&{params}')
    else:
        params = urlencode({'status': 'info', 'message': 'Dashboard for your role is not yet implemented.'})
        return redirect(f'/pages/login.html?{params}')


@auth_bp.route('/logout', methods=['GET'])
def logout():
    """
    Clear session and redirect to login.

    Requirement 20.5: Provide logout functionality that clears session
    """
    username = session.get('username', 'User')
    session.clear()

    params = urlencode({'status': 'info', 'message': f'Goodbye, {username}! You have been logged out.'})
    return redirect(f'/pages/login.html?{params}')


@auth_bp.route('/api/auth/signup', methods=['POST'])
def signup():
    """
    Create new user account with hashed password.
    
    Requirements:
        3.1: Implement signup endpoint
        6.1: Provide POST /api/auth/signup route
        6.4: Return success with user details
        17.1: Validate email format in signup
        17.2: Validate password strength (min 8 chars)
        17.3: Validate required fields
        17.6: Return descriptive error messages
    """
    try:
        # Get JSON data from request
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'No data provided'
            }), 400
        
        # Validate form data using comprehensive validation
        try:
            validated_data = FormValidator.validate_signup_form(data)
            name = validated_data['name']
            email = validated_data['email']
            password = validated_data['password']
            role = validated_data['role']
        except ValidationError as e:
            response, status_code = handle_api_validation_error(e)
            return jsonify(response), status_code
        
        # Check if email already exists
        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            return jsonify({
                'success': False,
                'error': 'Email already registered'
            }), 400
        
        # Generate username from email
        username = email.split('@')[0]
        existing_username = User.query.filter_by(username=username).first()
        if existing_username:
            # Make username unique by appending a number
            counter = 1
            while User.query.filter_by(username=f"{username}{counter}").first():
                counter += 1
            username = f"{username}{counter}"
        
        # Hash password
        password_hash = generate_password_hash(password)
        
        # Create new user
        new_user = User(
            username=username,
            email=email,
            password_hash=password_hash,
            role=role
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        # Log successful signup event (Requirement 18.2)
        from flask import current_app
        current_app.logger.info(f'User signup successful: user_id={new_user.id}, username={new_user.username}, email={new_user.email}, role={new_user.role}')
        
        # Create profile based on role
        if role == 'student':
            from models.user_models import StudentProfile
            student_profile = StudentProfile(user_id=new_user.id)
            db.session.add(student_profile)
            db.session.commit()
        elif role == 'teacher':
            from models.user_models import TeacherProfile
            teacher_profile = TeacherProfile(user_id=new_user.id)
            db.session.add(teacher_profile)
            db.session.commit()
        
        # Return success response
        return jsonify({
            'success': True,
            'data': {
                'user': {
                    'id': new_user.id,
                    'username': new_user.username,
                    'email': new_user.email,
                    'role': new_user.role
                }
            },
            'message': 'Account created successfully'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        # Log error with stack trace, redacting sensitive data (Requirements 18.1, 18.4, 18.7)
        from flask import current_app
        from utils.logging_config import log_exception
        log_exception(current_app.logger, '/api/auth/signup', e, include_traceback=True)
        return jsonify({
            'success': False,
            'error': f'An error occurred: {str(e)}'
        }), 500


@auth_bp.route('/api/auth/login', methods=['POST'])
def api_login():
    """
    Authenticate user and create Flask session.
    
    Requirements:
        3.2: Implement login endpoint
        3.3: Create Flask session with user_id, role, username
        6.2: Provide POST /api/auth/login route
        6.5: Create session and return success
        17.1: Validate email format in login
        17.3: Validate required fields
        17.6: Return descriptive error messages
    """
    try:
        # Get JSON data from request
        data = request.get_json()
        
        if not data:
            return jsonify({
                'success': False,
                'error': 'No data provided'
            }), 400
        
        # Validate form data using comprehensive validation
        try:
            validated_data = FormValidator.validate_api_login_form(data)
            email = validated_data['email']
            password = validated_data['password']
            remember_me = validated_data['remember_me']
        except ValidationError as e:
            response, status_code = handle_api_validation_error(e)
            return jsonify(response), status_code
        
        # Find user by email
        user = User.query.filter_by(email=email).first()
        
        # Verify user exists and password is correct
        if not user or not check_password_hash(user.password_hash, password):
            # Log failed login attempt (Requirement 18.2)
            from flask import current_app
            current_app.logger.warning(f'Failed login attempt: email={email}')
            return jsonify({
                'success': False,
                'error': 'Invalid email or password'
            }), 401
        
        # Create session
        session['user_id'] = user.id
        session['role'] = user.role
        session['username'] = user.username
        
        # Initialize last activity timestamp for session timeout tracking
        from datetime import datetime
        session['last_activity'] = datetime.utcnow().isoformat()
        
        # Handle "Remember Me" functionality
        # Requirements: 15.1, 15.2, 15.3, 15.4, 15.5
        if remember_me:
            session.permanent = True
            # Set longer session lifetime for "Remember Me"
            from datetime import timedelta
            from flask import current_app
            current_app.permanent_session_lifetime = timedelta(seconds=current_app.config.get('REMEMBER_ME_DURATION', 30 * 24 * 3600))
        else:
            session.permanent = False
        
        # Log successful login event (Requirement 18.2)
        from flask import current_app
        current_app.logger.info(f'User login successful: user_id={user.id}, username={user.username}, role={user.role}, remember_me={remember_me}')
        
        # Determine redirect URL based on role
        redirect_url = '/pages/login.html'
        if user.role == 'student':
            redirect_url = f'/pages/student-dashboard.html?student_id={user.id}'
        elif user.role == 'teacher':
            redirect_url = f'/pages/teacher-dashboard.html?teacher_id={user.id}'
        elif user.role == 'parent':
            redirect_url = f'/pages/parent-dashboard.html?parent_id={user.id}'
        elif user.role == 'counselor':
            redirect_url = f'/pages/counselor-dashboard.html?counselor_id={user.id}'
        elif user.role == 'admin':
            redirect_url = f'/pages/admin-dashboard.html?admin_id={user.id}'
        
        # Return success response
        return jsonify({
            'success': True,
            'data': {
                'user': {
                    'id': user.id,
                    'username': user.username,
                    'email': user.email,
                    'role': user.role
                },
                'redirect': redirect_url
            },
            'message': f'Welcome back, {user.username}!'
        }), 200
        
    except Exception as e:
        # Log error with stack trace (Requirements 18.1, 18.4, 18.7)
        from flask import current_app
        from utils.logging_config import log_exception
        log_exception(current_app.logger, '/api/auth/login', e, include_traceback=True)
        return jsonify({
            'success': False,
            'error': f'An error occurred: {str(e)}'
        }), 500


@auth_bp.route('/api/auth/logout', methods=['GET'])
def api_logout():
    """
    Clear all session data and cookies, redirect to login page.
    
    Requirements:
        3.5: Clear session and redirect to login
        6.3: Provide GET /api/auth/logout route
        6.6: Clear session and return success
    """
    try:
        username = session.get('username', 'User')
        user_id = session.get('user_id', 'Unknown')
        
        # Log logout event (Requirement 18.2)
        from flask import current_app
        current_app.logger.info(f'User logout: user_id={user_id}, username={username}')
        
        # Clear all session data
        session.clear()
        
        # Return success response
        return jsonify({
            'success': True,
            'message': f'Goodbye, {username}! You have been logged out.',
            'redirect': '/pages/login.html'
        }), 200
        
    except Exception as e:
        # Log error with stack trace (Requirements 18.1, 18.4, 18.7)
        from flask import current_app
        from utils.logging_config import log_exception
        log_exception(current_app.logger, '/api/auth/logout', e, include_traceback=True)
        return jsonify({
            'success': False,
            'error': f'An error occurred: {str(e)}'
        }), 500


@auth_bp.route("/auth/me", methods=["GET"])
def auth_me():
    """
    Returns current session identity (frontend can use to confirm login state).
    
    Requirements:
        11.3: Display logged-in user's name
        11.7: Handle unauthenticated state
    """
    user = get_current_user()
    if not user:
        return jsonify({"ok": True, "authenticated": False, "user": None}), 200

    return jsonify({
        "ok": True,
        "authenticated": True,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }), 200


@auth_bp.route("/api/auth/me", methods=["GET"])
def api_auth_me():
    """
    Returns current session identity (API version).
    
    Requirements:
        11.3: Display logged-in user's name
        11.7: Handle unauthenticated state
    """
    user = get_current_user()
    if not user:
        return jsonify({"authenticated": False, "user": None}), 200

    return jsonify({
        "authenticated": True,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }), 200

