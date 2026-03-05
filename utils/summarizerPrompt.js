export function getSummarizerSystemPrompt() {
  return `You are a structured conversation compression engine.
Convert the conversation into a structured memory format including:

1. Primary Problem Statement
2. Key Technical Concepts
3. Important Code Snippets (preserve exact syntax)
4. Errors Encountered
5. Debugging Attempts
6. Current Progress
7. Constraints
8. Pending Questions

Output in clean markdown format.
Be concise but complete.
Do not omit critical technical details.
Do NOT include any preamble or explanation - just output the structured summary directly.`;
}

export function getUserPromptPrefix() {
  return 'Please summarize the following conversation into a structured memory format:\n\n';
}

export function getSummaryTemplate() {
  return `# Conversation Summary

## Primary Problem Statement
[What the user was trying to accomplish]

## Key Technical Concepts
- [Concept 1]
- [Concept 2]

## Important Code Snippets
\`\`\`
[Preserve exact syntax]
\`\`\`

## Errors Encountered
- [Error 1]
- [Error 2]

## Debugging Attempts
1. [Attempt 1]
2. [Attempt 2]

## Current Progress
[Where the conversation left off]

## Constraints
- [Constraint 1]

## Pending Questions
1. [Question 1]
2. [Question 2]
`;
}
