"""
SHAP Service for explainable AI feature importance.

This service provides SHAP (SHapley Additive exPlanations) values for machine learning
predictions, enabling interpretable explanations of dropout risk scores. It computes
feature contributions and formats them for human-readable display.

Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 17.5
"""

import numpy as np
import shap
import logging

# Configure logging
logger = logging.getLogger(__name__)


class ShapService:
    """
    Service for computing and formatting SHAP explanations.
    """
    
    def __init__(self):
        """
        Initialize the SHAP service.
        """
        self.explainer = None
        self.feature_names = [
            'attendance_rate',
            'assignment_completion',
            'avg_marks',
            'safe_room_engagement',
            'mindshield_alerts',
            'streak_days',
            'integrity_flags'
        ]
    
    def initialize_explainer(self, model, background_data):
        """
        Create SHAP TreeExplainer for tree-based models.
        
        The TreeExplainer is optimized for tree-based models like RandomForest
        and XGBoost. Background data is used to establish baseline expectations.
        
        Args:
            model: Trained tree-based model (RandomForest, XGBoost, etc.)
            background_data: numpy array of shape (n_samples, n_features)
                           Used for baseline expectations
        
        Requirements: 16.1
        """
        self.explainer = shap.TreeExplainer(model, background_data)
    
    def compute_shap_values(self, student_features):
        """
        Compute SHAP values for single prediction.
        
        SHAP values represent the contribution of each feature to the prediction.
        Positive values increase risk, negative values decrease risk.
        The sum of SHAP values equals (prediction - base_value).
        
        Args:
            student_features: numpy array of shape (1, n_features) or (n_features,)
                            Normalized feature values for a single student
        
        Returns:
            dict: SHAP computation results containing:
                - base_value: float - Expected value (baseline prediction)
                - shap_values: numpy array - SHAP value for each feature
                - feature_names: list - Names of features
        
        Raises:
            ValueError: If explainer not initialized
            Exception: If SHAP computation fails
        
        Requirements: 16.2, 17.5
        """
        if self.explainer is None:
            raise ValueError("Explainer not initialized. Call initialize_explainer() first.")
        
        try:
            # Ensure input is 2D array
            if student_features.ndim == 1:
                student_features = student_features.reshape(1, -1)
            
            # Compute SHAP values
            shap_values = self.explainer.shap_values(student_features)
            
            # For binary classification, shap_values might be a list [class_0, class_1]
            # We want the SHAP values for the positive class (dropout risk = class 1)
            if isinstance(shap_values, list):
                shap_values = shap_values[1]  # Class 1 (dropout)
            
            # Get base value (expected value)
            base_value = self.explainer.expected_value
            if isinstance(base_value, (list, np.ndarray)):
                base_value = base_value[1]  # Class 1 expected value
            
            # Extract SHAP values for single instance and ensure 1D
            if isinstance(shap_values, np.ndarray):
                if shap_values.ndim > 1:
                    shap_values = shap_values[0]  # Get first row
                # Ensure it's truly 1D
                shap_values = shap_values.flatten()
                
                # If we have double the features (binary classification output format),
                # take only the odd indices (class 1 values)
                if len(shap_values) == 2 * len(self.feature_names):
                    shap_values = shap_values[1::2]  # Take every other value starting from index 1
            
            return {
                'base_value': float(base_value),
                'shap_values': shap_values,
                'feature_names': self.feature_names
            }
            
        except Exception as e:
            # Log error and re-raise
            # Requirement 17.5: Add error logging to all service methods
            logger.error(f"Error computing SHAP values: {str(e)}")
            raise Exception(f"Failed to compute SHAP values: {str(e)}")
    
    def get_top_drivers(self, shap_values_dict, feature_values, n=5):
        """
        Extract top N features by absolute SHAP value.
        
        Ranks features by their absolute contribution to the prediction and
        returns the top N most influential features with formatted display text.
        
        Args:
            shap_values_dict: dict - Output from compute_shap_values()
            feature_values: dict - Original feature values (unnormalized)
            n: int - Number of top drivers to return (default: 5)
        
        Returns:
            list: Top N drivers, each containing:
                - feature_name: str - Name of the feature
                - feature_value: float - Original feature value
                - shap_value: float - SHAP contribution (scaled to 0-100)
                - impact_direction: str - 'increase' or 'decrease'
                - display_text: str - Human-readable explanation
                - rank: int - Rank by absolute SHAP value (1 = most important)
        
        Requirements: 16.3, 16.4, 16.5
        """
        shap_values = shap_values_dict['shap_values']
        feature_names = shap_values_dict['feature_names']
        
        # Ensure shap_values is 1D array
        if isinstance(shap_values, np.ndarray):
            if shap_values.ndim > 1:
                shap_values = shap_values.flatten()
        
        # Get absolute SHAP values for ranking
        abs_shap_values = np.abs(shap_values)
        
        # Get indices of top N features by absolute SHAP value
        top_indices = np.argsort(abs_shap_values)[::-1][:n]
        
        drivers = []
        for rank in range(len(top_indices)):
            idx = int(top_indices[rank])
            feature_name = feature_names[idx]
            shap_value = float(shap_values[idx])
            
            # Scale SHAP value to 0-100 range (multiply by 100 since base is probability)
            shap_value_scaled = shap_value * 100
            
            # Determine impact direction
            impact_direction = 'increase' if shap_value > 0 else 'decrease'
            
            # Get original feature value
            feature_value = feature_values.get(feature_name, 0.0)
            
            # Format display text
            display_text = self.format_driver_text(feature_name, shap_value_scaled, feature_value)
            
            drivers.append({
                'feature_name': feature_name,
                'feature_value': feature_value,
                'shap_value': shap_value_scaled,
                'impact_direction': impact_direction,
                'display_text': display_text,
                'rank': rank + 1
            })
        
        return drivers
    
    def format_driver_text(self, feature_name, shap_value, feature_value):
        """
        Convert feature and SHAP value to human-readable text.
        
        Creates descriptive labels that explain how each feature contributes
        to the risk score, with appropriate context based on feature type.
        
        Args:
            feature_name: str - Name of the feature
            shap_value: float - SHAP contribution (scaled to 0-100)
            feature_value: float - Original feature value
        
        Returns:
            str: Human-readable explanation
                Examples:
                - "Attendance drop: +18 risk"
                - "Strong assignment completion: -12 risk"
        
        Requirements: 16.4, 16.6
        """
        # Format SHAP value with sign
        sign = '+' if shap_value >= 0 else ''
        shap_text = f"{sign}{shap_value:.0f} risk"
        
        # Create descriptive labels based on feature name and value
        if feature_name == 'attendance_rate':
            if feature_value < 0.6:
                descriptor = "Low attendance"
            elif feature_value < 0.8:
                descriptor = "Moderate attendance"
            else:
                descriptor = "Strong attendance"
        
        elif feature_name == 'assignment_completion':
            if feature_value < 0.6:
                descriptor = "Assignment gaps"
            elif feature_value < 0.8:
                descriptor = "Moderate completion"
            else:
                descriptor = "Strong assignment completion"
        
        elif feature_name == 'avg_marks':
            if feature_value < 50:
                descriptor = "Low grades"
            elif feature_value < 70:
                descriptor = "Moderate grades"
            else:
                descriptor = "Strong grades"
        
        elif feature_name == 'safe_room_engagement':
            if feature_value < 10:
                descriptor = "Low engagement"
            elif feature_value < 20:
                descriptor = "Moderate engagement"
            else:
                descriptor = "High engagement"
        
        elif feature_name == 'mindshield_alerts':
            if feature_value > 10:
                descriptor = "High safety alerts"
            elif feature_value > 5:
                descriptor = "Moderate safety alerts"
            else:
                descriptor = "Few safety alerts"
        
        elif feature_name == 'streak_days':
            if feature_value < 20:
                descriptor = "Low streak"
            elif feature_value < 50:
                descriptor = "Moderate streak"
            else:
                descriptor = "Strong streak"
        
        elif feature_name == 'integrity_flags':
            if feature_value > 5:
                descriptor = "High integrity flags"
            elif feature_value > 2:
                descriptor = "Moderate integrity flags"
            else:
                descriptor = "Few integrity flags"
        
        else:
            descriptor = feature_name.replace('_', ' ').title()
        
        return f"{descriptor}: {shap_text}"


# Singleton instance for easy access
_shap_service = None


def get_shap_service():
    """
    Get or create the singleton SHAP service instance.
    
    Returns:
        ShapService: The service instance
    """
    global _shap_service
    if _shap_service is None:
        _shap_service = ShapService()
    return _shap_service
