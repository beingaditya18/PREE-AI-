"""
Test Task 14.1: API Helper Library Implementation
Tests the api.js helper library functionality
"""

import pytest
from pathlib import Path
import re


def test_api_js_file_exists():
    """Test that api.js file exists in the correct location"""
    api_js_path = Path("assets/js/api.js")
    assert api_js_path.exists(), "api.js file should exist in assets/js directory"


def test_api_js_contains_urlparams_object():
    """Test that api.js defines URLParams object with get and getAll methods"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for URLParams object definition
    assert "const URLParams" in content or "var URLParams" in content, \
        "api.js should define URLParams object"
    
    # Check for get method
    assert re.search(r"get\s*:\s*function", content), \
        "URLParams should have a get method"
    
    # Check for getAll method
    assert re.search(r"getAll\s*:\s*function", content), \
        "URLParams should have a getAll method"


def test_api_js_contains_ui_object():
    """Test that api.js defines UI object with showToast method"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for UI object definition
    assert "const UI" in content or "var UI" in content, \
        "api.js should define UI object"
    
    # Check for showToast method
    assert re.search(r"showToast\s*:\s*function", content), \
        "UI should have a showToast method"


def test_api_js_contains_include_data_script():
    """Test that api.js defines includeDataScript function"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for includeDataScript function
    assert "function includeDataScript" in content, \
        "api.js should define includeDataScript function"
    
    # Check that it returns a Promise
    assert "return new Promise" in content, \
        "includeDataScript should return a Promise"
    
    # Check that it creates a script element
    assert "createElement('script')" in content or 'createElement("script")' in content, \
        "includeDataScript should create a script element"


def test_api_js_urlparams_uses_url_search_params():
    """Test that URLParams.get uses URLSearchParams"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    assert "URLSearchParams" in content, \
        "URLParams should use URLSearchParams API"
    
    assert "window.location.search" in content, \
        "URLParams should read from window.location.search"


def test_api_js_urlparams_decodes_values():
    """Test that URLParams.get decodes URL-encoded values"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    assert "decodeURIComponent" in content, \
        "URLParams should decode URL-encoded values"


def test_api_js_ui_creates_toast_elements():
    """Test that UI.showToast creates toast notification elements"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for toast container creation
    assert "toast-container" in content, \
        "UI.showToast should create or use a toast container"
    
    # Check for createElement
    assert "createElement" in content, \
        "UI.showToast should create DOM elements"


def test_api_js_include_data_script_appends_to_head():
    """Test that includeDataScript appends script to document head"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    assert "document.head.appendChild" in content, \
        "includeDataScript should append script to document.head"


def test_api_js_include_data_script_handles_errors():
    """Test that includeDataScript handles load errors"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for onload handler
    assert "onload" in content, \
        "includeDataScript should handle onload event"
    
    # Check for onerror handler
    assert "onerror" in content, \
        "includeDataScript should handle onerror event"
    
    # Check for reject
    assert "reject" in content, \
        "includeDataScript should reject Promise on error"


def test_index_html_loads_api_js():
    """Test that index.html includes api.js script tag"""
    index_path = Path("index.html")
    content = index_path.read_text()
    
    assert "../assets/js/api.js" in content, \
        "index.html should load api.js"


def test_key_html_files_load_api_js():
    """Test that key HTML files include api.js script tag"""
    key_files = [
        "pages/student-dashboard.html",
        "pages/teacher-dashboard.html",
        "pages/admin-dashboard.html",
    ]
    
    for file_path in key_files:
        path = Path(file_path)
        if path.exists():
            content = path.read_text()
            assert "../assets/js/api.js" in content, \
                f"{file_path} should load api.js"


def test_api_js_syntax_valid():
    """Test that api.js has valid JavaScript syntax (basic check)"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for balanced braces
    open_braces = content.count('{')
    close_braces = content.count('}')
    assert open_braces == close_braces, \
        "api.js should have balanced curly braces"
    
    # Check for balanced parentheses
    open_parens = content.count('(')
    close_parens = content.count(')')
    assert open_parens == close_parens, \
        "api.js should have balanced parentheses"


def test_api_js_ui_supports_toast_types():
    """Test that UI.showToast supports different toast types"""
    api_js_path = Path("assets/js/api.js")
    content = api_js_path.read_text()
    
    # Check for type parameter
    assert "type" in content, \
        "UI.showToast should accept a type parameter"
    
    # Check for success, error, info types
    assert "success" in content, \
        "UI.showToast should support 'success' type"
    
    assert "error" in content, \
        "UI.showToast should support 'error' type"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
