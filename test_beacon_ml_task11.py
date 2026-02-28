"""
Test script for Task 11: Beacon ML Service Implementation

This script tests the BeaconMLService implementation including:
- Model training with RandomForest and StandardScaler
- Risk prediction with feature scaling
- SHAP explanations
- Recommendation generation
"""

import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from services.beacon_ml_service import BeaconMLService
import numpy as np

def test_beacon_ml_service():
    """Test the Beacon ML service implementation."""
    
    print("=" * 60)
    print("Testing Beacon ML Service - Task 11")
    print("=" * 60)
    
    # Initialize service
    print("\n1. Initializing BeaconMLService...")
    service = BeaconMLService(model_path='backend/models/test_beacon_model.pkl')
    print("   ✓ Service initialized")
    print(f"   - Feature names: {service.feature_names}")
    print(f"   - Model: RandomForestClassifier with 100 estimators")
    print(f"   - Scaler: StandardScaler")
    
    # Train model
    print("\n2. Training model...")
    results = service.train_model()
    print("   ✓ Model trained successfully")
    print(f"   - Accuracy: {results['accuracy']:.3f}")
    print(f"   - Precision: {results['precision']:.3f}")
    print(f"   - Recall: {results['recall']:.3f}")
    print(f"   - F1 Score: {results['f1']:.3f}")
    print(f"   - Model saved to: {results['model_path']}")
    
    # Test with high-risk student
    print("\n3. Testing risk prediction - High-risk student...")
    high_risk_features = {
        'attendance_rate': 55.0,
        'avg_marks': 45.0,
        'assignment_completion': 40.0,
        'streak_days': 5,
        'safe_room_engagement': 2,
        'mindshield_alerts': 4,
        'integrity_flags': 2
    }
    
    prediction = service.predict_risk(high_risk_features)
    print("   ✓ Prediction completed")
    print(f"   - Risk Score: {prediction['risk_score']:.2f}")
    print(f"   - Risk Level: {prediction['risk_level']}")
    print(f"   - Probability: {prediction['probability']:.3f}")
    
    # Test SHAP explanations
    print("\n4. Testing SHAP explanations...")
    shap_values = service.explain_prediction(high_risk_features)
    print("   ✓ SHAP values generated")
    print(f"   - Top 5 features by importance:")
    for i, item in enumerate(shap_values, 1):
        print(f"     {i}. {item['feature']}: {item['importance']:.4f} (value: {item['value']:.2f})")
    
    # Test recommendations
    print("\n5. Testing recommendation generation...")
    recommendations = service.generate_recommendations(shap_values)
    print("   ✓ Recommendations generated")
    print(f"   - Top 3 recommendations:")
    for i, rec in enumerate(recommendations, 1):
        print(f"     {i}. {rec}")
    
    # Test with low-risk student
    print("\n6. Testing risk prediction - Low-risk student...")
    low_risk_features = {
        'attendance_rate': 92.0,
        'avg_marks': 85.0,
        'assignment_completion': 95.0,
        'streak_days': 25,
        'safe_room_engagement': 8,
        'mindshield_alerts': 0,
        'integrity_flags': 0
    }
    
    prediction = service.predict_risk(low_risk_features)
    print("   ✓ Prediction completed")
    print(f"   - Risk Score: {prediction['risk_score']:.2f}")
    print(f"   - Risk Level: {prediction['risk_level']}")
    print(f"   - Probability: {prediction['probability']:.3f}")
    
    # Test with medium-risk student
    print("\n7. Testing risk prediction - Medium-risk student...")
    medium_risk_features = {
        'attendance_rate': 75.0,
        'avg_marks': 65.0,
        'assignment_completion': 70.0,
        'streak_days': 15,
        'safe_room_engagement': 5,
        'mindshield_alerts': 2,
        'integrity_flags': 1
    }
    
    prediction = service.predict_risk(medium_risk_features)
    print("   ✓ Prediction completed")
    print(f"   - Risk Score: {prediction['risk_score']:.2f}")
    print(f"   - Risk Level: {prediction['risk_level']}")
    print(f"   - Probability: {prediction['probability']:.3f}")
    
    # Test risk level classification
    print("\n8. Testing risk level classification...")
    test_scores = [15, 45, 75]
    for score in test_scores:
        level = service.get_risk_level(score)
        print(f"   - Score {score} → Level: {level}")
    
    print("\n" + "=" * 60)
    print("All tests completed successfully!")
    print("=" * 60)
    
    # Cleanup test model
    import os
    if os.path.exists('backend/models/test_beacon_model.pkl'):
        os.remove('backend/models/test_beacon_model.pkl')
    if os.path.exists('backend/models/test_beacon_model_scaler.pkl'):
        os.remove('backend/models/test_beacon_model_scaler.pkl')
    print("\nTest model files cleaned up.")

if __name__ == '__main__':
    test_beacon_ml_service()
