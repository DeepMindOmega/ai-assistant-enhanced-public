// Notification utility for showing messages to users

class NotificationUtils {
  static showMessage(text, type = 'info', duration = 3000) {
    // Create notification container if it doesn't exist
    let container = document.getElementById('notification-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'notification-container';
      container.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 10px;
      `;
      document.body.appendChild(container);
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
      padding: 12px 20px;
      border-radius: 8px;
      color: white;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideInRight 0.3s ease-out;
      min-width: 250px;
      max-width: 400px;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255,255,255,0.2);
      opacity: 0;
      transform: translateY(-20px);
      transition: opacity 0.3s ease, transform 0.3s ease;
    `;

    // Set background based on type
    let bgColor = '#3498db';
    switch (type) {
      case 'success':
        bgColor = 'linear-gradient(135deg, #00b09b, #96c93d)';
        break;
      case 'error':
        bgColor = 'linear-gradient(135deg, #ff416c, #ff4b2b)';
        break;
      case 'warning':
        bgColor = 'linear-gradient(135deg, #f9d423, #ff4e50)';
        break;
      case 'info':
      default:
        bgColor = 'linear-gradient(135deg, #4facfe, #00f2fe)';
    }
    
    notification.style.background = bgColor;

    // Add content
    notification.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
        <span>${text}</span>
        <button class="notification-close" style="
          background: none; 
          border: none; 
          color: white; 
          font-size: 18px; 
          cursor: pointer; 
          padding: 0 5px; 
          margin-left: 10px;
        ">&times;</button>
      </div>
    `;

    // Add close functionality
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.onclick = () => this.removeNotification(notification);

    // Add to container
    container.appendChild(notification);

    // Trigger entrance animation
    setTimeout(() => {
      notification.style.opacity = '1';
      notification.style.transform = 'translateY(0)';
    }, 10);

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.removeNotification(notification);
      }, duration);
    }
  }

  static removeNotification(notification) {
    notification.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(100%)';

    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }

  static showSuccess(text, duration = 3000) {
    this.showMessage(text, 'success', duration);
  }

  static showError(text, duration = 5000) {
    this.showMessage(text, 'error', duration);
  }

  static showWarning(text, duration = 4000) {
    this.showMessage(text, 'warning', duration);
  }

  static showInfo(text, duration = 3000) {
    this.showMessage(text, 'info', duration);
  }
}

// Add CSS animations if not present
if (!document.getElementById('notification-animations')) {
  const style = document.createElement('style');
  style.id = 'notification-animations';
  style.textContent = `
    @keyframes slideInRight {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOutRight {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
}

export default NotificationUtils;