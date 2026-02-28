# Health Check Implementation - Task 36.1

## Overview

Comprehensive health check service and endpoint for the EduGuard AI backend that monitors all critical system components.

## Implementation

### Files Created

1. **`services/health_check_service.py`** - Health check service with component checks
2. **`test_task36_simple.py`** - Unit tests for health check service
3. **`test_health_endpoint_manual.py`** - Manual endpoint testing script

### Files Modified

1. **`app.py`** - Updated `/health` endpoint to use comprehensive health check service

## Features

### Health Check Components

The health check service monitors four critical components:

#### 1. Database Connection
- Tests database connectivity with a simple query (`SELECT 1`)
- Returns healthy if query succeeds
- Returns unhealthy if connection fails or query times out

#### 2. Ollama Service
- Checks Ollama API availability at configured endpoint
- Makes HTTP request to `/api/tags` endpoint
- Returns healthy if Ollama responds with 200 status
- Returns unhealthy if connection refused, timeout, or non-200 status

#### 3. Chroma Vector Database
- Verifies Chroma directory exists
- Checks directory is readable and writable
- Returns healthy if directory is accessible
- Returns unhealthy if directory missing or inaccessible

#### 4. Disk Space
- Checks available disk space
- Default threshold: 1GB free space required
- Returns healthy if free space >= threshold
- Returns unhealthy if free space < threshold

### API Endpoint

**Endpoint:** `GET /health`

**Response Format:**
```json
{
  "status": "healthy" | "unhealthy",
  "healthy": true | false,
  "timestamp": "2026-02-22T10:30:00Z",
  "components": {
    "database": {
      "status": "healthy" | "unhealthy",
      "healthy": true | false,
      "message": "Database connection successful"
    },
    "ollama": {
      "status": "healthy" | "unhealthy",
      "healthy": true | false,
      "message": "Ollama service is running",
      "endpoint": "http://localhost:11434"
    },
    "chroma": {
      "status": "healthy" | "unhealthy",
      "healthy": true | false,
      "message": "Chroma directory is accessible",
      "path": "./chroma_db"
    },
    "disk_space": {
      "status": "healthy" | "unhealthy",
      "healthy": true | false,
      "message": "Sufficient disk space available",
      "free_gb": 54.29
    }
  }
}
```

**HTTP Status Codes:**
- `200 OK` - All components are healthy
- `503 Service Unavailable` - One or more components are unhealthy

### Service Architecture

The health check service follows the singleton pattern used by other services in the codebase:

```python
from services.health_check_service import get_health_check_service

# Initialize with Flask app
health_service = get_health_check_service(app)

# Get overall health status
health_status = health_service.get_overall_health()
```

### Individual Check Methods

Each component has its own check method that can be called independently:

```python
service = HealthCheckService(app)

# Check individual components
db_status = service.check_database()
ollama_status = service.check_ollama()
chroma_status = service.check_chroma()
disk_status = service.check_disk_space(threshold_gb=1.0)
```

## Testing

### Unit Tests

Run the unit tests:
```bash
python test_task36_simple.py
```

**Test Coverage:**
- Service import and initialization
- Disk space check functionality
- Chroma directory check (exists and accessible)
- Ollama check structure validation
- Overall health response structure
- Health logic (overall status matches component statuses)

### Manual Endpoint Test

1. Start the Flask application:
```bash
python app.py
```

2. In another terminal, run the manual test:
```bash
python test_health_endpoint_manual.py
```

Or use curl:
```bash
curl http://localhost:5000/health
```

## Configuration

The health check service uses configuration from `config.py`:

- `OLLAMA_ENDPOINT` - Ollama API endpoint (default: `http://localhost:11434`)
- `CHROMA_PERSIST_DIR` - Chroma database directory (default: `./chroma_db`)
- `SQLALCHEMY_DATABASE_URI` - Database connection string

## Error Handling

All health check methods include comprehensive error handling:

- **Database errors** - Catches connection errors, query timeouts, and SQL exceptions
- **Ollama errors** - Handles connection refused, timeouts, and HTTP errors
- **Chroma errors** - Catches file system errors and permission issues
- **Disk space errors** - Handles OS-level errors when checking disk usage

All errors are logged using the application logger for debugging.

## Use Cases

### 1. Deployment Health Checks
Use the `/health` endpoint for:
- Kubernetes liveness probes
- Load balancer health checks
- Container orchestration readiness checks

### 2. Monitoring and Alerting
Monitor the endpoint to:
- Detect service degradation
- Alert on component failures
- Track system availability

### 3. Debugging
Use individual check methods to:
- Diagnose specific component issues
- Verify configuration
- Test service connectivity

## Example Responses

### All Healthy
```json
{
  "status": "healthy",
  "healthy": true,
  "timestamp": "2026-02-22T15:46:30.343745Z",
  "components": {
    "database": {
      "status": "healthy",
      "healthy": true,
      "message": "Database connection successful"
    },
    "ollama": {
      "status": "healthy",
      "healthy": true,
      "message": "Ollama service is running",
      "endpoint": "http://localhost:11434"
    },
    "chroma": {
      "status": "healthy",
      "healthy": true,
      "message": "Chroma directory is accessible",
      "path": "./chroma_db"
    },
    "disk_space": {
      "status": "healthy",
      "healthy": true,
      "message": "Sufficient disk space available",
      "free_gb": 54.29
    }
  }
}
```
**HTTP Status:** 200 OK

### Ollama Service Down
```json
{
  "status": "unhealthy",
  "healthy": false,
  "timestamp": "2026-02-22T15:46:30.343745Z",
  "components": {
    "database": {
      "status": "healthy",
      "healthy": true,
      "message": "Database connection successful"
    },
    "ollama": {
      "status": "unhealthy",
      "healthy": false,
      "message": "Cannot connect to Ollama service",
      "endpoint": "http://localhost:11434"
    },
    "chroma": {
      "status": "healthy",
      "healthy": true,
      "message": "Chroma directory is accessible",
      "path": "./chroma_db"
    },
    "disk_space": {
      "status": "healthy",
      "healthy": true,
      "message": "Sufficient disk space available",
      "free_gb": 54.29
    }
  }
}
```
**HTTP Status:** 503 Service Unavailable

## Requirements Satisfied

✅ **36.1** - Create comprehensive health check endpoint
- ✅ Implement GET /health route
- ✅ Check database connection status
- ✅ Check Ollama service availability
- ✅ Check Chroma service status
- ✅ Check disk space availability
- ✅ Return 200 if all healthy, 503 if any unhealthy
- ✅ Return JSON with status of each component

## Future Enhancements

Potential improvements for future iterations:

1. **Response Time Metrics** - Add response time for each component check
2. **Historical Data** - Track health check history and trends
3. **Configurable Thresholds** - Make disk space threshold configurable via environment variable
4. **Additional Checks** - Add checks for:
   - Memory usage
   - CPU usage
   - Network connectivity
   - External API dependencies
5. **Health Check Caching** - Cache results for a short period to reduce load
6. **Detailed Ollama Info** - Include available models and version information
7. **Chroma Collection Stats** - Include number of documents and collections

## Conclusion

The health check implementation provides a robust monitoring solution for the EduGuard AI backend, enabling reliable deployment, monitoring, and debugging of the system.
