console.log('Content script loaded');

function extractChatMessages() {
  const messages = [];
  
  const messageContainers = document.querySelectorAll('[data-message-author-role]');
  
  messageContainers.forEach((container) => {
    const role = container.getAttribute('data-message-author-role');
    
    if (role !== 'user' && role !== 'assistant') {
      return;
    }

    const messageContent = extractMessageContent(container);
    
    if (messageContent && messageContent.trim()) {
      messages.push({
        role: role,
        content: messageContent.trim()
      });
    }
  });

  return messages;
}

function extractMessageContent(container) {
  const markdownSelectors = [
    '.markdown',
    '.prose',
    '.message-content'
  ];

  for (const selector of markdownSelectors) {
    const contentEl = container.querySelector(selector);
    if (contentEl) {
      return extractTextFromElement(contentEl);
    }
  }

  const codeBlocks = container.querySelectorAll('pre code');
  if (codeBlocks.length > 0) {
    return Array.from(codeBlocks)
      .map(block => block.textContent)
      .join('\n\n');
  }

  return extractTextFromElement(container);
}

function extractTextFromElement(element) {
  const clone = element.cloneNode(true);
  
  const unwantedSelectors = [
    'button',
    '[role="button"]',
    '.copy-button',
    '.token-counter',
    '.timestamp'
  ];

  unwantedSelectors.forEach(selector => {
    clone.querySelectorAll(selector).forEach(el => el.remove());
  });

  let text = clone.textContent || clone.innerText || '';

  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.trim();

  return text;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Received message:', message);
  
  if (message.action === 'ping') {
    sendResponse({ pong: true });
    return true;
  }

  if (message.action === 'extractChat') {
    handleExtractChat(sendResponse);
    return true;
  }

  if (message.action === 'injectSummary') {
    handleInjectSummary(message.summary, sendResponse);
    return true;
  }
});

function handleExtractChat(sendResponse) {
  try {
    const messages = extractChatMessages();
    sendResponse({ messages });
  } catch (error) {
    console.error('Chat extraction error:', error);
    sendResponse({ error: error.message, messages: [] });
  }
}

function handleInjectSummary(summary, sendResponse) {
  try {
    injectSummaryIntoChat(summary);
    sendResponse({ success: true });
  } catch (error) {
    console.error('Summary injection error:', error);
    sendResponse({ error: error.message, success: false });
  }
}

function injectSummaryIntoChat(summary) {
  const selectors = [
    'textarea[id="prompt-textarea"]',
    'textarea[placeholder*="Message"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea[data-id="root"]'
  ];

  let textarea = null;

  for (const selector of selectors) {
    textarea = document.querySelector(selector);
    if (textarea) break;
  }

  if (!textarea) {
    const observer = new MutationObserver((mutations, obs) => {
      for (const selector of selectors) {
        const el = document.querySelector(selector);
        if (el) {
          obs.disconnect();
          injectTextIntoElement(el, summary);
          return;
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    setTimeout(() => observer.disconnect(), 15000);
    return;
  }

  injectTextIntoElement(textarea, summary);
}

function injectTextIntoElement(element, text) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value'
  ).set;

  const currentValue = element.value;
  const newValue = currentValue + (currentValue ? '\n\n' : '') + text;

  nativeInputValueSetter.call(element, newValue);

  const event = new Event('input', { bubbles: true });
  element.dispatchEvent(event);

  const inputEvent = new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: text
  });
  element.dispatchEvent(inputEvent);
}
