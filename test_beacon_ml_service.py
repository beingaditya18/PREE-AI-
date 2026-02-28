"""
Test suite for Beacon ML Service.

Tests the machine learning service for dropout risk prediction including
training data generation, model training, predictions, and risk classification.
"""

import os
import sys
import numpy as np

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.beacon_ml_service import BeaconMLService, get_beacon_service


def test_generate_training_data():
    """Test synthetic training data generation."""
    print("\n=== Testing Training Data Generation ===")
    
    service = BeaconMLService()
    X_train, X_test, y_train, y_test = service.generate_training_data(n_samples=1000)
    
    # Check shapes
    assert X_train.shape[0] == 800, f"Expected 800 training samples, got {X_train.shape[0]}"
    assert X_test.shape[0] == 200, f"Expected 200 test samples, got {X_test.shape[0]}"
    assert X_train.shape[1] == 7, f"Expected 7 features, got {X_train.shape[1]}"
    
    # Check feature ranges (all should be normalized to 0-1)
    assert np.all(X_train >= 0) and np.all(X_train <= 1), "Features should be in range [0, 1]"
    assert np.all(X_test >= 0) and np.all(X_test <= 1), "Features should be in range [0, 1]"
    
    # Check target values (binary: 0 or 1)
    assert set(np.unique(y_train)).issubset({0, 1}), "Target should be binary (0 or 1)"
    assert set(np.unique(y_test)).issubset({0, 1}), "Target should be binary (0 or 1)"
    
    print(f"✓ Training data shape: {X_train.shape}")
    print(f"✓ Test data shape: {X_test.shape}")
    print(f"✓ Feature ranges valid: [0, 1]")
    print(f"✓ Target distribution - Train: {np.bincount(y_train)}, Test: {np.bincount(y_test)}")


def test_train_model():
    """Test model training and evaluation."""
    print("\n=== Testing Model Training ===")
    
    service = BeaconMLService(model_path='backend/models/test_beacon_model.pkl')
    results = service.train_model()
    
    # Check results structure
    assert 'model_path' in results, "Results should contain model_path"
    assert 'accuracy' in results, "Results should contain accuracy"
    assert 'precision' in results, "Results should contain precision"
    assert 'recall' in results, "Results should contain recall"
    assert 'f1' in results, "Results should contain f1"
    assert 'feature_importance' in results, "Results should contain feature_importance"
    
    # Check metrics are reasonable
    assert 0 <= results['accuracy'] <= 1, "Accuracy should be between 0 and 1"
    assert 0 <= results['precision'] <= 1, "Precision should be between 0 and 1"
    assert 0 <= results['recall'] <= 1, "Recall should be between 0 and 1"
    assert 0 <= results['f1'] <= 1, "F1 should be between 0 and 1"
    
    # Check feature importance
    assert len(results['feature_importance']) == 7, "Should have 7 feature importances"
    importance_sum = sum(results['feature_importance'].values())
    assert abs(importance_sum - 1.0) < 0.01, "Feature importances should sum to ~1.0"
    
    # Check model file was created
    assert os.path.exists(results['model_path']), "Model file should be created"
    
    print(f"✓ Model trained successfully")
    print(f"✓ Accuracy: {results['accuracy']:.3f}")
    print(f"✓ Precision: {results['precision']:.3f}")
    print(f"✓ Recall: {results['recall']:.3f}")
    print(f"✓ F1 Score: {results['f1']:.3f}")
    print(f"✓ Feature importances:")
    for feature, importance in sorted(results['feature_importance'].items(), 
                                     key=lambda x: x[1], reverse=True):
        print(f"  - {feature}: {importance:.3f}")
    
    # Cleanup test model
    if os.path.exists(results['model_path']):
        os.remove(results['model_path'])


def test_predict_risk_high_risk():
    """Test risk prediction for high-risk student."""
    print("\n=== Testing High-Risk Prediction ===")
    
    service = BeaconMLService(model_path='backend/models/test_beacon_model.pkl')
    service.train_model()
    
    # High-risk student: low attendance, low completion, low marks, high alerts
    high_risk_features = {
        'attendance_rate': 0.3,  # 30% attendance
        'assignment_completion': 0.2,  # 20% completion
        'avg_marks': 35,  # Low marks
        'safe_room_engagement': 2,  # Low engagement
        'mindshield_alerts': 15,  # High alerts
        'streak_days': 5,  # Low streak
        'integrity_flags': 8  # High flags
    }
    
    result = service.predict_risk(high_risk_features)
    
    # Check result structure
    assert 'risk_score' in result, "Result should contain risk_score"
    assert 'risk_level' in result, "Result should contain risk_level"
    assert 'probability' in result, "Result should contain probability"
    
    # Check value ranges
    assert 0 <= result['risk_score'] <= 100, "Risk score should be between 0 and 100"
    assert result['risk_level'] in ['low', 'medium', 'high', 'critical'], \
        "Risk level should be valid category"
    assert 0 <= result['probability'] <= 1, "Probability should be between 0 and 1"
    
    # High-risk student should have elevated risk
    assert result['risk_score'] > 40, "High-risk student should have score > 40"
    
    print(f"✓ Risk Score: {result['risk_score']:.2f}")
    print(f"✓ Risk Level: {result['risk_level']}")
    print(f"✓ Probability: {result['probability']:.3f}")
    
    # Cleanup
    if os.path.exists('backend/models/test_beacon_model.pkl'):
        os.remove('backend/models/test_beacon_model.pkl')


def test_predict_risk_low_risk():
    """Test risk prediction for low-risk student."""
    print("\n=== Testing Low-Risk Prediction ===")
    
    service = BeaconMLService(model_path='backend/models/test_beacon_model.pkl')
    service.train_model()
    
    # Low-risk student: high attendance, high completion, high marks, low alerts
    low_risk_features = {
        'attendance_rate': 0.95,  # 95% attendance
        'assignment_completion': 0.90,  # 90% completion
        'avg_marks': 85,  # High marks
        'safe_room_engagement': 20,  # Good engagement
        'mindshield_alerts': 0,  # No alerts
        'streak_days': 60,  # Good streak
        'integrity_flags': 0  # No flags
    }
    
    result = service.predict_risk(low_risk_features)
    
    # Check result structure
    assert 'risk_score' in result, "Result should contain risk_score"
    assert 'risk_level' in result, "Result should contain risk_level"
    assert 'probability' in result, "Result should contain probability"
    
    # Low-risk student should have low risk score
    assert result['risk_score'] < 60, "Low-risk student should have score < 60"
    
    print(f"✓ Risk Score: {result['risk_score']:.2f}")
    print(f"✓ Risk Level: {result['risk_level']}")
    print(f"✓ Probability: {result['probability']:.3f}")
    
    # Cleanup
    if os.path.exists('backend/models/test_beacon_model.pkl'):
        os.remove('backend/models/test_beacon_model.pkl')


def test_classify_risk_level():
    """Test risk level classification."""
    print("\n=== Testing Risk Level Classification ===")
    
    service = BeaconMLService()
    
    # Test all risk levels
    assert service.classify_risk_level(10) == 'low', "Score 10 should be low"
    assert service.classify_risk_level(24) == 'low', "Score 24 should be low"
    assert service.classify_risk_level(25) == 'medium', "Score 25 should be medium"
    assert service.classify_risk_level(49) == 'medium', "Score 49 should be medium"
    assert service.classify_risk_level(50) == 'high', "Score 50 should be high"
    assert service.classify_risk_level(74) == 'high', "Score 74 should be high"
    assert service.classify_risk_level(75) == 'critical', "Score 75 should be critical"
    assert service.classify_risk_level(100) == 'critical', "Score 100 should be critical"
    
    print("✓ Low risk: 0-24")
    print("✓ Medium risk: 25-49")
    print("✓ High risk: 50-74")
    print("✓ Critical risk: 75-100")


def test_model_persistence():
    """Test model saving and loading."""
    print("\n=== Testing Model Persistence ===")
    
    model_path = 'backend/models/test_persistence_model.pkl'
    
    # Train and save model
    service1 = BeaconMLService(model_path=model_path)
    service1.train_model()
    
    # Create new service and load model
    service2 = BeaconMLService(model_path=model_path)
    loaded = service2.load_model()
    
    assert loaded, "Model should load successfully"
    assert service2.model is not None, "Model should be loaded"
    
    # Test prediction with loaded model
    test_features = {
        'attendance_rate': 0.8,
        'assignment_completion': 0.75,
        'avg_marks': 70,
        'safe_room_engagement': 15,
        'mindshield_alerts': 3,
        'streak_days': 30,
        'integrity_flags': 1
    }
    
    result = service2.predict_risk(test_features)
    assert 'risk_score' in result, "Loaded model should make predictions"
    
    print(f"✓ Model saved to: {model_path}")
    print(f"✓ Model loaded successfully")
    print(f"✓ Prediction with loaded model: {result['risk_score']:.2f}")
    
    # Cleanup
    if os.path.exists(model_path):
        os.remove(model_path)


def test_singleton_service():
    """Test singleton service accessor."""
    print("\n=== Testing Singleton Service ===")
    
    service1 = get_beacon_service()
    service2 = get_beacon_service()
    
    assert service1 is service2, "Should return same instance"
    
    print("✓ Singleton pattern working correctly")


def run_all_tests():
    """Run all test functions."""
    print("=" * 60)
    print("BEACON ML SERVICE TEST SUITE")
    print("=" * 60)
    
    try:
        test_generate_training_data()
        test_train_model()
        test_predict_risk_high_risk()
        test_predict_risk_low_risk()
        test_classify_risk_level()
        test_model_persistence()
        test_singleton_service()
        
        print("\n" + "=" * 60)
        print("✓ ALL TESTS PASSED")
        print("=" * 60)
        return True
        
    except AssertionError as e:
        print(f"\n✗ TEST FAILED: {e}")
        return False
    except Exception as e:
        print(f"\n✗ ERROR: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    success = run_all_tests()
    sys.exit(0 if success else 1)
