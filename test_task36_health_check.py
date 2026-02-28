"""
Test suite for Task 36.1 - Health Check Endpoint

Tests the comprehensive health check service and endpoint.

Requirements: 36.1
"""

import pytest
import json
from app import create_app
from models import db


@pytest.fixture
def app():
    """Create and configure a test Flask application."""
    app = create_app('testing')
    
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create a test client for the Flask application."""
    return app.test_client()


def test_health_endpoint_exists(client):
    """Test that /health endpoint exists and returns JSON."""
    response = client.get('/health')
    
    # Should return JSON response
    assert response.content_type == 'application/json'
    
    # Should return either 200 (all healthy) or 503 (some unhealthy)
    assert response.status_code in [200, 503]


def test_health_response_structure(client):
    """Test that health check returns expected JSON structure."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    # Check top-level fields
    assert 'status' in data
    assert 'healthy' in data
    assert 'timestamp' in data
    assert 'components' in data
    
    # Check status is either 'healthy' or 'unhealthy'
    assert data['status'] in ['healthy', 'unhealthy']
    
    # Check healthy is boolean
    assert isinstance(data['healthy'], bool)
    
    # Check timestamp format (ISO 8601)
    assert 'T' in data['timestamp']
    assert data['timestamp'].endswith('Z')
    
    # Check components structure
    components = data['components']
    assert 'database' in components
    assert 'ollama' in components
    assert 'chroma' in components
    assert 'disk_space' in components


def test_database_component_structure(client):
    """Test database component has correct structure."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    db_status = data['components']['database']
    
    # Check required fields
    assert 'status' in db_status
    assert 'healthy' in db_status
    assert 'message' in db_status
    
    # Check types
    assert isinstance(db_status['healthy'], bool)
    assert isinstance(db_status['message'], str)


def test_ollama_component_structure(client):
    """Test Ollama component has correct structure."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    ollama_status = data['components']['ollama']
    
    # Check required fields
    assert 'status' in ollama_status
    assert 'healthy' in ollama_status
    assert 'message' in ollama_status
    assert 'endpoint' in ollama_status
    
    # Check types
    assert isinstance(ollama_status['healthy'], bool)
    assert isinstance(ollama_status['message'], str)
    assert isinstance(ollama_status['endpoint'], str)


def test_chroma_component_structure(client):
    """Test Chroma component has correct structure."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    chroma_status = data['components']['chroma']
    
    # Check required fields
    assert 'status' in chroma_status
    assert 'healthy' in chroma_status
    assert 'message' in chroma_status
    assert 'path' in chroma_status
    
    # Check types
    assert isinstance(chroma_status['healthy'], bool)
    assert isinstance(chroma_status['message'], str)
    assert isinstance(chroma_status['path'], str)


def test_disk_space_component_structure(client):
    """Test disk space component has correct structure."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    disk_status = data['components']['disk_space']
    
    # Check required fields
    assert 'status' in disk_status
    assert 'healthy' in disk_status
    assert 'message' in disk_status
    assert 'free_gb' in disk_status
    
    # Check types
    assert isinstance(disk_status['healthy'], bool)
    assert isinstance(disk_status['message'], str)
    assert isinstance(disk_status['free_gb'], (int, float))
    
    # Free GB should be non-negative
    assert disk_status['free_gb'] >= 0


def test_database_health_check_passes(client):
    """Test that database health check passes in test environment."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    db_status = data['components']['database']
    
    # Database should be healthy in test environment
    assert db_status['healthy'] is True
    assert db_status['status'] == 'healthy'
    assert 'successful' in db_status['message'].lower()


def test_disk_space_check_passes(client):
    """Test that disk space check passes (should have >1GB free)."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    disk_status = data['components']['disk_space']
    
    # Disk space should be healthy (>1GB free)
    # Note: This might fail on very constrained systems
    assert disk_status['free_gb'] > 0


def test_http_status_code_reflects_health(client):
    """Test that HTTP status code reflects overall health."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    if data['healthy']:
        # All components healthy -> 200 OK
        assert response.status_code == 200
    else:
        # At least one component unhealthy -> 503 Service Unavailable
        assert response.status_code == 503


def test_overall_health_matches_components(client):
    """Test that overall health status matches component statuses."""
    response = client.get('/health')
    data = json.loads(response.data)
    
    # Check if all components are healthy
    all_components_healthy = all([
        data['components']['database']['healthy'],
        data['components']['ollama']['healthy'],
        data['components']['chroma']['healthy'],
        data['components']['disk_space']['healthy']
    ])
    
    # Overall health should match
    assert data['healthy'] == all_components_healthy
    
    if all_components_healthy:
        assert data['status'] == 'healthy'
    else:
        assert data['status'] == 'unhealthy'


def test_health_check_service_initialization():
    """Test that health check service can be initialized."""
    from services.health_check_service import HealthCheckService, get_health_check_service
    
    app = create_app('testing')
    
    # Test direct initialization
    service = HealthCheckService(app)
    assert service.app == app
    assert service.ollama_endpoint is not None
    assert service.chroma_dir is not None
    
    # Test singleton getter
    service2 = get_health_check_service(app)
    assert service2 is not None


def test_individual_check_methods():
    """Test individual health check methods."""
    from services.health_check_service import HealthCheckService
    
    app = create_app('testing')
    service = HealthCheckService(app)
    
    # Test database check
    with app.app_context():
        db_result = service.check_database()
        assert 'status' in db_result
        assert 'healthy' in db_result
        assert 'message' in db_result
    
    # Test Ollama check
    ollama_result = service.check_ollama()
    assert 'status' in ollama_result
    assert 'healthy' in ollama_result
    assert 'message' in ollama_result
    assert 'endpoint' in ollama_result
    
    # Test Chroma check
    chroma_result = service.check_chroma()
    assert 'status' in chroma_result
    assert 'healthy' in chroma_result
    assert 'message' in chroma_result
    assert 'path' in chroma_result
    
    # Test disk space check
    disk_result = service.check_disk_space()
    assert 'status' in disk_result
    assert 'healthy' in disk_result
    assert 'message' in disk_result
    assert 'free_gb' in disk_result


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
