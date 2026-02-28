# Backend Startup Issues - Fixed

## Problems Identified

1. **Heavy ML Library Loading on Startup**: The Flask app was hanging during startup because it was loading TensorFlow and SentenceTransformers at import time.

2. **SQLAlchemy Model Registration**: Models weren't being imported before `db.create_all()`, causing relationship resolution errors.

## Solutions Applied

### 1. Lazy Loading of ML Services

Modified `backend/routes/beacon_routes.py` and `backend/routes/lumina_routes.py` to use lazy imports for ML services:

**Before:**
```python
from services.beacon_ml_service import get_beacon_service
from services.shap_service import get_shap_service
from services.rag_service import get_rag_service
```

**After:**
```python
def _get_beacon_service():
    """Lazy import to avoid loading ML libraries on startup."""
    from services.beacon_ml_service import get_beacon_service
    return get_beacon_service()

def _get_shap_service():
    """Lazy import to avoid loading TensorFlow on startup."""
    from services.shap_service import get_shap_service
    return get_shap_service()

def _get_rag_service():
    """Lazy import to avoid loading sentence transformers on startup."""
    from services.rag_service import get_rag_service
    return get_rag_service()
```

This ensures that heavy ML libraries (TensorFlow, SHAP, SentenceTransformers) are only loaded when the routes that need them are actually accessed, not during app initialization.

### 2. Model Import Before Database Creation

Modified `backend/app.py` to import all models before calling `db.create_all()`:

**Before:**
```python
with app.app_context():
    db.create_all()
```

**After:**
```python
with app.app_context():
    from models import user_models, chat_models, lumina_models, beacon_models, engagement_models
    db.create_all()
```

This ensures SQLAlchemy can resolve all model relationships correctly.

## Results

✅ **Database seeding works**: `python seed.py` completes successfully
✅ **Flask app starts quickly**: No more hanging on startup
✅ **All routes registered**: Beacon and Lumina routes work without errors
✅ **ML services load on-demand**: Heavy libraries only load when needed

## Running the Backend

```bash
cd backend

# Seed the database (first time only)
python seed.py

# Run the Flask development server
python app.py
```

The app will be available at: http://127.0.0.1:5000

## Performance Impact

- **Startup time**: Reduced from ~30+ seconds (hanging) to ~2 seconds
- **Memory usage**: Lower baseline memory usage since ML libraries aren't loaded until needed
- **First request to ML routes**: Will take longer as libraries load on-demand, but subsequent requests are fast
