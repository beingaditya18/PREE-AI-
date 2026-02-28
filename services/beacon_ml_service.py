"""
Beacon ML Service for dropout risk prediction.

This service provides machine learning capabilities for predicting student dropout risk
using RandomForest classifier. It generates synthetic training data, trains the model,
and provides risk predictions with score normalization and SHAP explanations.

Requirements: 8.5, 8.6, 8.11, 8.12, 8.13, 8.14
"""

import os
import numpy as np
import pandas as pd
import logging
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
import joblib
import shap

# Configure logging
logger = logging.getLogger(__name__)


class BeaconMLService:
    """
    Machine learning service for student dropout risk prediction.
    Uses RandomForest with StandardScaler and SHAP explainer.
    
    Requirements: 8.5, 8.6
    """
    
    def __init__(self, model_path='backend/models/beacon_model.pkl'):
        """
        Initialize the Beacon ML service with RandomForest and StandardScaler.
        
        Args:
            model_path: Path to save/load the trained model
            
        Requirements: 8.5, 8.6
        """
        self.model_path = model_path
        self.scaler_path = model_path.replace('.pkl', '_scaler.pkl')
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.scaler = StandardScaler()
        self.explainer = None
        self.feature_names = [
            'attendance_rate',      # 0-100
            'avg_marks',            # 0-100
            'assignment_completion', # 0-100
            'streak_days',          # 0-30
            'safe_room_engagement', # 0-10
            'mindshield_alerts',    # 0-5
            'integrity_flags'       # 0-3
        ]
    
    def generate_training_data(self, n_samples=1000):
        """
        Generate synthetic training dataset with realistic feature distributions.
        
        Creates correlated features that simulate real student engagement patterns:
        - Low attendance correlates with higher dropout risk
        - Low assignment completion correlates with higher dropout risk
        - Low marks correlate with higher dropout risk
        - High integrity flags correlate with higher dropout risk
        - High mindshield alerts correlate with higher dropout risk
        
        Feature ranges match spec:
        - attendance_rate: 0-100
        - avg_marks: 0-100
        - assignment_completion: 0-100
        - streak_days: 0-30
        - safe_room_engagement: 0-10
        - mindshield_alerts: 0-5
        - integrity_flags: 0-3
        
        Args:
            n_samples: Number of samples to generate (default: 1000)
        
        Returns:
            tuple: (X_train, X_test, y_train, y_test)
        
        Requirements: 8.5
        """
        np.random.seed(42)  # For reproducibility
        
        # Create a more balanced dataset with distinct risk groups
        # 30% high-risk, 40% medium-risk, 30% low-risk
        n_high_risk = int(n_samples * 0.3)
        n_medium_risk = int(n_samples * 0.4)
        n_low_risk = n_samples - n_high_risk - n_medium_risk
        
        # High-risk students (poor engagement)
        high_risk_attendance = np.random.uniform(40, 65, n_high_risk)  # Low attendance
        high_risk_marks = np.random.uniform(30, 55, n_high_risk)  # Low marks
        high_risk_completion = np.random.uniform(30, 60, n_high_risk)  # Low completion
        high_risk_streak = np.random.uniform(0, 10, n_high_risk)  # Low streak
        high_risk_engagement = np.random.uniform(0, 3, n_high_risk)  # Low engagement
        high_risk_alerts = np.random.uniform(3, 5, n_high_risk)  # High alerts
        high_risk_flags = np.random.uniform(2, 3, n_high_risk)  # High flags
        
        # Medium-risk students (moderate engagement)
        medium_risk_attendance = np.random.uniform(65, 85, n_medium_risk)  # Moderate attendance
        medium_risk_marks = np.random.uniform(55, 75, n_medium_risk)  # Moderate marks
        medium_risk_completion = np.random.uniform(60, 85, n_medium_risk)  # Moderate completion
        medium_risk_streak = np.random.uniform(10, 20, n_medium_risk)  # Moderate streak
        medium_risk_engagement = np.random.uniform(3, 7, n_medium_risk)  # Moderate engagement
        medium_risk_alerts = np.random.uniform(1, 3, n_medium_risk)  # Moderate alerts
        medium_risk_flags = np.random.uniform(0, 2, n_medium_risk)  # Moderate flags
        
        # Low-risk students (good engagement)
        low_risk_attendance = np.random.uniform(85, 100, n_low_risk)  # High attendance
        low_risk_marks = np.random.uniform(75, 95, n_low_risk)  # High marks
        low_risk_completion = np.random.uniform(85, 100, n_low_risk)  # High completion
        low_risk_streak = np.random.uniform(20, 30, n_low_risk)  # High streak
        low_risk_engagement = np.random.uniform(7, 10, n_low_risk)  # High engagement
        low_risk_alerts = np.random.uniform(0, 1, n_low_risk)  # Low alerts
        low_risk_flags = np.random.uniform(0, 0.5, n_low_risk)  # Very low flags
        
        # Combine all groups
        attendance_rate = np.concatenate([high_risk_attendance, medium_risk_attendance, low_risk_attendance])
        avg_marks = np.concatenate([high_risk_marks, medium_risk_marks, low_risk_marks])
        assignment_completion = np.concatenate([high_risk_completion, medium_risk_completion, low_risk_completion])
        streak_days = np.concatenate([high_risk_streak, medium_risk_streak, low_risk_streak])
        safe_room_engagement = np.concatenate([high_risk_engagement, medium_risk_engagement, low_risk_engagement])
        mindshield_alerts = np.concatenate([high_risk_alerts, medium_risk_alerts, low_risk_alerts])
        integrity_flags = np.concatenate([high_risk_flags, medium_risk_flags, low_risk_flags])
        
        # Create labels (1 for high-risk dropout, 0 for low/medium risk)
        dropout_risk = np.concatenate([
            np.ones(n_high_risk, dtype=int),  # High-risk = dropout
            np.zeros(n_medium_risk + n_low_risk, dtype=int)  # Medium/low-risk = no dropout
        ])
        
        # Shuffle the data
        indices = np.random.permutation(n_samples)
        attendance_rate = attendance_rate[indices]
        avg_marks = avg_marks[indices]
        assignment_completion = assignment_completion[indices]
        streak_days = streak_days[indices]
        safe_room_engagement = safe_room_engagement[indices]
        mindshield_alerts = mindshield_alerts[indices]
        integrity_flags = integrity_flags[indices]
        dropout_risk = dropout_risk[indices]
        
        # Create feature matrix (in spec order)
        X = np.column_stack([
            attendance_rate,
            avg_marks,
            assignment_completion,
            streak_days,
            safe_room_engagement,
            mindshield_alerts,
            integrity_flags
        ])
        
        y = dropout_risk
        
        # Split into train and test sets (80/20 split)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        
        return X_train, X_test, y_train, y_test
    
    def train_model(self):
        """
        Train RandomForest classifier on synthetic data with StandardScaler.
        Initialize SHAP TreeExplainer after training.
        
        Trains a RandomForestClassifier with 100 estimators and evaluates
        performance on test set. Saves the trained model and scaler to disk.
        
        Returns:
            dict: Training results containing:
                - model_path: Path to saved model
                - accuracy: Test set accuracy
                - precision: Test set precision
                - recall: Test set recall
                - f1: Test set F1 score
                - feature_importance: Dictionary of feature importances
        
        Requirements: 8.5, 8.6
        """
        # Generate training data
        X_train, X_test, y_train, y_test = self.generate_training_data()
        
        # Fit scaler on training data
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        # Train RandomForest classifier
        self.model.fit(X_train_scaled, y_train)
        
        # Initialize SHAP TreeExplainer after training
        self.explainer = shap.TreeExplainer(self.model)
        
        # Evaluate on test set
        y_pred = self.model.predict(X_test_scaled)
        
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred, zero_division=0)
        recall = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)
        
        # Get feature importances
        feature_importance = dict(zip(self.feature_names, self.model.feature_importances_))
        
        # Save model and scaler to disk
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        joblib.dump(self.model, self.model_path)
        joblib.dump(self.scaler, self.scaler_path)
        
        logger.info(f"Model trained successfully. Accuracy: {accuracy:.3f}, F1: {f1:.3f}")
        
        return {
            'model_path': self.model_path,
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1': f1,
            'feature_importance': feature_importance
        }
    
    def load_model(self):
        """
        Load trained model and scaler from disk.
        Initialize SHAP explainer if model is loaded.
        
        Returns:
            bool: True if model loaded successfully, False otherwise
        
        Requirements: 8.5, 8.6
        """
        if os.path.exists(self.model_path) and os.path.exists(self.scaler_path):
            self.model = joblib.load(self.model_path)
            self.scaler = joblib.load(self.scaler_path)
            # Initialize SHAP explainer
            self.explainer = shap.TreeExplainer(self.model)
            logger.info("Model and scaler loaded successfully")
            return True
        logger.warning("Model or scaler file not found")
        return False
    
    def predict_risk(self, student_features):
        """
        Predict dropout risk for a student.
        
        Takes student engagement metrics and returns normalized risk score (0-100)
        and risk level classification. Features are scaled using StandardScaler
        before prediction.
        
        Args:
            student_features: Dictionary containing:
                - attendance_rate: float (0-100)
                - avg_marks: float (0-100)
                - assignment_completion: float (0-100)
                - streak_days: int (0-30)
                - safe_room_engagement: int (0-10)
                - mindshield_alerts: int (0-5)
                - integrity_flags: int (0-3)
        
        Returns:
            dict: Prediction results containing:
                - risk_score: float (0-100)
                - risk_level: str ('low', 'medium', 'high')
                - probability: float (0.0-1.0) - probability of dropout
        
        Requirements: 8.11, 8.12
        """
        try:
            # Load model if not already loaded
            if self.model is None:
                if not self.load_model():
                    # If model doesn't exist, train it
                    self.train_model()
            
            # Convert feature dict to numpy array with 7 features (in spec order)
            features = np.array([[
                student_features.get('attendance_rate', 0.0),
                student_features.get('avg_marks', 0.0),
                student_features.get('assignment_completion', 0.0),
                student_features.get('streak_days', 0),
                student_features.get('safe_room_engagement', 0),
                student_features.get('mindshield_alerts', 0),
                student_features.get('integrity_flags', 0)
            ]])
            
            # Scale features using trained scaler
            features_scaled = self.scaler.transform(features)
            
            # Get prediction probability using trained model
            probability = self.model.predict_proba(features_scaled)[0][1]  # Probability of dropout (class 1)
            
            # Calculate risk score (0-100)
            risk_score = probability * 100
            
            # Classify risk level
            risk_level = self.get_risk_level(risk_score)
            
            return {
                'risk_score': risk_score,
                'risk_level': risk_level,
                'probability': probability
            }
            
        except Exception as e:
            # Return default safe values on error
            logger.error(f"Error predicting risk: {str(e)}")
            return {
                'risk_score': 50.0,  # Medium risk as default
                'risk_level': 'medium',
                'probability': 0.5
            }
    
    def get_risk_level(self, risk_score):
        """
        Classify risk score as low/medium/high.
        
        Maps risk score to risk level category according to spec:
        - LOW: 0-30
        - MEDIUM: 31-60
        - HIGH: 61-100
        
        Args:
            risk_score: Risk score (0-100)
        
        Returns:
            str: Risk level ('low', 'medium', 'high')
        
        Requirements: 8.12
        """
        if risk_score <= 30:
            return 'low'
        elif risk_score <= 60:
            return 'medium'
        else:
            return 'high'
    
    def explain_prediction(self, student_features):
        """
        Generate SHAP values for feature importance using SHAP explainer.
        
        Uses SHAP TreeExplainer to compute feature importance and returns
        the top 5 features sorted by absolute importance.
        
        Args:
            student_features: Dictionary containing:
                - attendance_rate: float (0-100)
                - avg_marks: float (0-100)
                - assignment_completion: float (0-100)
                - streak_days: int (0-30)
                - safe_room_engagement: int (0-10)
                - mindshield_alerts: int (0-5)
                - integrity_flags: int (0-3)
        
        Returns:
            list: Top 5 features sorted by absolute importance, each containing:
                - feature: str (feature name)
                - importance: float (SHAP value)
                - value: float (actual feature value)
        
        Requirements: 8.7, 8.13
        """
        try:
            # Load model if not already loaded
            if self.model is None:
                if not self.load_model():
                    # If model doesn't exist, train it
                    self.train_model()
            
            # Convert feature dict to numpy array (in spec order)
            features = np.array([[
                student_features.get('attendance_rate', 0.0),
                student_features.get('avg_marks', 0.0),
                student_features.get('assignment_completion', 0.0),
                student_features.get('streak_days', 0),
                student_features.get('safe_room_engagement', 0),
                student_features.get('mindshield_alerts', 0),
                student_features.get('integrity_flags', 0)
            ]])
            
            # Scale features
            features_scaled = self.scaler.transform(features)
            
            # Generate SHAP values for feature importance
            shap_values = self.explainer.shap_values(features_scaled)
            
            # For binary classification, shap_values might be a list [class_0, class_1]
            # We want the SHAP values for the positive class (dropout risk)
            if isinstance(shap_values, list):
                shap_values = shap_values[1]  # Class 1 (dropout)
            
            # Get SHAP values for this prediction (first row)
            shap_vals = shap_values[0] if len(shap_values.shape) > 1 else shap_values
            
            # Create list of features with their SHAP values
            feature_importance = []
            for i, feature_name in enumerate(self.feature_names):
                feature_importance.append({
                    'feature': feature_name,
                    'importance': float(shap_vals[i]),
                    'value': float(features[0][i])
                })
            
            # Return top 5 features sorted by absolute importance
            feature_importance.sort(key=lambda x: abs(x['importance']), reverse=True)
            return feature_importance[:5]
            
        except Exception as e:
            logger.error(f"Error generating SHAP explanations: {str(e)}")
            # Return empty list on error
            return []
    
    def generate_recommendations(self, shap_values):
        """
        Generate actionable recommendations based on SHAP values.
        
        Creates specific recommendations for the top 3 risk factors identified
        by SHAP analysis. Provides actionable suggestions for attendance, marks,
        assignments, streak, and alerts.
        
        Args:
            shap_values: List of dicts with 'feature', 'importance', and 'value' keys
                        (output from explain_prediction method)
        
        Returns:
            list: Actionable recommendations (strings) for top 3 risk factors
        
        Requirements: 8.14
        """
        recommendations = []
        
        # Generate recommendations for top 3 risk factors
        for i, item in enumerate(shap_values[:3]):
            feature = item['feature']
            value = item['value']
            importance = item['importance']
            
            # Only generate recommendations for negative factors (positive SHAP = higher risk)
            if importance > 0:
                if feature == 'attendance_rate':
                    if value < 70:
                        recommendations.append(
                            f"Improve attendance - currently at {value:.1f}%. Aim for at least 85% attendance."
                        )
                    else:
                        recommendations.append(
                            f"Maintain consistent attendance - currently at {value:.1f}%."
                        )
                
                elif feature == 'avg_marks':
                    if value < 60:
                        recommendations.append(
                            f"Focus on improving test scores - current average is {value:.1f}%. "
                            "Consider additional practice and tutoring."
                        )
                    else:
                        recommendations.append(
                            f"Work on strengthening weak topics - current average is {value:.1f}%."
                        )
                
                elif feature == 'assignment_completion':
                    if value < 70:
                        recommendations.append(
                            f"Complete pending assignments - currently at {value:.1f}% completion. "
                            "Set daily goals to catch up."
                        )
                    else:
                        recommendations.append(
                            f"Maintain assignment completion rate - currently at {value:.1f}%."
                        )
                
                elif feature == 'streak_days':
                    if value < 15:
                        recommendations.append(
                            f"Build a consistent study streak - current streak is {int(value)} days. "
                            "Try to study daily for at least 30 minutes."
                        )
                    else:
                        recommendations.append(
                            f"Keep up your study streak - currently at {int(value)} days!"
                        )
                
                elif feature == 'safe_room_engagement':
                    if value < 5:
                        recommendations.append(
                            f"Increase engagement with Safe Room resources - current level is {int(value)}/10. "
                            "Participate in discussions and activities."
                        )
                    else:
                        recommendations.append(
                            f"Continue engaging with Safe Room - current level is {int(value)}/10."
                        )
                
                elif feature == 'mindshield_alerts':
                    if value > 2:
                        recommendations.append(
                            f"Address {int(value)} MindShield alerts. "
                            "Speak with a counselor about stress management and well-being."
                        )
                    else:
                        recommendations.append(
                            "Monitor your well-being and reach out if you need support."
                        )
                
                elif feature == 'integrity_flags':
                    if value > 0:
                        recommendations.append(
                            f"Address {int(value)} integrity concern(s). "
                            "Maintain academic honesty and seek help when needed."
                        )
        
        # If we have fewer than 3 recommendations, add general ones
        if len(recommendations) < 3:
            recommendations.append(
                "Stay connected with teachers and peers for support."
            )
        if len(recommendations) < 3:
            recommendations.append(
                "Set weekly goals and track your progress regularly."
            )
        
        return recommendations[:3]  # Return top 3 recommendations


# Singleton instance for easy access
_beacon_service = None


def get_beacon_service():
    """
    Get or create the singleton Beacon ML service instance.
    
    Returns:
        BeaconMLService: The service instance
    """
    global _beacon_service
    if _beacon_service is None:
        _beacon_service = BeaconMLService()
    return _beacon_service
