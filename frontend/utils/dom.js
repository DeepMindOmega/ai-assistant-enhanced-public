// DOM utility functions

class DomUtils {
  static createElement(tag, className = '', content = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.innerHTML = content;
    return element;
  }

  static findById(id) {
    return document.getElementById(id);
  }

  static findBySelector(selector) {
    return document.querySelector(selector);
  }

  static findAllBySelector(selector) {
    return document.querySelectorAll(selector);
  }

  static addClass(element, className) {
    if (element instanceof HTMLElement) {
      element.classList.add(className);
    }
  }

  static removeClass(element, className) {
    if (element instanceof HTMLElement) {
      element.classList.remove(className);
    }
  }

  static toggleClass(element, className) {
    if (element instanceof HTMLElement) {
      element.classList.toggle(className);
    }
  }

  static setAttribute(element, attribute, value) {
    if (element instanceof HTMLElement) {
      element.setAttribute(attribute, value);
    }
  }

  static removeAttribute(element, attribute) {
    if (element instanceof HTMLElement) {
      element.removeAttribute(attribute);
    }
  }

  static setText(element, text) {
    if (element instanceof HTMLElement) {
      element.textContent = text;
    }
  }

  static setHtml(element, html) {
    if (element instanceof HTMLElement) {
      element.innerHTML = html;
    }
  }

  static appendChild(parent, child) {
    if (parent instanceof HTMLElement && child instanceof HTMLElement) {
      parent.appendChild(child);
    }
  }

  static removeElement(element) {
    if (element instanceof HTMLElement && element.parentNode) {
      element.parentNode.removeChild(element);
    }
  }

  static clearElement(element) {
    if (element instanceof HTMLElement) {
      element.innerHTML = '';
    }
  }

  static scrollToBottom(element, smooth = false) {
    if (element instanceof HTMLElement) {
      element.scrollTo({
        top: element.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }
  }

  static on(element, event, handler) {
    if (element instanceof HTMLElement) {
      element.addEventListener(event, handler);
    }
  }

  static off(element, event, handler) {
    if (element instanceof HTMLElement) {
      element.removeEventListener(event, handler);
    }
  }

  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  static throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}

export default DomUtils;