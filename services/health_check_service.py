"""
Health Check Service for PREE AI

This service provides comprehensive health checks for all system components:
- Database connectivity
- Ollama service availability
- Chroma vector database status
- Disk space availability

Requirements: 36.1
"""

import os
import logging
import shutil
import requests
from typing import Dict
from datetime import datetime
from sqlalchemy import text

# Configure logging
logger = logging.getLogger(__name__)


class HealthCheckService:
    """
    Service for checking health status of all system components.
    
    Requirements: 36.1
    """
    
    def __init__(self, app=None):
        """
        Initialize health check service.
        
        Args:
            app: Flask application instance (optional)
        """
        self.app = app
        self.ollama_endpoint = None
        self.chroma_dir = None
        self.db = None
        
        if app:
            self.init_app(app)
    
    def init_app(self, app):
        """
        Initialize service with Flask app configuration.
        
        Args:
            app: Flask application instance
        """
        self.app = app
        self.ollama_endpoint = app.config.get('OLLAMA_ENDPOINT', 'http://localhost:11434')
        self.chroma_dir = app.config.get('CHROMA_PERSIST_DIR', './chroma_db')
        
        # Import db from models
        from models import db
        self.db = db
    
    def check_database(self) -> Dict:
        """
        Check database connection status with a simple query.
        
        Returns:
            Dict with status, healthy boolean, and message
            
        Requirements: 36.1
        """
        try:
            # Execute simple query to test connection
            with self.app.app_context():
                result = self.db.session.execute(text('SELECT 1'))
                result.fetchone()
            
            return {
                "status": "healthy",
                "healthy": True,
                "message": "Database connection successful"
            }
        except Exception as e:
            logger.error(f"Database health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": f"Database connection failed: {str(e)}"
            }
    
    def check_ollama(self) -> Dict:
        """
        Check Ollama service availability by testing API endpoint.
        
        Returns:
            Dict with status, healthy boolean, message, and endpoint
            
        Requirements: 36.1
        """
        try:
            # Test Ollama API endpoint
            response = requests.get(
                f"{self.ollama_endpoint}/api/tags",
                timeout=5
            )
            
            if response.status_code == 200:
                return {
                    "status": "healthy",
                    "healthy": True,
                    "message": "Ollama service is running",
                    "endpoint": self.ollama_endpoint
                }
            else:
                return {
                    "status": "unhealthy",
                    "healthy": False,
                    "message": f"Ollama returned status code {response.status_code}",
                    "endpoint": self.ollama_endpoint
                }
        except requests.exceptions.ConnectionError:
            logger.error(f"Ollama health check failed: Connection refused at {self.ollama_endpoint}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": "Cannot connect to Ollama service",
                "endpoint": self.ollama_endpoint
            }
        except requests.exceptions.Timeout:
            logger.error(f"Ollama health check failed: Request timeout at {self.ollama_endpoint}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": "Ollama service timeout",
                "endpoint": self.ollama_endpoint
            }
        except Exception as e:
            logger.error(f"Ollama health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": f"Ollama check error: {str(e)}",
                "endpoint": self.ollama_endpoint
            }
    
    def check_chroma(self) -> Dict:
        """
        Check Chroma vector database status by verifying directory exists and is accessible.
        
        Returns:
            Dict with status, healthy boolean, message, and path
            
        Requirements: 36.1
        """
        try:
            # Check if Chroma directory exists
            if not os.path.exists(self.chroma_dir):
                return {
                    "status": "unhealthy",
                    "healthy": False,
                    "message": "Chroma directory does not exist",
                    "path": self.chroma_dir
                }
            
            # Check if directory is accessible (readable and writable)
            if not os.access(self.chroma_dir, os.R_OK | os.W_OK):
                return {
                    "status": "unhealthy",
                    "healthy": False,
                    "message": "Chroma directory is not accessible",
                    "path": self.chroma_dir
                }
            
            return {
                "status": "healthy",
                "healthy": True,
                "message": "Chroma directory is accessible",
                "path": self.chroma_dir
            }
        except Exception as e:
            logger.error(f"Chroma health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": f"Chroma check error: {str(e)}",
                "path": self.chroma_dir
            }
    
    def check_disk_space(self, threshold_gb: float = 1.0) -> Dict:
        """
        Check available disk space.
        
        Args:
            threshold_gb: Minimum required free space in GB (default: 1.0)
        
        Returns:
            Dict with status, healthy boolean, message, and free_gb
            
        Requirements: 36.1
        """
        try:
            # Get disk usage statistics
            stat = shutil.disk_usage('/')
            
            # Calculate free space in GB
            free_gb = stat.free / (1024 ** 3)
            
            if free_gb >= threshold_gb:
                return {
                    "status": "healthy",
                    "healthy": True,
                    "message": f"Sufficient disk space available",
                    "free_gb": round(free_gb, 2)
                }
            else:
                return {
                    "status": "unhealthy",
                    "healthy": False,
                    "message": f"Low disk space: {round(free_gb, 2)}GB available (threshold: {threshold_gb}GB)",
                    "free_gb": round(free_gb, 2)
                }
        except Exception as e:
            logger.error(f"Disk space health check failed: {str(e)}")
            return {
                "status": "unhealthy",
                "healthy": False,
                "message": f"Disk space check error: {str(e)}",
                "free_gb": 0.0
            }
    
    def get_overall_health(self) -> Dict:
        """
        Aggregate all health checks and return overall system status.
        
        Returns:
            Dict with overall status, healthy boolean, timestamp, and component statuses
            
        Requirements: 36.1
        """
        # Run all health checks
        database_status = self.check_database()
        ollama_status = self.check_ollama()
        chroma_status = self.check_chroma()
        disk_status = self.check_disk_space()
        
        # Determine overall health
        all_healthy = all([
            database_status['healthy'],
            ollama_status['healthy'],
            chroma_status['healthy'],
            disk_status['healthy']
        ])
        
        return {
            "status": "healthy" if all_healthy else "unhealthy",
            "healthy": all_healthy,
            "timestamp": datetime.utcnow().isoformat() + 'Z',
            "components": {
                "database": database_status,
                "ollama": ollama_status,
                "chroma": chroma_status,
                "disk_space": disk_status
            }
        }


# Global instance
_health_check_service = None


def get_health_check_service(app=None):
    """
    Get or create global health check service instance.
    
    Args:
        app: Flask application instance (optional)
    
    Returns:
        HealthCheckService instance
        
    Requirements: 36.1
    """
    global _health_check_service
    
    if _health_check_service is None:
        _health_check_service = HealthCheckService(app)
    elif app and not _health_check_service.app:
        _health_check_service.init_app(app)
    
    return _health_check_service
