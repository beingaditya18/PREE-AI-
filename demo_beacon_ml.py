"""
Demonstration script for Beacon ML Service.

Shows how to train the model and make predictions for different student profiles.
"""

import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.beacon_ml_service import get_beacon_service


def main():
    print("=" * 70)
    print("BEACON ML SERVICE DEMONSTRATION")
    print("=" * 70)
    
    # Get service instance
    service = get_beacon_service()
    
    # Train the model
    print("\n1. Training Model...")
    print("-" * 70)
    results = service.train_model()
    print(f"✓ Model trained and saved to: {results['model_path']}")
    print(f"✓ Accuracy: {results['accuracy']:.3f}")
    print(f"✓ Precision: {results['precision']:.3f}")
    print(f"✓ Recall: {results['recall']:.3f}")
    print(f"✓ F1 Score: {results['f1']:.3f}")
    
    print("\n✓ Feature Importances:")
    for feature, importance in sorted(results['feature_importance'].items(), 
                                     key=lambda x: x[1], reverse=True):
        print(f"  {feature:25s}: {importance:.3f} {'█' * int(importance * 50)}")
    
    # Test with different student profiles
    print("\n2. Making Predictions for Different Student Profiles")
    print("-" * 70)
    
    # High-risk student
    print("\n📊 Student A - High Risk Profile:")
    high_risk = {
        'attendance_rate': 0.35,
        'assignment_completion': 0.25,
        'avg_marks': 40,
        'safe_room_engagement': 3,
        'mindshield_alerts': 12,
        'streak_days': 8,
        'integrity_flags': 6
    }
    result = service.predict_risk(high_risk)
    print(f"   Attendance: {high_risk['attendance_rate']*100:.0f}%")
    print(f"   Assignment Completion: {high_risk['assignment_completion']*100:.0f}%")
    print(f"   Average Marks: {high_risk['avg_marks']:.0f}")
    print(f"   → Risk Score: {result['risk_score']:.1f}/100")
    print(f"   → Risk Level: {result['risk_level'].upper()}")
    
    # Medium-risk student
    print("\n📊 Student B - Medium Risk Profile:")
    medium_risk = {
        'attendance_rate': 0.65,
        'assignment_completion': 0.60,
        'avg_marks': 65,
        'safe_room_engagement': 12,
        'mindshield_alerts': 4,
        'streak_days': 25,
        'integrity_flags': 2
    }
    result = service.predict_risk(medium_risk)
    print(f"   Attendance: {medium_risk['attendance_rate']*100:.0f}%")
    print(f"   Assignment Completion: {medium_risk['assignment_completion']*100:.0f}%")
    print(f"   Average Marks: {medium_risk['avg_marks']:.0f}")
    print(f"   → Risk Score: {result['risk_score']:.1f}/100")
    print(f"   → Risk Level: {result['risk_level'].upper()}")
    
    # Low-risk student
    print("\n📊 Student C - Low Risk Profile:")
    low_risk = {
        'attendance_rate': 0.92,
        'assignment_completion': 0.88,
        'avg_marks': 82,
        'safe_room_engagement': 22,
        'mindshield_alerts': 1,
        'streak_days': 55,
        'integrity_flags': 0
    }
    result = service.predict_risk(low_risk)
    print(f"   Attendance: {low_risk['attendance_rate']*100:.0f}%")
    print(f"   Assignment Completion: {low_risk['assignment_completion']*100:.0f}%")
    print(f"   Average Marks: {low_risk['avg_marks']:.0f}")
    print(f"   → Risk Score: {result['risk_score']:.1f}/100")
    print(f"   → Risk Level: {result['risk_level'].upper()}")
    
    print("\n" + "=" * 70)
    print("✓ DEMONSTRATION COMPLETE")
    print("=" * 70)


if __name__ == '__main__':
    main()
