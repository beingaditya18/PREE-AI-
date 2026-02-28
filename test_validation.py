"""
Quick test to verify form validation functionality.
"""

from utils.validation import FormValidator, ValidationError

def test_required_field_validation():
    """Test required field validation."""
    print("Testing required field validation...")
    
    # Test valid input
    try:
        result = FormValidator.validate_required_field("test value", "Test Field")
        assert result == "test value"
        print("✓ Valid input accepted")
    except ValidationError:
        print("✗ Valid input rejected")
        return False
    
    # Test empty input
    try:
        FormValidator.validate_required_field("", "Test Field")
        print("✗ Empty input accepted")
        return False
    except ValidationError as e:
        print(f"✓ Empty input rejected: {str(e)}")
    
    # Test None input
    try:
        FormValidator.validate_required_field(None, "Test Field")
        print("✗ None input accepted")
        return False
    except ValidationError as e:
        print(f"✓ None input rejected: {str(e)}")
    
    return True


def test_text_length_validation():
    """Test text length validation."""
    print("\nTesting text length validation...")
    
    # Test valid length
    try:
        result = FormValidator.validate_text_length("test", "Test Field", max_length=10)
        assert result == "test"
        print("✓ Valid length accepted")
    except ValidationError:
        print("✗ Valid length rejected")
        return False
    
    # Test too long
    try:
        FormValidator.validate_text_length("a" * 100, "Test Field", max_length=10)
        print("✗ Too long text accepted")
        return False
    except ValidationError as e:
        print(f"✓ Too long text rejected: {str(e)}")
    
    return True


def test_integer_validation():
    """Test integer validation."""
    print("\nTesting integer validation...")
    
    # Test valid integer
    try:
        result = FormValidator.validate_integer("42", "Test Field", min_value=1, max_value=100)
        assert result == 42
        print("✓ Valid integer accepted")
    except ValidationError:
        print("✗ Valid integer rejected")
        return False
    
    # Test out of range
    try:
        FormValidator.validate_integer("200", "Test Field", min_value=1, max_value=100)
        print("✗ Out of range integer accepted")
        return False
    except ValidationError as e:
        print(f"✓ Out of range integer rejected: {str(e)}")
    
    # Test invalid format
    try:
        FormValidator.validate_integer("not a number", "Test Field")
        print("✗ Invalid format accepted")
        return False
    except ValidationError as e:
        print(f"✓ Invalid format rejected: {str(e)}")
    
    return True


def test_notebook_form_validation():
    """Test notebook form validation."""
    print("\nTesting notebook form validation...")
    
    # Test valid form
    try:
        result = FormValidator.validate_notebook_form({
            'name': 'My Notebook',
            'description': 'Test description'
        })
        assert result['name'] == 'My Notebook'
        assert result['description'] == 'Test description'
        print("✓ Valid notebook form accepted")
    except ValidationError:
        print("✗ Valid notebook form rejected")
        return False
    
    # Test missing name
    try:
        FormValidator.validate_notebook_form({
            'description': 'Test description'
        })
        print("✗ Missing name accepted")
        return False
    except ValidationError as e:
        print(f"✓ Missing name rejected: {str(e)}")
    
    return True


def test_chat_form_validation():
    """Test chat form validation."""
    print("\nTesting chat form validation...")
    
    # Test valid form
    try:
        result = FormValidator.validate_chat_form({
            'question': 'What is Python?'
        })
        assert result['question'] == 'What is Python?'
        print("✓ Valid chat form accepted")
    except ValidationError:
        print("✗ Valid chat form rejected")
        return False
    
    # Test empty question
    try:
        FormValidator.validate_chat_form({
            'question': ''
        })
        print("✗ Empty question accepted")
        return False
    except ValidationError as e:
        print(f"✓ Empty question rejected: {str(e)}")
    
    return True


if __name__ == '__main__':
    print("=" * 60)
    print("Form Validation Test Suite")
    print("=" * 60)
    
    tests = [
        test_required_field_validation,
        test_text_length_validation,
        test_integer_validation,
        test_notebook_form_validation,
        test_chat_form_validation
    ]
    
    passed = 0
    failed = 0
    
    for test in tests:
        try:
            if test():
                passed += 1
            else:
                failed += 1
        except Exception as e:
            print(f"✗ Test failed with exception: {str(e)}")
            failed += 1
    
    print("\n" + "=" * 60)
    print(f"Results: {passed} passed, {failed} failed")
    print("=" * 60)
    
    if failed == 0:
        print("✓ All validation tests passed!")
    else:
        print("✗ Some validation tests failed")
