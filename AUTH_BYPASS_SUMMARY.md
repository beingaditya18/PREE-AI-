# Authentication Bypass - Demo Mode

## Changes Made

### 1. Landing Page Created
- **File**: `backend/templates/landing.html`
- Beautiful gradient landing page with feature cards
- Direct links to all major dashboards
- No authentication required

### 2. Root Route Updated
- **File**: `backend/app.py`
- Changed from redirecting to login page
- Now serves the landing page directly
- Displays Flask version

### 3. Authentication Bypassed
- **File**: `backend/routes/auth_routes.py`
- Modified `login_required` decorator
- Auto-creates session based on route parameters
- Automatically logs in users when accessing dashboards

## How It Works

When you access any protected route (like `/student/1/dashboard`), the system:
1. Checks if there's a session
2. If not, extracts the user_id from the URL
3. Automatically creates a session for that user
4. Allows access without login

## Quick Access Links

From the landing page at http://127.0.0.1:5000, you can access:

- **Student Dashboard**: http://127.0.0.1:5000/student/1/dashboard
- **Teacher Dashboard**: http://127.0.0.1:5000/teacher/31/dashboard
- **Beacon Analytics**: http://127.0.0.1:5000/beacon/teacher/31/dashboard
- **Lumina Notebooks**: http://127.0.0.1:5000/lumina/1/dashboard

## User IDs from Seed Data

The seed script created:
- **Students**: User IDs 1-30
- **Teachers**: User IDs 31-32

You can access any student dashboard by changing the ID in the URL:
- Student 1: `/student/1/dashboard`
- Student 2: `/student/2/dashboard`
- etc.

## Running the Backend

```bash
cd backend
python app.py
```

Then open: **OPEN_BACKEND_LANDING.html** in your browser

Or directly visit: http://127.0.0.1:5000

## Note

This is for **demo/development purposes only**. In production, you should:
- Re-enable proper authentication
- Implement secure session management
- Add proper authorization checks
