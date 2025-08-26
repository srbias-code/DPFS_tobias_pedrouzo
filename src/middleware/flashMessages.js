/**
 * Flash Message Middleware
 * 
 * This middleware provides flash message functionality using the session.
 * Flash messages are stored in the session and are available for a single request.
 * They are automatically cleared after being displayed to the user.
 */

module.exports = (req, res, next) => {
  // Initialize flash messages object in the session if it doesn't exist
  if (!req.session.flashMessages) {
    req.session.flashMessages = {
      info: [],
      success: [],
      warning: [],
      error: []
    };
  }
  
  // Make flash messages available in all views
  res.locals.messages = {
    // Get all messages
    all: () => {
      const messages = [];
      const types = Object.keys(req.session.flashMessages || {});
      
      types.forEach(type => {
        const typeMessages = req.session.flashMessages[type] || [];
        typeMessages.forEach(message => {
          messages.push({ type, message });
        });
      });
      
      // Clear all messages after retrieving them
      req.session.flashMessages = {
        info: [],
        success: [],
        warning: [],
        error: []
      };
      
      return messages;
    },
    
    // Get messages of a specific type
    get: (type) => {
      if (!req.session.flashMessages[type]) {
        return [];
      }
      
      const messages = [...req.session.flashMessages[type]];
      req.session.flashMessages[type] = [];
      return messages;
    },
    
    // Check if there are any messages of a specific type
    has: (type) => {
      return req.session.flashMessages[type] && req.session.flashMessages[type].length > 0;
    },
    
    // Get all messages as an object with type keys
    getByType: () => {
      const messages = { ...req.session.flashMessages };
      
      // Clear all messages after retrieving them
      req.session.flashMessages = {
        info: [],
        success: [],
        warning: [],
        error: []
      };
      
      return messages;
    }
  };
  
  // Add flash method to the request object
  req.flash = (type, message) => {
    if (!req.session.flashMessages[type]) {
      req.session.flashMessages[type] = [];
    }
    
    if (Array.isArray(message)) {
      req.session.flashMessages[type] = [...req.session.flashMessages[type], ...message];
    } else {
      req.session.flashMessages[type].push(message);
    }
    
    // Ensure messages are saved to the session
    return req.session.save();
  };
  
  // Add shortcut methods for common message types
  ['info', 'success', 'warning', 'error'].forEach(type => {
    res.locals[`has${type.charAt(0).toUpperCase() + type.slice(1)}Messages`] = () => {
      return res.locals.messages.has(type);
    };
    
    res.locals[`get${type.charAt(0).toUpperCase() + type.slice(1)}Messages`] = () => {
      return res.locals.messages.get(type);
    };
    
    req[`flash${type.charAt(0).toUpperCase() + type.slice(1)}`] = (message) => {
      return req.flash(type, message);
    };
  });
  
  // Add a method to keep messages for the next request
  req.keepMessages = () => {
    req.session.keepFlashMessages = true;
  };
  
  // Only clear flash messages if they weren't kept for the next request
  const originalRedirect = res.redirect;
  res.redirect = function() {
    if (!req.session.keepFlashMessages) {
      req.session.flashMessages = {
        info: [],
        success: [],
        warning: [],
        error: []
      };
    } else {
      // Reset the flag for subsequent requests
      req.session.keepFlashMessages = false;
    }
    
    // Call the original redirect method
    return originalRedirect.apply(this, arguments);
  };
  
  next();
};

// Middleware to make flash messages available in all views
module.exports.messages = (req, res, next) => {
  res.locals.messages = {
    hasMessages: () => {
      return Object.values(req.session.flashMessages || {}).some(messages => messages.length > 0);
    },
    getMessages: () => {
      const messages = [];
      const types = Object.keys(req.session.flashMessages || {});
      
      types.forEach(type => {
        const typeMessages = req.session.flashMessages[type] || [];
        typeMessages.forEach(message => {
          messages.push({ type, message });
        });
      });
      
      // Clear messages after retrieving them
      if (req.session.flashMessages) {
        req.session.flashMessages = {
          info: [],
          success: [],
          warning: [],
          error: []
        };
      }
      
      return messages;
    }
  };
  
  next();
};
