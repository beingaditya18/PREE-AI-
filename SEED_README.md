# Seed Script Documentation

## Overview

The `seed.py` script generates a comprehensive, realistic dataset for the PREE AI / EduGuard AI system. It creates correlated data that simulates real student performance patterns, enabling meaningful dashboard visualizations and ML predictions.

## What It Generates

The seed script creates:

- **45 Students** with realistic performance distribution:
  - 9 high-performers (20%): attendance 90-100%, marks 80-95%, completion 90-100%, streak 20-30 days
  - 23 medium-performers (50%): attendance 70-85%, marks 60-75%, completion 70-85%, streak 10-20 days
  - 13 at-risk students (30%): attendance 50-65%, marks 40-55%, completion 30-60%, streak 0-10 days

- **4 Teachers** (Physics, Chemistry, Maths, Biology) with 10-12 students each

- **1,350 Attendance Logs** (30 days × 45 students) with patterns matching student performance

- **12 Assignments** (3 per subject) with **~400 Submissions** correlated to student performance

- **~110 Chat Messages** (2-3 per student) with realistic questions and AI answers

- **~70 Lumina Notebooks** with:
  - ~140 source documents
  - ~1,000 text chunks
  - Embeddings stored in Chroma vector database

- **45 Beacon Risk Assessments** with ML-predicted risk scores

- **225 SHAP Values** (5 per student) explaining risk predictions

## How to Run

### Prerequisites

- Python 3.11+
- All dependencies installed (`pip install -r requirements.txt`)
- Flask app configured (database, directories)

### Execution

```bash
cd "Aditya sir/backend"
python seed.py
```

### Expected Output

```
============================================================
PREE AI - Realistic Student Dataset Generator
============================================================

This script will generate:
  • 45 students (9 high, 23 medium, 13 at-risk)
  • 4 teachers (Physics, Chemistry, Maths, Biology)
  • 30 days of attendance per student
  • 12 assignments with submissions
  • 2-3 chat messages per student
  • 1-2 Lumina notebooks per student
  • Beacon ML risk scores and SHAP values
  • All data with realistic correlations

Clearing existing test data...
[OK] Existing data cleared

Generating 45 students...
[OK] Generated 45 students
  - High-performers: 9
  - Medium-performers: 23
  - At-risk: 13

... (more output) ...

============================================================
[OK] SEED COMPLETE - All data generated successfully!
============================================================

Record counts:
  Students: 45
  Teachers: 4
  Attendance logs: 1350
  Assignments: 12
  Submissions: ~400
  Chat messages: ~110
  Lumina notebooks: ~70
  Lumina sources: ~140
  Lumina chunks: ~1000
  Risk assessments: 45
  SHAP values: 225
```

## Data Correlations

The seed script ensures realistic correlations:

- **Low attendance** → Low marks, low completion, high risk
- **Low streak** → High risk
- **High alerts** → High risk, low engagement
- **High integrity flags** → High risk
- **Assignment completion** ↔ Average marks

## Idempotency

The script is **idempotent** and safe to run multiple times:

1. Clears existing test data before seeding
2. Generates fresh data with new random values
3. Can be run repeatedly without conflicts

## Database Tables Populated

### Core Tables
- `student` - Student records with performance metrics
- `teacher` - Teacher records with subjects
- `attendance_log_spec` - Daily attendance records
- `assignment_spec` - Assignment definitions
- `submission_spec` - Student assignment submissions
- `chat_message_spec` - Student-AI chat interactions

### Lumina RAG Tables
- `lumina_notebook` - Student notebooks
- `lumina_source` - Uploaded documents
- `lumina_chunk` - Text chunks with embeddings (stored in Chroma)

### Beacon ML Tables
- `beacon_risk_assessment` - ML risk predictions
- `beacon_shap` - SHAP feature importance values

## Troubleshooting

### Issue: "Model or scaler file not found"
**Solution:** This is normal on first run. The script will train the Beacon ML model automatically.

### Issue: "Error generating SHAP explanations"
**Solution:** The script has a fallback mechanism that generates synthetic SHAP values based on feature correlations. This ensures data is always generated even if the ML service has issues.

### Issue: Unicode encoding errors
**Solution:** The script uses `[OK]` instead of checkmarks for Windows compatibility.

### Issue: Chroma warnings about HF_TOKEN
**Solution:** This is informational only. The script works without authentication, but you can set `HF_TOKEN` environment variable for faster downloads.

## Verification

After running the seed script, verify the data:

```python
from app import create_app
from models import db
from models.pree_models import Student, Teacher, BeaconRiskAssessment

app = create_app()
with app.app_context():
    print(f"Students: {Student.query.count()}")
    print(f"Teachers: {Teacher.query.count()}")
    print(f"Risk Assessments: {BeaconRiskAssessment.query.count()}")
    
    # Check risk distribution
    low = BeaconRiskAssessment.query.filter_by(risk_level='low').count()
    medium = BeaconRiskAssessment.query.filter_by(risk_level='medium').count()
    high = BeaconRiskAssessment.query.filter_by(risk_level='high').count()
    print(f"Risk distribution - Low: {low}, Medium: {medium}, High: {high}")
```

## Next Steps

After seeding:

1. Start the Flask server: `python app.py`
2. Navigate to `http://localhost:5000`
3. View student dashboards with real data
4. Test Beacon risk predictions
5. Query Lumina notebooks with RAG
6. Explore teacher dashboards

## Requirements Satisfied

This seed script satisfies the following requirements from the spec:

- **Requirement 32**: Generate realistic student dataset with performance distribution
- **Requirement 33**: Generate realistic teacher dataset with student assignments
- **Requirement 34**: Generate realistic attendance logs with correlations
- **Requirement 35**: Generate realistic assignment data with submissions
- **Requirement 36**: Generate realistic chat data
- **Requirement 37**: Generate realistic Lumina notebook data with Chroma embeddings
- **Requirement 38**: Generate realistic Beacon ML data with risk scores
- **Requirement 39**: Generate realistic SHAP explanation data
- **Requirement 40**: Implement data correlation logic throughout
