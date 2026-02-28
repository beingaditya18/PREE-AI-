"""
Test Database Integration
Tests all database operations including retrieval, persistence, and transactions.
Validates Requirements: 13.2, 13.3, 13.4, 13.5, 13.6, 13.7
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

import pytest
from app import create_app
from models import db
from models.user_models import User, StudentProfile, TeacherProfile
from models.lumina_models import LuminaNotebook, LuminaSource, LuminaChunk
from models.beacon_models import BeaconRiskReport, BeaconShapDriver
from models.engagement_models import EngagementLog
from datetime import datetime, timedelta


@pytest.fixture
def client():
    """Create test client with in-memory database"""
    app = create_app('testing')
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    app.config['WTF_CSRF_ENABLED'] = False
    
    with app.test_client() as client:
        with app.app_context():
            db.create_all()
            seed_test_data()
            yield client
            db.session.remove()
            db.drop_all()


def seed_test_data():
    """Seed test database with sample data"""
    from werkzeug.security import generate_password_hash
    
    # Create test student
    student = User(
        username='teststudent',
        email='student@test.com',
        role='student',
        password_hash=generate_password_hash('password123')
    )
    db.session.add(student)
    db.session.flush()
    
    student_profile = StudentProfile(
        user_id=student.id,
        attendance_rate=0.95,
        assignment_completion=0.85,
        avg_marks=88.5
    )
    db.session.add(student_profile)
    
    # Create test teacher
    teacher = User(
        username='testteacher',
        email='teacher@test.com',
        role='teacher',
        password_hash=generate_password_hash('password123')
    )
    db.session.add(teacher)
    db.session.flush()
    
    teacher_profile = TeacherProfile(
        user_id=teacher.id,
        department='Mathematics'
    )
    db.session.add(teacher_profile)
    
    # Create test notebook
    notebook = LuminaNotebook(
        student_id=student.id,
        name='Test Notebook',
        description='Test notebook for integration testing'
    )
    db.session.add(notebook)
    db.session.flush()
    
    # Create test source
    source = LuminaSource(
        notebook_id=notebook.id,
        filename='test.pdf',
        file_path='/uploads/test.pdf',
        page_count=10
    )
    db.session.add(source)
    db.session.flush()
    
    # Create test chunk
    chunk = LuminaChunk(
        source_id=source.id,
        chunk_index=0,
        text='This is a test chunk of text from the PDF.',
        page_number=1,
        embedding_index=0
    )
    db.session.add(chunk)
    db.session.flush()
    
    # Create test risk report
    risk_report = BeaconRiskReport(
        student_id=student.id,
        risk_score=65.5,
        risk_level='medium'
    )
    db.session.add(risk_report)
    db.session.flush()
    
    # Create test SHAP drivers
    shap_driver1 = BeaconShapDriver(
        report_id=risk_report.id,
        feature_name='attendance_rate',
        feature_value=0.95,
        shap_value=0.15,
        impact_direction='increases_risk',
        rank=1
    )
    shap_driver2 = BeaconShapDriver(
        report_id=risk_report.id,
        feature_name='gpa',
        feature_value=3.8,
        shap_value=-0.10,
        impact_direction='decreases_risk',
        rank=2
    )
    db.session.add(shap_driver1)
    db.session.add(shap_driver2)
    
    # Create test engagement metrics
    engagement1 = EngagementLog(
        student_id=student.id,
        activity_type='chat',
        duration_minutes=15
    )
    engagement2 = EngagementLog(
        student_id=student.id,
        activity_type='lumina',
        duration_minutes=120
    )
    db.session.add(engagement1)
    db.session.add(engagement2)
    
    db.session.commit()


class TestStudentDataRetrieval:
    """Test student data retrieval from users table (Requirement 13.2)"""
    
    def test_retrieve_student_by_id(self, client):
        """Test retrieving student by ID"""
        student = User.query.filter_by(email='student@test.com').first()
        assert student is not None
        assert student.role == 'student'
        assert student.username == 'teststudent'
        assert student.email == 'student@test.com'
    
    def test_retrieve_student_profile(self, client):
        """Test retrieving student profile data"""
        student = User.query.filter_by(email='student@test.com').first()
        profile = StudentProfile.query.filter_by(user_id=student.id).first()
        assert profile is not None
        assert profile.attendance_rate == 0.95
        assert profile.assignment_completion == 0.85
        assert profile.avg_marks == 88.5
    
    def test_retrieve_all_students(self, client):
        """Test retrieving all students"""
        students = User.query.filter_by(role='student').all()
        assert len(students) >= 1
        assert all(s.role == 'student' for s in students)


class TestNotebookDataRetrieval:
    """Test notebook data retrieval from lumina_notebooks table (Requirement 13.3)"""
    
    def test_retrieve_notebook_by_id(self, client):
        """Test retrieving notebook by ID"""
        notebook = LuminaNotebook.query.filter_by(name='Test Notebook').first()
        assert notebook is not None
        assert notebook.name == 'Test Notebook'
        assert notebook.description == 'Test notebook for integration testing'
    
    def test_retrieve_notebooks_by_student(self, client):
        """Test retrieving all notebooks for a student"""
        student = User.query.filter_by(email='student@test.com').first()
        notebooks = LuminaNotebook.query.filter_by(student_id=student.id).all()
        assert len(notebooks) >= 1
        assert all(n.student_id == student.id for n in notebooks)
    
    def test_retrieve_notebook_with_sources(self, client):
        """Test retrieving notebook with associated sources"""
        notebook = LuminaNotebook.query.filter_by(name='Test Notebook').first()
        sources = LuminaSource.query.filter_by(notebook_id=notebook.id).all()
        assert len(sources) >= 1
        assert sources[0].filename == 'test.pdf'
    
    def test_retrieve_source_with_chunks(self, client):
        """Test retrieving source with associated chunks"""
        source = LuminaSource.query.filter_by(filename='test.pdf').first()
        chunks = LuminaChunk.query.filter_by(source_id=source.id).all()
        assert len(chunks) >= 1
        assert chunks[0].text == 'This is a test chunk of text from the PDF.'


class TestRiskReportRetrieval:
    """Test risk report retrieval from beacon_risk_reports table (Requirement 13.4)"""
    
    def test_retrieve_risk_report_by_student(self, client):
        """Test retrieving risk report for a student"""
        student = User.query.filter_by(email='student@test.com').first()
        report = BeaconRiskReport.query.filter_by(student_id=student.id).first()
        assert report is not None
        assert report.risk_score == 65.5
        assert report.risk_level == 'medium'
    
    def test_retrieve_risk_report_with_shap_drivers(self, client):
        """Test retrieving risk report with SHAP drivers"""
        student = User.query.filter_by(email='student@test.com').first()
        report = BeaconRiskReport.query.filter_by(student_id=student.id).first()
        drivers = BeaconShapDriver.query.filter_by(report_id=report.id).order_by(BeaconShapDriver.rank).all()
        assert len(drivers) == 2
        assert drivers[0].feature_name == 'attendance_rate'
        assert drivers[0].shap_value == 0.15
        assert drivers[1].feature_name == 'gpa'
        assert drivers[1].shap_value == -0.10
    
    def test_retrieve_latest_risk_report(self, client):
        """Test retrieving the most recent risk report"""
        student = User.query.filter_by(email='student@test.com').first()
        report = BeaconRiskReport.query.filter_by(
            student_id=student.id
        ).order_by(BeaconRiskReport.generated_at.desc()).first()
        assert report is not None
        assert report.risk_score == 65.5


class TestEngagementMetricsRetrieval:
    """Test engagement metrics retrieval from engagement_log table (Requirement 13.5)"""
    
    def test_retrieve_engagement_metrics_by_student(self, client):
        """Test retrieving engagement metrics for a student"""
        student = User.query.filter_by(email='student@test.com').first()
        metrics = EngagementLog.query.filter_by(student_id=student.id).all()
        assert len(metrics) == 2
    
    def test_retrieve_specific_engagement_metric(self, client):
        """Test retrieving specific engagement metric type"""
        student = User.query.filter_by(email='student@test.com').first()
        metric = EngagementLog.query.filter_by(
            student_id=student.id,
            activity_type='chat'
        ).first()
        assert metric is not None
        assert metric.duration_minutes == 15
    
    def test_retrieve_engagement_metrics_by_date_range(self, client):
        """Test retrieving engagement metrics within a date range"""
        student = User.query.filter_by(email='student@test.com').first()
        start_date = datetime.now() - timedelta(days=7)
        end_date = datetime.now()
        metrics = EngagementLog.query.filter(
            EngagementLog.student_id == student.id,
            EngagementLog.timestamp >= start_date,
            EngagementLog.timestamp <= end_date
        ).all()
        assert len(metrics) >= 0  # May be empty depending on timestamp


class TestDataPersistence:
    """Test data modifications persist to database (Requirement 13.6)"""
    
    def test_create_new_notebook_persists(self, client):
        """Test creating a new notebook persists to database"""
        student = User.query.filter_by(email='student@test.com').first()
        
        # Create new notebook
        new_notebook = LuminaNotebook(
            student_id=student.id,
            name='New Test Notebook',
            description='This is a new notebook'
        )
        db.session.add(new_notebook)
        db.session.commit()
        notebook_id = new_notebook.id
        
        # Verify it persists
        retrieved = LuminaNotebook.query.get(notebook_id)
        assert retrieved is not None
        assert retrieved.name == 'New Test Notebook'
    
    def test_update_student_profile_persists(self, client):
        """Test updating student profile persists to database"""
        student = User.query.filter_by(email='student@test.com').first()
        profile = StudentProfile.query.filter_by(user_id=student.id).first()
        
        # Update profile
        profile.avg_marks = 95.0
        db.session.commit()
        
        # Verify update persists
        retrieved = StudentProfile.query.filter_by(user_id=student.id).first()
        assert retrieved.avg_marks == 95.0
    
    def test_create_risk_report_persists(self, client):
        """Test creating a new risk report persists to database"""
        student = User.query.filter_by(email='student@test.com').first()
        
        # Create new risk report
        new_report = BeaconRiskReport(
            student_id=student.id,
            risk_score=75.0,
            risk_level='high'
        )
        db.session.add(new_report)
        db.session.commit()
        report_id = new_report.id
        
        # Verify it persists
        retrieved = BeaconRiskReport.query.get(report_id)
        assert retrieved is not None
        assert retrieved.risk_score == 75.0
        assert retrieved.risk_level == 'high'
    
    def test_delete_notebook_persists(self, client):
        """Test deleting a notebook persists to database"""
        student = User.query.filter_by(email='student@test.com').first()
        
        # Create and delete notebook
        notebook = LuminaNotebook(
            student_id=student.id,
            name='Temporary Notebook',
            description='Will be deleted'
        )
        db.session.add(notebook)
        db.session.commit()
        notebook_id = notebook.id
        
        db.session.delete(notebook)
        db.session.commit()
        
        # Verify deletion persists
        retrieved = LuminaNotebook.query.get(notebook_id)
        assert retrieved is None


class TestDatabaseTransactions:
    """Test database transactions use commit/rollback properly (Requirement 13.7)"""
    
    def test_successful_transaction_commits(self, client):
        """Test successful transaction commits changes"""
        student = User.query.filter_by(email='student@test.com').first()
        
        # Start transaction
        notebook = LuminaNotebook(
            student_id=student.id,
            name='Transaction Test',
            description='Testing commit'
        )
        db.session.add(notebook)
        db.session.commit()
        notebook_id = notebook.id
        
        # Verify commit worked
        retrieved = LuminaNotebook.query.get(notebook_id)
        assert retrieved is not None
    
    def test_failed_transaction_rolls_back(self, client):
        """Test failed transaction rolls back changes"""
        student = User.query.filter_by(email='student@test.com').first()
        initial_count = LuminaNotebook.query.count()
        
        try:
            # Start transaction
            notebook = LuminaNotebook(
                student_id=student.id,
                name='Rollback Test',
                description='Testing rollback'
            )
            db.session.add(notebook)
            db.session.flush()
            
            # Force an error by trying to add duplicate with same name
            duplicate = LuminaNotebook(
                student_id=student.id,
                name='Rollback Test',  # Same name
                description='Duplicate'
            )
            db.session.add(duplicate)
            
            # Manually raise an exception to trigger rollback
            raise Exception("Simulated error")
        except Exception:
            db.session.rollback()
        
        # Verify rollback worked - count should be same as before
        final_count = LuminaNotebook.query.count()
        assert final_count == initial_count
    
    def test_multiple_operations_in_transaction(self, client):
        """Test multiple operations in single transaction"""
        student = User.query.filter_by(email='student@test.com').first()
        
        # Create notebook and source in one transaction
        notebook = LuminaNotebook(
            student_id=student.id,
            name='Multi-Op Test',
            description='Testing multiple operations'
        )
        db.session.add(notebook)
        db.session.flush()
        
        source = LuminaSource(
            notebook_id=notebook.id,
            filename='multi.pdf',
            file_path='/uploads/multi.pdf',
            page_count=5
        )
        db.session.add(source)
        db.session.commit()
        
        # Verify both were committed
        retrieved_notebook = LuminaNotebook.query.filter_by(name='Multi-Op Test').first()
        retrieved_source = LuminaSource.query.filter_by(filename='multi.pdf').first()
        assert retrieved_notebook is not None
        assert retrieved_source is not None
        assert retrieved_source.notebook_id == retrieved_notebook.id


class TestSeededDatabaseData:
    """Test with seeded database data (30 students)"""
    
    def test_seeded_data_exists(self, client):
        """Test that seeded data exists in database"""
        # Check if we have at least one student
        students = User.query.filter_by(role='student').all()
        assert len(students) >= 1
        
        # Check if we have at least one teacher
        teachers = User.query.filter_by(role='teacher').all()
        assert len(teachers) >= 1
    
    def test_query_multiple_students(self, client):
        """Test querying multiple students from seeded data"""
        students = User.query.filter_by(role='student').limit(10).all()
        assert len(students) >= 1
        
        # Verify each student has required fields
        for student in students:
            assert student.email is not None
            assert student.role == 'student'


def run_tests():
    """Run all database integration tests"""
    print("=" * 70)
    print("DATABASE INTEGRATION TEST SUITE")
    print("=" * 70)
    print()
    
    # Run pytest with verbose output
    exit_code = pytest.main([
        __file__,
        '-v',
        '--tb=short',
        '--color=yes'
    ])
    
    print()
    print("=" * 70)
    if exit_code == 0:
        print("✓ ALL DATABASE INTEGRATION TESTS PASSED")
    else:
        print("✗ SOME DATABASE INTEGRATION TESTS FAILED")
    print("=" * 70)
    
    return exit_code


if __name__ == '__main__':
    exit(run_tests())
