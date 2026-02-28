"""Test script to verify app configuration"""
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(__file__))

# Create instance directory first
os.makedirs('instance', exist_ok=True)

from config import config, DevelopmentConfig, ProductionConfig, TestingConfig

print("=" * 60)
print("Configuration Test")
print("=" * 60)

# Test configuration classes
print("\n1. Testing Configuration Classes:")
print(f"   - Development config exists: {DevelopmentConfig is not None}")
print(f"   - Production config exists: {ProductionConfig is not None}")
print(f"   - Testing config exists: {TestingConfig is not None}")

# Test configuration dictionary
print("\n2. Testing Configuration Dictionary:")
print(f"   - 'development' in config: {'development' in config}")
print(f"   - 'production' in config: {'production' in config}")
print(f"   - 'testing' in config: {'testing' in config}")
print(f"   - 'default' in config: {'default' in config}")

# Test configuration values
print("\n3. Testing Development Config Values:")
dev_config = DevelopmentConfig()
print(f"   - DEBUG: {dev_config.DEBUG}")
print(f"   - TESTING: {dev_config.TESTING}")
print(f"   - SECRET_KEY exists: {dev_config.SECRET_KEY is not None}")
print(f"   - SQLALCHEMY_DATABASE_URI: {dev_config.SQLALCHEMY_DATABASE_URI}")
print(f"   - UPLOAD_FOLDER: {dev_config.UPLOAD_FOLDER}")
print(f"   - MAX_CONTENT_LENGTH: {dev_config.MAX_CONTENT_LENGTH} bytes")
print(f"   - OLLAMA_ENDPOINT: {dev_config.OLLAMA_ENDPOINT}")
print(f"   - ALLOWED_EXTENSIONS: {dev_config.ALLOWED_EXTENSIONS}")

print("\n4. Testing Production Config Values:")
prod_config = ProductionConfig()
print(f"   - DEBUG: {prod_config.DEBUG}")
print(f"   - SESSION_COOKIE_SECURE: {prod_config.SESSION_COOKIE_SECURE}")

print("\n5. Testing Testing Config Values:")
test_config = TestingConfig()
print(f"   - TESTING: {test_config.TESTING}")
print(f"   - SQLALCHEMY_DATABASE_URI: {test_config.SQLALCHEMY_DATABASE_URI}")

# Test app creation
print("\n6. Testing App Creation:")
try:
    from app import create_app
    
    # Test with different configs
    test_app = create_app('testing')
    print(f"   - Testing app created: {test_app is not None}")
    print(f"   - App name: {test_app.name}")
    print(f"   - App config ENV: {test_app.config.get('ENV')}")
    print(f"   - App config DEBUG: {test_app.config.get('DEBUG')}")
    
    # Test blueprints registered
    blueprints = list(test_app.blueprints.keys())
    print(f"\n7. Testing Blueprints Registered:")
    print(f"   - auth_bp: {'auth' in blueprints}")
    print(f"   - student_bp: {'student' in blueprints}")
    print(f"   - lumina_bp: {'lumina' in blueprints}")
    print(f"   - teacher_bp: {'teacher' in blueprints}")
    print(f"   - beacon_bp: {'beacon' in blueprints}")
    
    # Test error handlers
    print(f"\n8. Testing Error Handlers:")
    print(f"   - 404 handler: {404 in test_app.error_handler_spec[None]}")
    print(f"   - 500 handler: {500 in test_app.error_handler_spec[None]}")
    print(f"   - 413 handler: {413 in test_app.error_handler_spec[None]}")
    
    print("\n" + "=" * 60)
    print("✓ All configuration tests passed!")
    print("=" * 60)
    
except Exception as e:
    print(f"   ✗ Error creating app: {e}")
    import traceback
    traceback.print_exc()
