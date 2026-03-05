const STATUS = {
  IDLE: 'Idle',
  EXTRACTING: 'Extracting conversation...',
  SUMMARIZING: 'Summarizing with Groq...',
  OPENING_NEW: 'Opening new chat...',
  INJECTING: 'Injecting summary...',
  DONE: 'Done!',
  ERROR: 'Error'
};

const STATUS_CLASS = {
  IDLE: '',
  EXTRACTING: 'extracting',
  SUMMARIZING: 'summarizing',
  OPENING_NEW: 'injecting',
  INJECTING: 'injecting',
  DONE: 'done',
  ERROR: 'error'
};

class PopupController {
  constructor() {
    this.apiKeyInput = document.getElementById('apiKey');
    this.saveApiKeyBtn = document.getElementById('saveApiKey');
    this.migrateBtn = document.getElementById('migrateBtn');
    this.statusIndicator = document.getElementById('statusIndicator');
    this.statusDetails = document.getElementById('statusDetails');
    this.errorMessage = document.getElementById('errorMessage');
    this.btnText = this.migrateBtn.querySelector('.btn-text');
    this.spinner = this.migrateBtn.querySelector('.spinner');

    this.init();
  }

  init() {
    this.loadApiKey();
    this.attachEventListeners();
  }

  attachEventListeners() {
    this.saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
    this.migrateBtn.addEventListener('click', () => this.startMigration());
  }

  async loadApiKey() {
    try {
      const result = await chrome.storage.local.get('groqApiKey');
      if (result.groqApiKey) {
        this.apiKeyInput.value = result.groqApiKey;
        this.enableMigrateButton();
      }
    } catch (error) {
      console.error('Failed to load API key:', error);
    }
  }

  async saveApiKey() {
    const apiKey = this.apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showError('Please enter a valid API key');
      return;
    }

    if (!apiKey.startsWith('gsk_')) {
      this.showError('Invalid API key format. Keys start with gsk_');
      return;
    }

    try {
      await chrome.storage.local.set({ groqApiKey: apiKey });
      this.hideError();
      this.enableMigrateButton();
      this.showStatus(STATUS.IDLE, 'API key saved successfully');
    } catch (error) {
      this.showError('Failed to save API key');
    }
  }

  enableMigrateButton() {
    this.migrateBtn.disabled = false;
  }

  disableMigrateButton() {
    this.migrateBtn.disabled = true;
  }

  setLoadingState(isLoading) {
    if (isLoading) {
      this.btnText.classList.add('hidden');
      this.spinner.classList.remove('hidden');
      this.disableMigrateButton();
    } else {
      this.btnText.classList.remove('hidden');
      this.spinner.classList.add('hidden');
    }
  }

  showStatus(status, details = '') {
    const statusDot = this.statusIndicator.querySelector('.status-dot');
    const statusText = this.statusIndicator.querySelector('.status-text');
    
    statusDot.className = 'status-dot ' + STATUS_CLASS[status.replace(/\s+/g, '_').toUpperCase()];
    statusText.textContent = status;
    this.statusDetails.textContent = details;
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorMessage.classList.remove('hidden');
  }

  hideError() {
    this.errorMessage.classList.add('hidden');
  }

  async startMigration() {
    this.setLoadingState(true);
    this.hideError();
    this.showStatus(STATUS.EXTRACTING, 'Scanning ChatGPT page...');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      console.log('Current tab:', tab);
      
      if (!tab || (!tab.url.includes('chatgpt.com') && !tab.url.includes('chat.openai.com'))) {
        throw new Error('Please open a ChatGPT conversation first');
      }

      // First check if content script is loaded
      this.showStatus(STATUS.EXTRACTING, 'Checking content script...');
      let pingResult = null;
      for (let i = 0; i < 5; i++) {
        pingResult = await this.checkContentScript(tab.id);
        if (pingResult) break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      if (!pingResult) {
        throw new Error('Content script not loaded. Please refresh the ChatGPT page and try again. Make sure the extension is enabled.');
      }

      const response = await this.sendMessageWithRetry(tab.id, { action: 'extractChat' });
      
      if (!response || !response.messages) {
        throw new Error('No conversation found on this page');
      }

      if (response.messages.length === 0) {
        throw new Error('No messages found in the conversation');
      }

      this.showStatus(STATUS.SUMMARIZING, 'Processing with LLaMA model...');

      const summaryResponse = await chrome.runtime.sendMessage({
        action: 'summarizeChat',
        messages: response.messages,
        tabId: tab.id
      });

      if (summaryResponse.error) {
        throw new Error(summaryResponse.error);
      }

      this.showStatus(STATUS.DONE, 'Summary injected successfully! Open the new chat tab to continue.');

    } catch (error) {
      console.error('Migration error:', error);
      this.showStatus(STATUS.ERROR, error.message);
      this.showError(error.message);
    } finally {
      this.setLoadingState(false);
      this.enableMigrateButton();
    }
  }

  async sendMessageWithRetry(tabId, message, maxRetries = 5) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        console.log(`Attempt ${i + 1}: Sending message to tab ${tabId}:`, message);
        const response = await chrome.tabs.sendMessage(tabId, message);
        console.log('Response received:', response);
        return response;
      } catch (error) {
        console.log(`Attempt ${i + 1} failed:`, error.message);
        if (i === maxRetries - 1) throw new Error('Content script not responding. Please refresh the ChatGPT page and try again.');
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  }

  async checkContentScript(tabId) {
    try {
      console.log('Pinging content script on tab:', tabId);
      const response = await chrome.tabs.sendMessage(tabId, { action: 'ping' });
      console.log('Ping response:', response);
      return response;
    } catch (error) {
      console.log('Ping failed:', error.message);
      return null;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
