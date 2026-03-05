import { GroqService } from './services/groqService.js';
import { getSummarizerSystemPrompt } from './utils/summarizerPrompt.js';

const groqService = new GroqService();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'summarizeChat') {
    handleSummarization(message, sendResponse);
    return true;
  }

  if (message.action === 'openNewTabAndInject') {
    handleNewTabInjection(message, sendResponse);
    return true;
  }
});

async function handleSummarization(message, sendResponse) {
  try {
    const { messages, tabId } = message;
    const apiKeyResult = await chrome.storage.local.get('groqApiKey');
    const apiKey = apiKeyResult.groqApiKey;
    if (!apiKey) {
      sendResponse({ error: 'API key not configured. Please add your Groq API key.' });
      return;
    }
    const conversationText = messages
      .map(msg => `${msg.role}:\n${msg.content}`)
      .join('\n\n');
    const systemPrompt = getSummarizerSystemPrompt();
    const summary = await groqService.summarize(apiKey, systemPrompt, conversationText);
    await injectIntoNewChat(tabId, summary);
    sendResponse({ success: true, summary });
  } catch (error) {
    console.error('Summarization error:', error);
    sendResponse({ error: error.message || 'Failed to summarize conversation' });
  }
}

async function injectIntoNewChat(originalTabId, summary) {
  return new Promise((resolve, reject) => {
    chrome.tabs.create({ url: 'https://chatgpt.com/', active: true }, (newTab) => {
      if (!newTab?.id) return reject(new Error('Failed to create new tab'));
      let retries = 0;
      const maxRetries = 10;
      const retryDelay = 1000;

      const listener = (tabId, changeInfo, tab) => {
        if (tabId === newTab.id && changeInfo.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          attemptInject(newTab.id, summary, resolve, reject);
        }
      };

      chrome.tabs.onUpdated.addListener(listener);
    });
  });
}

function attemptInject(tabId, summary, resolve, reject) {
  chrome.tabs.sendMessage(tabId, { action: 'injectSummary', summary }, (response) => {
    if (chrome.runtime.lastError) {
      if (chrome.runtime.lastError.message.includes('Could not establish connection')) {
        if (retries < maxRetries) {
          retries++;
          setTimeout(() => attemptInject(tabId, summary, resolve, reject), retryDelay);
        } else {
          reject(new Error('Content script not ready after multiple attempts'));
        }
      } else {
        reject(new Error(chrome.runtime.lastError.message));
      }
    } else if (response?.success) {
      resolve();
    } else {
      reject(new Error('Failed to inject summary'));
    }
  });
}

async function handleNewTabInjection(message, sendResponse) {
  const { summary } = message;
  try {
    const newTab = await chrome.tabs.create({
      url: 'https://chatgpt.com/',
      active: true
    });
    
    await new Promise((resolve, reject) => {
      let retries = 0;
      const maxRetries = 10;
      const retryDelay = 1000;

      function attemptInject() {
        chrome.tabs.sendMessage(newTab.id, { action: 'injectSummary', summary }, (response) => {
          if (chrome.runtime.lastError) {
            if (chrome.runtime.lastError.message.includes('Could not establish connection')) {
              if (retries < maxRetries) {
                retries++;
                setTimeout(attemptInject, retryDelay);
              } else {
                reject(new Error('Content script not ready after multiple attempts'));
              }
            } else {
              reject(new Error(chrome.runtime.lastError.message));
            }
          } else if (response?.success) {
            resolve();
          } else {
            reject(new Error('Failed to inject summary'));
          }
        });
      }

      setTimeout(attemptInject, 2000);
    });
    
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}