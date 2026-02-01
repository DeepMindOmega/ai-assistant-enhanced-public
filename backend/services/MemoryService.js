const fs = require('fs');
const path = require('path');

class MemorySystem {
  constructor(memoryDir = './memory') {
    this.memoryDir = memoryDir;
    this.shortTerm = []; // Short-term memory - current conversation
    this.mediumTerm = []; // Medium-term memory - today's conversations
    this.longTerm = []; // Long-term memory - important information
    this.reminders = []; // Important reminder memory
    this.redLines = []; // Red line memory - safety guidelines and ethical boundaries
    this.todayFile = path.join(this.memoryDir, `${new Date().toISOString().split('T')[0]}.json`);
    
    // Initialize memory files
    this.initMemoryFiles();
    this.loadLongTermMemory();
  }

  initMemoryFiles() {
    if (!fs.existsSync(this.memoryDir)) {
      fs.mkdirSync(this.memoryDir, { recursive: true });
    }
    
    // Initialize today's memory file
    if (!fs.existsSync(this.todayFile)) {
      fs.writeFileSync(this.todayFile, JSON.stringify({
        date: new Date().toISOString().split('T')[0],
        conversations: []
      }, null, 2));
    }
  }

  loadLongTermMemory() {
    const longTermFile = path.join(this.memoryDir, 'long_term.json');
    if (fs.existsSync(longTermFile)) {
      try {
        const data = JSON.parse(fs.readFileSync(longTermFile, 'utf8'));
        this.longTerm = Array.isArray(data) ? data : [];
      } catch (error) {
        console.error('Error loading long-term memory:', error);
        this.longTerm = [];
      }
    }
  }

  saveLongTermMemory() {
    const longTermFile = path.join(this.memoryDir, 'long_term.json');
    try {
      fs.writeFileSync(longTermFile, JSON.stringify(this.longTerm, null, 2));
    } catch (error) {
      console.error('Error saving long-term memory:', error);
    }
  }

  // Add conversation to memory
  addConversation(role, content, timestamp = new Date()) {
    const entry = {
      role,
      content,
      timestamp: timestamp.toISOString(),
      type: this.detectContentType(content)
    };

    // Add to short-term memory
    this.shortTerm.push(entry);
    
    // Limit short-term memory size
    if (this.shortTerm.length > 20) {
      this.shortTerm.shift();
    }

    // Add to medium-term memory (today's conversations)
    this.updateTodayFile(entry);

    // Check if content is important and add to long-term memory
    if (this.isImportantContent(content)) {
      this.addToLongTerm(entry);
    }
  }

  // Update today's conversation file
  updateTodayFile(entry) {
    try {
      let todayData = { date: new Date().toISOString().split('T')[0], conversations: [] };
      
      if (fs.existsSync(this.todayFile)) {
        todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
      }
      
      todayData.conversations.push(entry);
      fs.writeFileSync(this.todayFile, JSON.stringify(todayData, null, 2));
    } catch (error) {
      console.error('Error updating today\'s memory file:', error);
    }
  }

  // Detect content type
  detectContentType(content) {
    if (typeof content === 'string') {
      if (content.includes('http') && (content.includes('.jpg') || content.includes('.png') || content.includes('.gif'))) {
        return 'image';
      } else if (content.includes('http') && (content.includes('.mp4') || content.includes('.mov') || content.includes('.avi'))) {
        return 'video';
      } else if (content.includes('http')) {
        return 'link';
      }
      return 'text';
    }
    return 'unknown';
  }

  // Check if content is important
  isImportantContent(content) {
    const importantKeywords = ['remember', 'important', 'reminder', 'note', 'attention', 'warning', 'security', 'guideline', 'ethics', 'redline', 'critical'];
    if (typeof content === 'string') {
      return importantKeywords.some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );
    }
    return false;
  }

  // Add to long-term memory
  addToLongTerm(entry) {
    this.longTerm.push(entry);
    // Limit long-term memory size
    if (this.longTerm.length > 100) {
      this.longTerm.shift();
    }
    
    this.saveLongTermMemory();
  }

  // Get memory summary
  getMemorySummary() {
    return {
      shortTermCount: this.shortTerm.length,
      mediumTermCount: this.getMediumTermCount(),
      longTermCount: this.longTerm.length,
      todayConversations: this.getTodayConversationsCount()
    };
  }

  // Get medium-term count
  getMediumTermCount() {
    try {
      if (fs.existsSync(this.todayFile)) {
        const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
        return todayData.conversations ? todayData.conversations.length : 0;
      }
    } catch (error) {
      console.error('Error getting medium-term count:', error);
    }
    return 0;
  }

  // Get today's conversation count
  getTodayConversationsCount() {
    try {
      if (fs.existsSync(this.todayFile)) {
        const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
        return todayData.conversations ? todayData.conversations.length : 0;
      }
    } catch (error) {
      console.error('Error getting today\'s conversation count:', error);
    }
    return 0;
  }

  // Get recent history
  getHistory(limit = 50) {
    try {
      if (fs.existsSync(this.todayFile)) {
        const todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
        if (todayData.conversations && Array.isArray(todayData.conversations)) {
          return todayData.conversations.slice(-limit);
        }
      }
    } catch (error) {
      console.error('Error getting history:', error);
    }
    return [];
  }

  // Summarize today's conversations
  summarizeToday() {
    try {
      let todayData = { date: new Date().toISOString().split('T')[0], conversations: [] };
      
      if (fs.existsSync(this.todayFile)) {
        todayData = JSON.parse(fs.readFileSync(this.todayFile, 'utf8'));
      }
      
      const summary = {
        date: todayData.date,
        totalConversations: todayData.conversations ? todayData.conversations.length : 0,
        summary: this.generateSummary(todayData.conversations || []),
        timestamp: new Date().toISOString()
      };

      const summaryFile = path.join(this.memoryDir, 'summaries', `${todayData.date}_summary.json`);
      const summaryDir = path.join(this.memoryDir, 'summaries');
      
      if (!fs.existsSync(summaryDir)) {
        fs.mkdirSync(summaryDir, { recursive: true });
      }
      
      fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
      return summary;
    } catch (error) {
      console.error('Error summarizing today:', error);
      throw error;
    }
  }

  // Generate summary
  generateSummary(conversations) {
    const userMessages = conversations.filter(c => c.role === 'user');
    const aiMessages = conversations.filter(c => c.role === 'assistant');
    
    return {
      userMessagesCount: userMessages.length,
      aiMessagesCount: aiMessages.length,
      topics: this.extractTopics(conversations),
      importantPoints: this.extractImportantPoints(conversations)
    };
  }

  // Extract topics
  extractTopics(conversations) {
    const allContent = conversations.map(c => c.content).join(' ');
    const words = allContent.toLowerCase().match(/\b(\w+)\b/g) || [];
    const wordFreq = {};
    
    words.forEach(word => {
      if (word.length > 3) { // Only consider words longer than 3 characters
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
    
    // Return most frequent words
    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(item => item[0]);
  }

  // Extract important points
  extractImportantPoints(conversations) {
    return conversations
      .filter(c => this.isImportantContent(c.content))
      .map(c => c.content.substring(0, 100) + '...');
  }
}

module.exports = MemorySystem;