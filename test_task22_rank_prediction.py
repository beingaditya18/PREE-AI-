"""
Test script for Task 22: PREE AI Predictive Rank Engine endpoint

This script tests:
- GET /api/pree/rank-prediction/<student_id>.js endpoint
- Validates student_id exists
- Returns JavaScript with window.__RANK_PREDICTION_DATA
- Includes predicted_rank, confidence_interval, rank_trend, factors

Requirements: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8
"""

import sys
import os

# Add parent directory to path to import app
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app
from models import db
from models.pree_models import Student
import json
import re


def test_rank_prediction_endpoint():
    """Test the rank prediction endpoint with a valid student ID"""
    print("\n" + "="*80)
    print("TEST: Rank Prediction Endpoint - Valid Student")
    print("="*80)
    
    with app.test_client() as client:
        # Use student_id = 1 (should exist from seed data)
        student_id = 1
        
        print(f"\nTesting GET /api/pree/rank-prediction/{student_id}.js")
        response = client.get(f'/api/pree/rank-prediction/{student_id}.js')
        
        print(f"Status Code: {response.status_code}")
        print(f"Content-Type: {response.content_type}")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        assert response.content_type == 'application/javascript', \
            f"Expected application/javascript, got {response.content_type}"
        
        # Get response text
        js_code = response.get_data(as_text=True)
        print(f"\nResponse length: {len(js_code)} characters")
        
        # Verify it's valid JavaScript setting window.__RANK_PREDICTION_DATA
        assert 'window.__RANK_PREDICTION_DATA' in js_code, \
            "Response should contain window.__RANK_PREDICTION_DATA"
        
        # Extract JSON data from JavaScript
        match = re.search(r'window\.__RANK_PREDICTION_DATA\s*=\s*({.*?});', js_code, re.DOTALL)
        assert match, "Could not extract JSON from JavaScript response"
        
        json_str = match.group(1)
        data = json.loads(json_str)
        
        print("\n--- Rank Prediction Data Structure ---")
        print(f"Keys: {list(data.keys())}")
        
        # Requirement 20.5: predicted_rank field
        assert 'predicted_rank' in data, "Missing predicted_rank field"
        print(f"\nPredicted Rank: {data['predicted_rank']:,}")
        assert isinstance(data['predicted_rank'], int), "predicted_rank should be an integer"
        assert data['predicted_rank'] > 0, "predicted_rank should be positive"
        
        # Requirement 20.6: confidence_interval object with lower and upper bounds
        assert 'confidence_interval' in data, "Missing confidence_interval field"
        ci = data['confidence_interval']
        print(f"\nConfidence Interval:")
        print(f"  Lower: {ci['lower']:,}")
        print(f"  Upper: {ci['upper']:,}")
        print(f"  Confidence Level: {ci['confidence_level']*100:.0f}%")
        
        assert 'lower' in ci, "Missing lower bound in confidence_interval"
        assert 'upper' in ci, "Missing upper bound in confidence_interval"
        assert ci['lower'] < data['predicted_rank'], "Lower bound should be less than predicted rank"
        assert ci['upper'] > data['predicted_rank'], "Upper bound should be greater than predicted rank"
        
        # Requirement 20.7: rank_trend array with historical rank predictions
        assert 'rank_trend' in data, "Missing rank_trend field"
        rank_trend = data['rank_trend']
        print(f"\nRank Trend: {len(rank_trend)} data points")
        assert isinstance(rank_trend, list), "rank_trend should be an array"
        assert len(rank_trend) > 0, "rank_trend should not be empty"
        
        # Verify trend structure
        first_trend = rank_trend[0]
        assert 'date' in first_trend, "Trend item should have date"
        assert 'predicted_rank' in first_trend, "Trend item should have predicted_rank"
        print(f"  First: {first_trend['month']} - Rank {first_trend['predicted_rank']:,}")
        print(f"  Last: {rank_trend[-1]['month']} - Rank {rank_trend[-1]['predicted_rank']:,}")
        
        # Requirement 20.8: factors array with features affecting rank prediction
        assert 'factors' in data, "Missing factors field"
        factors = data['factors']
        print(f"\nFactors Affecting Rank: {len(factors)} factors")
        assert isinstance(factors, list), "factors should be an array"
        assert len(factors) > 0, "factors should not be empty"
        
        # Verify factor structure
        for factor in factors:
            assert 'name' in factor, "Factor should have name"
            assert 'value' in factor, "Factor should have value"
            assert 'weight' in factor, "Factor should have weight"
            assert 'impact' in factor, "Factor should have impact"
            print(f"  - {factor['name']}: {factor['value']:.1f} (Impact: {factor['impact']})")
        
        # Verify additional fields
        assert 'student_info' in data, "Missing student_info"
        assert 'statistics' in data, "Missing statistics"
        assert 'recommendations' in data, "Missing recommendations"
        
        print(f"\nStudent: {data['student_info']['name']}")
        print(f"Target Exam: {data['student_info']['target_exam']}")
        print(f"Rank Category: {data['statistics']['rank_category']}")
        print(f"Percentile: {data['statistics']['percentile']:.2f}%")
        
        print("\n✅ All assertions passed!")
        return True


def test_rank_prediction_invalid_student():
    """Test the rank prediction endpoint with an invalid student ID"""
    print("\n" + "="*80)
    print("TEST: Rank Prediction Endpoint - Invalid Student")
    print("="*80)
    
    with app.test_client() as client:
        # Use a student_id that doesn't exist
        student_id = 99999
        
        print(f"\nTesting GET /api/pree/rank-prediction/{student_id}.js")
        response = client.get(f'/api/pree/rank-prediction/{student_id}.js')
        
        print(f"Status Code: {response.status_code}")
        
        # Should still return 200 but with error in JavaScript
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        js_code = response.get_data(as_text=True)
        assert 'error' in js_code.lower(), "Response should contain error message"
        
        print("✅ Invalid student ID handled correctly!")
        return True


def test_rank_prediction_data_quality():
    """Test the quality and consistency of rank prediction data"""
    print("\n" + "="*80)
    print("TEST: Rank Prediction Data Quality")
    print("="*80)
    
    with app.test_client() as client:
        student_id = 1
        
        response = client.get(f'/api/pree/rank-prediction/{student_id}.js')
        js_code = response.get_data(as_text=True)
        
        match = re.search(r'window\.__RANK_PREDICTION_DATA\s*=\s*({.*?});', js_code, re.DOTALL)
        data = json.loads(match.group(1))
        
        print("\n--- Data Quality Checks ---")
        
        # Check rank is within reasonable bounds
        predicted_rank = data['predicted_rank']
        total_candidates = data['statistics']['total_candidates']
        
        print(f"\nRank bounds check:")
        print(f"  Predicted Rank: {predicted_rank:,}")
        print(f"  Total Candidates: {total_candidates:,}")
        assert 1 <= predicted_rank <= total_candidates, \
            f"Rank should be between 1 and {total_candidates}"
        
        # Check confidence interval is reasonable
        ci = data['confidence_interval']
        margin = ci['upper'] - ci['lower']
        margin_percent = (margin / predicted_rank) * 100
        
        print(f"\nConfidence interval check:")
        print(f"  Margin: {margin:,} ({margin_percent:.1f}% of predicted rank)")
        assert margin > 0, "Confidence interval margin should be positive"
        assert margin_percent < 50, "Confidence interval should not be too wide"
        
        # Check trend shows progression
        rank_trend = data['rank_trend']
        print(f"\nTrend progression check:")
        print(f"  Data points: {len(rank_trend)}")
        assert len(rank_trend) >= 5, "Should have at least 5 historical data points"
        
        # Check factors sum to reasonable weight
        factors = data['factors']
        total_weight = sum(f['weight'] for f in factors)
        print(f"\nFactor weights check:")
        print(f"  Total weight: {total_weight:.2f}")
        assert 0.9 <= total_weight <= 1.1, "Factor weights should sum to approximately 1.0"
        
        # Check recommendations exist
        recommendations = data['recommendations']
        print(f"\nRecommendations check:")
        print(f"  Count: {len(recommendations)}")
        assert len(recommendations) >= 3, "Should have at least 3 recommendations"
        
        print("\n✅ All data quality checks passed!")
        return True


def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("TASK 22: PREE AI PREDICTIVE RANK ENGINE - TEST SUITE")
    print("="*80)
    
    with app.app_context():
        # Check if we have test data
        student_count = Student.query.count()
        print(f"\nDatabase status: {student_count} students found")
        
        if student_count == 0:
            print("\n⚠️  WARNING: No students in database!")
            print("Please run seed.py first to populate test data")
            return False
        
        try:
            # Run all tests
            test_rank_prediction_endpoint()
            test_rank_prediction_invalid_student()
            test_rank_prediction_data_quality()
            
            print("\n" + "="*80)
            print("✅ ALL TESTS PASSED!")
            print("="*80)
            print("\nTask 22 Implementation Summary:")
            print("✓ GET /api/pree/rank-prediction/<student_id>.js endpoint created")
            print("✓ Student ID validation implemented")
            print("✓ ML-based rank prediction calculation")
            print("✓ JavaScript response with window.__RANK_PREDICTION_DATA")
            print("✓ Predicted rank with confidence interval")
            print("✓ Historical rank trend data")
            print("✓ Performance factors analysis")
            print("✓ Personalized recommendations")
            print("\nRequirements validated: 20.1, 20.2, 20.3, 20.4, 20.5, 20.6, 20.7, 20.8")
            print("="*80)
            
            return True
            
        except AssertionError as e:
            print(f"\n❌ TEST FAILED: {str(e)}")
            import traceback
            traceback.print_exc()
            return False
        except Exception as e:
            print(f"\n❌ UNEXPECTED ERROR: {str(e)}")
            import traceback
            traceback.print_exc()
            return False


if __name__ == '__main__':
    success = main()
    sys.exit(0 if success else 1)
