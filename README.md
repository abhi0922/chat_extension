# AI Chat Context Migrator

A production-ready Chrome Extension (Manifest V3) that enables seamless continuation of long AI conversations by extracting chat messages, summarizing them using Groq's LLaMA model, and injecting the structured summary into a new chat session.

## Features

- Extract visible chat messages from ChatGPT pages
- Summarize conversations using Groq API (LLaMA 3 70B)
- Automatically open new chat and inject structured summary
- Secure API key storage using chrome.storage.local
- Clean, modern popup UI with loading states
- Comprehensive error handling

## Architecture

```
ai-chat-context-migrator/
├── manifest.json          # MV3 extension manifest
├── background.js          # Service worker (message hub)
├── content.js             # DOM extraction & injection
├── popup/
│   ├── popup.html         # Extension popup UI
│   ├── popup.js           # Popup controller
│   └── popup.css          # Styling
├── services/
│   └── groqService.js    # Groq API client
└── utils/
    ├── domExtractor.js   # ChatGPT DOM parser
    ├── summarizerPrompt.js # LLM prompts
    └── storage.js         # Chrome storage wrapper
```

## Message Flow

1. User clicks extension icon → Popup opens
2. User clicks "Continue in New Chat"
3. Popup sends message to content script
4. Content script extracts chat messages from DOM
5. Messages sent to background script
6. Background script calls Groq API
7. Summary returned and injected into new ChatGPT tab

## Setup Instructions

### Prerequisites

- Google Chrome browser
- Groq API key

### Getting a Groq API Key

1. Go to [console.groq.com](https://console.groq.com/keys)
2. Create an account or sign in
3. Click "Create API Key"
4. Copy the key (starts with `gsk_`)

### Loading the Extension

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `ai-chat-context-migrator` folder
5. The extension icon appears in your toolbar

### Using the Extension

1. Navigate to a ChatGPT conversation you want to migrate
2. Click the extension icon
3. Enter your Groq API key (first time only) and click "Save"
4. Click "Continue in New Chat"
5. Wait for extraction, summarization, and injection
6. A new ChatGPT tab opens with the summary pre-filled

## Security Notes

- API keys are stored locally using `chrome.storage.local`
- Keys are never transmitted except to Groq API
- No data is sent to any other servers
- Temporary data is cleared after each session
- No hardcoded API keys in the source code

## API Reference

### Groq API Endpoint

```
POST https://api.groq.com/openai/v1/chat/completions
```

### Model

- `llama-3.3-70b-versatile` (default)

### Request Format

```json
{
  "model": "llama-3.3-70b-versatile",
  "messages": [
    { "role": "system", "content": "You are..." },
    { "role": "user", "content": "Conversation..." }
  ],
  "temperature": 0.3,
  "max_tokens": 4096
}
```

## Error Handling

The extension handles the following error cases:

- Missing or invalid API key
- Network failures
- Groq API errors (rate limits, invalid requests)
- Empty conversation extraction
- DOM structure changes
- Failed message injection

## Future Improvements

- Support for multiple LLM providers (OpenAI, Anthropic)
- Token estimation before summarization
- Export summary as Markdown file
- Customizable summarization prompts
- Conversation history persistence

## License

MIT

## Support

For issues or feature requests, please open an issue on the project repository.
