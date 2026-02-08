import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [authError, setAuthError] = useState('');
  const [messages, setMessages] = useState({});
  const [inputMessage, setInputMessage] = useState('');
  const [ws, setWs] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedUser]);

  const connectWebSocket = () => {
    const websocket = new WebSocket('ws://localhost:8080');

    websocket.onopen = () => {
      console.log('Connected to server');
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'register_response') {
        if (data.success) {
          setAuthMode('login');
          setAuthError('Registration successful! Please login.');
          setPassword('');
        } else {
          setAuthError(data.message);
        }
      } else if (data.type === 'login_response') {
        if (data.success) {
          setIsAuthenticated(true);
          setUsername(data.username);
          setAuthError('');
          // Send join message
          websocket.send(JSON.stringify({
            type: 'join',
            username: data.username
          }));
          setIsJoined(true);
          setSelectedUser('group');
        } else {
          setAuthError(data.message);
        }
      } else if (data.type === 'user_list') {
        setOnlineUsers(data.users.filter(u => u !== username));
      } else if (data.type === 'message' || data.type === 'private_message') {
        const chatKey = data.type === 'private_message' 
          ? (data.username === username ? data.recipient : data.username)
          : 'group';
        
        setMessages(prev => ({
          ...prev,
          [chatKey]: [...(prev[chatKey] || []), data]
        }));
      }
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    websocket.onclose = () => {
      console.log('Disconnected from server');
    };

    setWs(websocket);
  };

  useEffect(() => {
    connectWebSocket();
  }, []);

  const handleAuth = (e) => {
    e.preventDefault();
    setAuthError('');
    
    if (!username.trim() || !password.trim()) {
      setAuthError('Please enter username and password');
      return;
    }

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: authMode,
        username: username.trim(),
        password: password
      }));
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (inputMessage.trim() && ws && ws.readyState === WebSocket.OPEN) {
      const message = {
        type: selectedUser === 'group' ? 'message' : 'private_message',
        username,
        text: inputMessage,
        timestamp: new Date().toLocaleTimeString(),
        recipient: selectedUser !== 'group' ? selectedUser : null
      };
      ws.send(JSON.stringify(message));
      setInputMessage('');
    }
  };

  const getAvatar = (name) => {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#43e97b', '#fa709a'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (!isAuthenticated) {
    return (
      <div className="app">
        <div className="join-container">
          <h1>💬 Mohs WhatsApp</h1>
          <div className="auth-tabs">
            <button 
              className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
            >
              Login
            </button>
            <button 
              className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => { setAuthMode('register'); setAuthError(''); }}
            >
              Register
            </button>
          </div>
          <form onSubmit={handleAuth}>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="username-input"
            />
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="username-input"
            />
            {authError && (
              <div className={`auth-message ${authError.includes('successful') ? 'success' : 'error'}`}>
                {authError}
              </div>
            )}
            <button type="submit" className="join-button">
              {authMode === 'login' ? 'Login' : 'Register'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const currentMessages = messages[selectedUser] || [];

  return (
    <div className="app">
      <div className="whatsapp-container">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebar-header">
            <div className="user-profile">
              <div className="avatar" style={{ backgroundColor: getAvatar(username) }}>
                {username.charAt(0).toUpperCase()}
              </div>
              <span className="username-text">{username}</span>
            </div>
          </div>
          
          <div className="contacts-list">
            <div 
              className={`contact-item ${selectedUser === 'group' ? 'active' : ''}`}
              onClick={() => setSelectedUser('group')}
            >
              <div className="avatar group-avatar">👥</div>
              <div className="contact-info">
                <div className="contact-name">Group Chat</div>
                <div className="contact-status">Everyone</div>
              </div>
            </div>
            
            {onlineUsers.map((user, index) => (
              <div 
                key={index}
                className={`contact-item ${selectedUser === user ? 'active' : ''}`}
                onClick={() => setSelectedUser(user)}
              >
                <div className="avatar" style={{ backgroundColor: getAvatar(user) }}>
                  {user.charAt(0).toUpperCase()}
                </div>
                <div className="contact-info">
                  <div className="contact-name">{user}</div>
                  <div className="contact-status">
                    <span className="online-dot"></span> Online
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="chat-area">
          {selectedUser ? (
            <>
              <div className="chat-header">
                <div className="chat-header-info">
                  <div className="avatar" style={{ 
                    backgroundColor: selectedUser === 'group' ? '#25D366' : getAvatar(selectedUser) 
                  }}>
                    {selectedUser === 'group' ? '👥' : selectedUser.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="chat-title">
                      {selectedUser === 'group' ? 'Group Chat' : selectedUser}
                    </div>
                    <div className="chat-subtitle">
                      {selectedUser === 'group' 
                        ? `${onlineUsers.length + 1} participants` 
                        : 'Online'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="messages-area">
                {currentMessages.map((msg, index) => (
                  <div
                    key={index}
                    className={`message-bubble ${msg.username === username ? 'sent' : 'received'}`}
                  >
                    {msg.username !== username && selectedUser === 'group' && (
                      <div className="message-sender">{msg.username}</div>
                    )}
                    <div className="message-content">{msg.text}</div>
                    <div className="message-time">{msg.timestamp}</div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} className="message-input-area">
                <input
                  type="text"
                  placeholder="Type a message"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  className="message-input-field"
                />
                <button type="submit" className="send-btn">
                  <span className="send-icon">➤</span>
                </button>
              </form>
            </>
          ) : (
            <div className="no-chat-selected">
              <h2>Select a chat to start messaging</h2>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
