export function extractChatMessages() {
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
