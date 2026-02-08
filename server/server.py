import asyncio
import websockets
import json
from datetime import datetime
from auth import register_user, login_user

# Store connected clients with their usernames
clients = {}  # {websocket: username}
authenticated_users = set()  # Track authenticated users

async def broadcast_user_list():
    """Send updated user list to all clients"""
    user_list = list(clients.values())
    message = json.dumps({
        'type': 'user_list',
        'users': user_list
    })
    if clients:
        await asyncio.gather(
            *[client.send(message) for client in clients.keys()],
            return_exceptions=True
        )

async def handle_client(websocket):
    """Handle a client connection"""
    username = None
    is_authenticated = False
    
    try:
        async for message in websocket:
            data = json.loads(message)
            msg_type = data.get('type')
            
            if msg_type == 'register':
                # User registration
                username = data.get('username')
                password = data.get('password')
                success, message = register_user(username, password)
                
                response = {
                    'type': 'register_response',
                    'success': success,
                    'message': message
                }
                await websocket.send(json.dumps(response))
                
            elif msg_type == 'login':
                # User login
                username = data.get('username')
                password = data.get('password')
                success, message = login_user(username, password)
                
                if success:
                    is_authenticated = True
                    authenticated_users.add(username)
                
                response = {
                    'type': 'login_response',
                    'success': success,
                    'message': message,
                    'username': username if success else None
                }
                await websocket.send(json.dumps(response))
                
            elif msg_type == 'join':
                # User joining chat (must be authenticated)
                if not is_authenticated:
                    await websocket.send(json.dumps({
                        'type': 'error',
                        'message': 'Not authenticated'
                    }))
                    continue
                
                username = data.get('username')
                clients[websocket] = username
                print(f"{username} connected. Total clients: {len(clients)}")
                
                # Broadcast updated user list
                await broadcast_user_list()
                
            elif msg_type == 'message':
                # Regular message
                if not is_authenticated:
                    continue
                    
                print(f"Message from {data.get('username')}: {data.get('text')}")
                
                # Broadcast to all clients
                if clients:
                    await asyncio.gather(
                        *[client.send(json.dumps(data)) for client in clients.keys()],
                        return_exceptions=True
                    )
            
            elif msg_type == 'private_message':
                # Private message to specific user
                if not is_authenticated:
                    continue
                    
                recipient = data.get('recipient')
                print(f"Private message from {data.get('username')} to {recipient}")
                
                # Send to recipient and sender
                for ws, user in clients.items():
                    if user == recipient or user == data.get('username'):
                        try:
                            await ws.send(json.dumps(data))
                        except:
                            pass
            
    except websockets.exceptions.ConnectionClosed:
        print(f"Client disconnected: {username}")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        if websocket in clients:
            username = clients[websocket]
            del clients[websocket]
            authenticated_users.discard(username)
            print(f"{username} removed. Total clients: {len(clients)}")
            # Broadcast updated user list
            await broadcast_user_list()

async def main():
    """Start the WebSocket server"""
    server = await websockets.serve(handle_client, "localhost", 8080)
    print("WebSocket server running on ws://localhost:8080")
    print("Authentication enabled - users must register/login")
    await server.wait_closed()

if __name__ == "__main__":
    asyncio.run(main())
