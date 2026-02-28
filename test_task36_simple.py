"""
Simple test for Task 36.1 - Health Check Endpoint

Tests the health check service directly without full app initialization.

Requirements: 36.1
"""

import os
import sys
import tempfile
import shutil

# Add parent directory to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))


def test_health_check_service_import():
    """Test that health check service can be imported."""
    from services.health_check_service import HealthCheckService, get_health_check_service
    
    print("✓ Health check service imported successfully")
    return True


def test_disk_space_check():
    """Test disk space check method."""
    from services.health_check_service import HealthCheckService
    
    service = HealthCheckService()
    result = service.check_disk_space(threshold_gb=1.0)
    
    # Check structure
    assert 'status' in result, "Missing 'status' field"
    assert 'healthy' in result, "Missing 'healthy' field"
    assert 'message' in result, "Missing 'message' field"
    assert 'free_gb' in result, "Missing 'free_gb' field"
    
    # Check types
    assert isinstance(result['healthy'], bool), "healthy should be boolean"
    assert isinstance(result['free_gb'], (int, float)), "free_gb should be numeric"
    assert result['free_gb'] >= 0, "free_gb should be non-negative"
    
    print(f"✓ Disk space check passed: {result['free_gb']}GB free, status={result['status']}")
    return True


def test_chroma_check_without_app():
    """Test Chroma check method without Flask app."""
    from services.health_check_service import HealthCheckService
    
    # Create a temporary directory for testing
    with tempfile.TemporaryDirectory() as temp_dir:
        service = HealthCheckService()
        service.chroma_dir = temp_dir
        
        result = service.check_chroma()
        
        # Check structure
        assert 'status' in result, "Missing 'status' field"
        assert 'healthy' in result, "Missing 'healthy' field"
        assert 'message' in result, "Missing 'message' field"
        assert 'path' in result, "Missing 'path' field"
        
        # Should be healthy since temp_dir exists and is accessible
        assert result['healthy'] is True, "Chroma check should be healthy for accessible directory"
        assert result['status'] == 'healthy', "Status should be 'healthy'"
        
        print(f"✓ Chroma check passed: {result['message']}")
    
    # Test with non-existent directory
    service.chroma_dir = '/nonexistent/path/to/chroma'
    result = service.check_chroma()
    
    assert result['healthy'] is False, "Chroma check should be unhealthy for non-existent directory"
    assert result['status'] == 'unhealthy', "Status should be 'unhealthy'"
    
    print(f"✓ Chroma check correctly detects non-existent directory")
    return True


def test_ollama_check_structure():
    """Test Ollama check method structure."""
    from services.health_check_service import HealthCheckService
    
    service = HealthCheckService()
    service.ollama_endpoint = 'http://localhost:11434'
    
    result = service.check_ollama()
    
    # Check structure
    assert 'status' in result, "Missing 'status' field"
    assert 'healthy' in result, "Missing 'healthy' field"
    assert 'message' in result, "Missing 'message' field"
    assert 'endpoint' in result, "Missing 'endpoint' field"
    
    # Check types
    assert isinstance(result['healthy'], bool), "healthy should be boolean"
    assert isinstance(result['endpoint'], str), "endpoint should be string"
    
    print(f"✓ Ollama check structure valid: healthy={result['healthy']}, endpoint={result['endpoint']}")
    return True


def test_health_response_structure():
    """Test overall health response structure."""
    from services.health_check_service import HealthCheckService
    from flask import Flask
    from models import db
    
    # Create minimal Flask app for testing
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['OLLAMA_ENDPOINT'] = 'http://localhost:11434'
    app.config['CHROMA_PERSIST_DIR'] = tempfile.mkdtemp()
    
    db.init_app(app)
    
    with app.app_context():
        db.create_all()
        
        service = HealthCheckService(app)
        result = service.get_overall_health()
        
        # Check top-level structure
        assert 'status' in result, "Missing 'status' field"
        assert 'healthy' in result, "Missing 'healthy' field"
        assert 'timestamp' in result, "Missing 'timestamp' field"
        assert 'components' in result, "Missing 'components' field"
        
        # Check status values
        assert result['status'] in ['healthy', 'unhealthy'], "Invalid status value"
        assert isinstance(result['healthy'], bool), "healthy should be boolean"
        
        # Check timestamp format
        assert 'T' in result['timestamp'], "Timestamp should be ISO 8601 format"
        assert result['timestamp'].endswith('Z'), "Timestamp should end with 'Z'"
        
        # Check components
        components = result['components']
        assert 'database' in components, "Missing database component"
        assert 'ollama' in components, "Missing ollama component"
        assert 'chroma' in components, "Missing chroma component"
        assert 'disk_space' in components, "Missing disk_space component"
        
        # Check database component (should be healthy with in-memory DB)
        db_status = components['database']
        assert db_status['healthy'] is True, "Database should be healthy"
        assert 'message' in db_status, "Database status missing message"
        
        # Check disk space component
        disk_status = components['disk_space']
        assert 'free_gb' in disk_status, "Disk space status missing free_gb"
        assert disk_status['free_gb'] > 0, "Free GB should be positive"
        
        print(f"✓ Overall health response structure valid")
        print(f"  Status: {result['status']}")
        print(f"  Healthy: {result['healthy']}")
        print(f"  Timestamp: {result['timestamp']}")
        print(f"  Database: {components['database']['status']}")
        print(f"  Ollama: {components['ollama']['status']}")
        print(f"  Chroma: {components['chroma']['status']}")
        print(f"  Disk Space: {components['disk_space']['free_gb']}GB free")
    
    # Cleanup
    shutil.rmtree(app.config['CHROMA_PERSIST_DIR'], ignore_errors=True)
    
    return True


def test_health_logic():
    """Test that overall health correctly reflects component health."""
    from services.health_check_service import HealthCheckService
    from flask import Flask
    from models import db
    
    # Create minimal Flask app
    app = Flask(__name__)
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['OLLAMA_ENDPOINT'] = 'http://localhost:11434'
    app.config['CHROMA_PERSIST_DIR'] = tempfile.mkdtemp()
    
    db.init_app(app)
    
    with app.app_context():
        db.create_all()
        
        service = HealthCheckService(app)
        result = service.get_overall_health()
        
        # Check if overall health matches component health
        all_components_healthy = all([
            result['components']['database']['healthy'],
            result['components']['ollama']['healthy'],
            result['components']['chroma']['healthy'],
            result['components']['disk_space']['healthy']
        ])
        
        assert result['healthy'] == all_components_healthy, \
            "Overall health should match component health"
        
        if all_components_healthy:
            assert result['status'] == 'healthy', "Status should be 'healthy' when all components healthy"
        else:
            assert result['status'] == 'unhealthy', "Status should be 'unhealthy' when any component unhealthy"
        
        print(f"✓ Health logic correct: overall={result['healthy']}, all_components={all_components_healthy}")
    
    # Cleanup
    shutil.rmtree(app.config['CHROMA_PERSIST_DIR'], ignore_errors=True)
    
    return True


def main():
    """Run all tests."""
    print("=" * 60)
    print("Testing Task 36.1 - Health Check Service")
    print("=" * 60)
    
    tests = [
        ("Import health check service", test_health_check_service_import),
        ("Disk space check", test_disk_space_check),
        ("Chroma check", test_chroma_check_without_app),
        ("Ollama check structure", test_ollama_check_structure),
        ("Health response structure", test_health_response_structure),
        ("Health logic", test_health_logic),
    ]
    
    passed = 0
    failed = 0
    
    for test_name, test_func in tests:
        print(f"\n{test_name}...")
        try:
            test_func()
            passed += 1
        except Exception as e:
            print(f"✗ FAILED: {str(e)}")
            import traceback
            traceback.print_exc()
            failed += 1
    
    print("\n" + "=" * 60)
    print(f"Results: {passed} passed, {failed} failed")
    print("=" * 60)
    
    return failed == 0


if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
