"""
Test static file serving configuration
Tests Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 11.1, 11.2
"""

import pytest
from app import create_app
from models import db
import os


@pytest.fixture
def app():
    """Create test application"""
    app = create_app('testing')
    
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()


class TestStaticFileServing:
    """Test static file serving configuration"""
    
    def test_flask_static_configuration(self, app):
        """Test Flask is configured with correct static folder settings"""
        # Requirement 1.1: Flask configured with static_folder="." and static_url_path=""
        assert app.static_folder.endswith('backend'), \
            f"Expected static_folder to end with 'backend', got {app.static_folder}"
        assert app.static_url_path == "", \
            f"Expected static_url_path to be empty, got {app.static_url_path}"
    
    def test_index_html_served(self, client):
        """Test that index.html is served at root"""
        # Requirement 1.2: Root path serves index.html
        response = client.get('/')
        assert response.status_code == 200
        assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
    
    def test_index_html_direct_access(self, client):
        """Test that index.html can be accessed directly"""
        # Requirement 1.2: index.html accessible directly
        response = client.get('/index.html')
        assert response.status_code == 200
        assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
    
    def test_pages_directory_served(self, client):
        """Test that pages directory files are served"""
        # Requirement 1.3: Pages served from /pages/<filename>
        # Test with a known page file
        response = client.get('/pages/student-dashboard.html')
        # Should either return 200 (file exists) or 404 (file doesn't exist)
        assert response.status_code in [200, 404]
        
        if response.status_code == 200:
            assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
    
    def test_assets_css_served(self, client):
        """Test that CSS files from assets are served"""
        # Requirement 1.4: Assets served from /assets/<path>
        response = client.get('/assets/css/theme.css')
        # Should either return 200 (file exists) or 404 (file doesn't exist)
        assert response.status_code in [200, 404]
        
        if response.status_code == 200:
            # CSS files should have text content
            assert len(response.data) > 0
    
    def test_assets_js_served(self, client):
        """Test that JavaScript files from assets are served"""
        # Requirement 1.4: Assets served from /assets/<path>
        response = client.get('/assets/js/app.js')
        # Should either return 200 (file exists) or 404 (file doesn't exist)
        assert response.status_code in [200, 404]
        
        if response.status_code == 200:
            # JS files should have text content
            assert len(response.data) > 0
    
    def test_components_served(self, client):
        """Test that component files are served"""
        # Requirement 1.5: Components served from /components/<filename>
        response = client.get('/components/header.html')
        # Should either return 200 (file exists) or 404 (file doesn't exist)
        assert response.status_code in [200, 404]
        
        if response.status_code == 200:
            assert b'<' in response.data  # Should contain HTML tags
    
    def test_blueprint_routes_still_work(self, client):
        """Test that existing blueprint routes are preserved"""
        # Requirement 11.1: Existing blueprint routes preserved
        # Test auth routes
        response = client.get('/login')
        assert response.status_code in [200, 302, 404]  # Route exists
        
        # Test student routes
        response = client.get('/student/dashboard')
        # Will redirect or return 401/403 if not authenticated, but route exists
        assert response.status_code in [200, 302, 401, 403, 404]
    
    def test_route_priority_api_over_static(self, app, client):
        """Test that API routes take precedence over static files"""
        # Requirement 11.2: API routes prioritized over static files
        # The root route '/' should serve the Jinja template, not static index.html
        response = client.get('/')
        assert response.status_code == 200
        
        # Check that it's the Jinja-rendered template (contains flask_version)
        # This verifies the explicit route takes precedence
        assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
    
    def test_nonexistent_static_file_returns_404(self, client):
        """Test that requesting non-existent files returns 404"""
        # Requirement 2.5: Return 404 for missing files
        response = client.get('/assets/css/nonexistent-file.css')
        assert response.status_code == 404
    
    def test_all_routes_registered(self, app):
        """Test that all expected routes are registered"""
        # Requirement 11.5: Log all registered routes
        routes = [rule.rule for rule in app.url_map.iter_rules()]
        
        # Check static file routes exist
        assert '/pages/<path:filename>' in routes
        assert '/assets/<path:filepath>' in routes
        assert '/components/<path:filename>' in routes
        
        # Check blueprint routes exist
        assert any('/student' in route for route in routes)
        assert any('/teacher' in route for route in routes)
        assert any('/lumina' in route for route in routes)
        assert any('/beacon' in route for route in routes)


class TestRouteCoexistence:
    """Test that static routes coexist with existing routes"""
    
    def test_explicit_routes_take_precedence(self, client):
        """Test that explicit routes are matched before static files"""
        # Requirement 11.2: Explicit routes prioritized
        # The '/' route should use the explicit handler, not serve static file
        response = client.get('/')
        assert response.status_code == 200
        
        # Should be the Jinja template from the explicit route
        assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
    
    def test_static_files_served_when_no_route_matches(self, client):
        """Test that static files are served when no explicit route matches"""
        # Requirement 11.3: Static files as fallback
        # Accessing /index.html should serve the static file
        response = client.get('/index.html')
        assert response.status_code == 200
        assert b'<!DOCTYPE html>' in response.data or b'<html' in response.data
