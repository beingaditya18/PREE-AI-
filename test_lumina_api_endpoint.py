"""
Test the Lumina API endpoint for listing notebooks.
"""

import pytest
from flask import Flask
from models import db
from models.user_models import User
from models.lumina_models import LuminaNotebook, LuminaSource
from werkzeug.security import generate_password_hash
from datetime import datetime


@pytest.fixture
def app():
    """Create test Flask app."""
    app = Flask(__name__)
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SECRET_KEY'] = 'test-secret-key'
    app.config['WTF_CSRF_ENABLED'] = False
    
    db.init_app(app)
    
    # Register blueprints
    from routes.lumina_routes import lumina_bp
    app.register_blueprint(lumina_bp)
    
    with app.app_context():
        db.create_all()
        
        # Create test user
        user = User(
            username='student1',
            email='student1@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        db.session.add(user)
        db.session.commit()
    
    yield app
    
    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client."""
    return app.test_client()


@pytest.fixture
def logged_in_client(client, app):
    """Create logged-in test client."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id
    
    with client.session_transaction() as sess:
        sess['user_id'] = user_id
        sess['username'] = 'student1'
        sess['role'] = 'student'
    
    return client


def test_list_notebooks_empty(logged_in_client, app):
    """Test listing notebooks when none exist."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id
    
    response = logged_in_client.get(f'/lumina/api/notebooks/list/{user_id}')
    
    assert response.status_code == 200
    data = response.get_json()
    assert data['success'] is True
    assert data['notebooks'] == []
    assert data['total'] == 0


def test_list_notebooks_with_data(logged_in_client, app):
    """Test listing notebooks with data."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id
        
        # Create test notebooks
        notebook1 = LuminaNotebook(
            student_id=user_id,
            name='Math Notes',
            description='Calculus and algebra',
            created_at=datetime.utcnow()
        )
        notebook2 = LuminaNotebook(
            student_id=user_id,
            name='Physics Notes',
            description='Mechanics',
            created_at=datetime.utcnow()
        )
        db.session.add_all([notebook1, notebook2])
        db.session.commit()
        
        # Add a source to notebook1
        source = LuminaSource(
            notebook_id=notebook1.id,
            filename='test.pdf',
            file_path='/tmp/test.pdf',
            upload_date=datetime.utcnow()
        )
        db.session.add(source)
        db.session.commit()
    
    response = logged_in_client.get(f'/lumina/api/notebooks/list/{user_id}')
    
    assert response.status_code == 200
    data = response.get_json()
    assert data['success'] is True
    assert len(data['notebooks']) == 2
    assert data['total'] == 2
    
    # Check first notebook
    nb1 = data['notebooks'][0]
    assert nb1['name'] in ['Math Notes', 'Physics Notes']
    assert 'description' in nb1
    assert 'created_at' in nb1
    assert 'source_count' in nb1
    assert 'query_count' in nb1
    
    # Check that source count is correct
    math_notebook = next((nb for nb in data['notebooks'] if nb['name'] == 'Math Notes'), None)
    assert math_notebook is not None
    assert math_notebook['source_count'] == 1


def test_list_notebooks_access_control(logged_in_client, app):
    """Test that users can only see their own notebooks."""
    with app.app_context():
        user1 = User.query.filter_by(username='student1').first()
        user1_id = user1.id
        
        # Create another user
        user2 = User(
            username='student2',
            email='student2@test.com',
            password_hash=generate_password_hash('password123'),
            role='student'
        )
        db.session.add(user2)
        db.session.commit()
        user2_id = user2.id
        
        # Create notebook for user2
        notebook = LuminaNotebook(
            student_id=user2_id,
            name='User 2 Notebook',
            created_at=datetime.utcnow()
        )
        db.session.add(notebook)
        db.session.commit()
    
    # Try to access user2's notebooks while logged in as user1
    response = logged_in_client.get(f'/lumina/api/notebooks/list/{user2_id}')
    
    assert response.status_code == 403
    data = response.get_json()
    assert 'error' in data


def test_list_notebooks_requires_login(client, app):
    """Test that listing notebooks requires authentication."""
    with app.app_context():
        user = User.query.filter_by(username='student1').first()
        user_id = user.id
    
    response = client.get(f'/lumina/api/notebooks/list/{user_id}')
    
    # Should redirect to login or return 401/403
    assert response.status_code in [302, 401, 403]


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
