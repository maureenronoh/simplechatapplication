import json
import bcrypt
import os

USERS_FILE = 'users.json'

def load_users():
    """Load users from file"""
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'r') as f:
            return json.load(f)
    return {}

def save_users(users):
    """Save users to file"""
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=2)

def hash_password(password):
    """Hash a password"""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(password, hashed):
    """Verify a password against its hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def register_user(username, password):
    """Register a new user"""
    users = load_users()
    
    if username in users:
        return False, "Username already exists"
    
    if len(password) < 6:
        return False, "Password must be at least 6 characters"
    
    users[username] = {
        'password': hash_password(password),
        'created_at': str(json.dumps({}))
    }
    
    save_users(users)
    return True, "Registration successful"

def login_user(username, password):
    """Login a user"""
    users = load_users()
    
    if username not in users:
        return False, "Invalid username or password"
    
    if verify_password(password, users[username]['password']):
        return True, "Login successful"
    
    return False, "Invalid username or password"
