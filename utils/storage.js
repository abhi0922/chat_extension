const STORAGE_KEYS = {
  API_KEY: 'groqApiKey',
  SETTINGS: 'extensionSettings',
  LAST_USED: 'lastUsedTimestamp'
};

export class StorageService {
  constructor() {
    this.keys = STORAGE_KEYS;
  }

  async getApiKey() {
    try {
      const result = await chrome.storage.local.get(this.keys.API_KEY);
      return result[this.keys.API_KEY] || null;
    } catch (error) {
      console.error('Storage getApiKey error:', error);
      return null;
    }
  }

  async setApiKey(apiKey) {
    try {
      await chrome.storage.local.set({ [this.keys.API_KEY]: apiKey });
      return true;
    } catch (error) {
      console.error('Storage setApiKey error:', error);
      return false;
    }
  }

  async removeApiKey() {
    try {
      await chrome.storage.local.remove(this.keys.API_KEY);
      return true;
    } catch (error) {
      console.error('Storage removeApiKey error:', error);
      return false;
    }
  }

  async getSettings() {
    try {
      const result = await chrome.storage.local.get(this.keys.SETTINGS);
      return result[this.keys.SETTINGS] || this.getDefaultSettings();
    } catch (error) {
      console.error('Storage getSettings error:', error);
      return this.getDefaultSettings();
    }
  }

  async setSettings(settings) {
    try {
      await chrome.storage.local.set({ [this.keys.SETTINGS]: settings });
      return true;
    } catch (error) {
      console.error('Storage setSettings error:', error);
      return false;
    }
  }

  getDefaultSettings() {
    return {
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      maxTokens: 4096,
      autoOpenNewChat: true,
      debugMode: false
    };
  }

  async updateLastUsed() {
    try {
      await chrome.storage.local.set({ [this.keys.LAST_USED]: Date.now() });
    } catch (error) {
      console.error('Storage updateLastUsed error:', error);
    }
  }

  async clearAll() {
    try {
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('Storage clearAll error:', error);
      return false;
    }
  }
}

export const storageService = new StorageService();
