// WebSocket service for managing connections

class WebSocketService {
  constructor(url, options = {}) {
    this.url = url;
    this.options = options;
    this.ws = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = options.maxReconnectAttempts || 5;
    this.reconnectInterval = options.reconnectInterval || 3000;
    this.eventHandlers = {
      open: [],
      message: [],
      close: [],
      error: []
    };
  }

  connect() {
    try {
      this.ws = new WebSocket(this.url);
      
      this.ws.onopen = (event) => {
        this.isConnected = true;
        this.reconnectAttempts = 0; // Reset attempts on successful connection
        this.eventHandlers.open.forEach(handler => handler(event));
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.eventHandlers.message.forEach(handler => handler(data));
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
          // Still emit the raw message in case it's not JSON
          this.eventHandlers.message.forEach(handler => handler(event.data));
        }
      };

      this.ws.onclose = (event) => {
        this.isConnected = false;
        this.eventHandlers.close.forEach(handler => handler(event));
        
        // Attempt to reconnect if we haven't exceeded max attempts
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          setTimeout(() => this.connect(), this.reconnectInterval);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.eventHandlers.error.forEach(handler => handler(error));
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.isConnected = false;
    }
  }

  send(data) {
    if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  on(eventType, handler) {
    if (this.eventHandlers[eventType]) {
      this.eventHandlers[eventType].push(handler);
    }
  }

  off(eventType, handler) {
    if (this.eventHandlers[eventType]) {
      const index = this.eventHandlers[eventType].indexOf(handler);
      if (index > -1) {
        this.eventHandlers[eventType].splice(index, 1);
      }
    }
  }

  isConnected() {
    return this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

export default WebSocketService;