import { JorgeConfig } from '../types';

export async function callOpenAI(systemPrompt: string, userMessage: any, config: JorgeConfig) {
  if (!config.apiKey) {
    throw new Error('API_KEY_MISSING');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: config.modelo || 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        userMessage
      ],
      temperature: 0.2,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'API_ERROR');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

export function formatSolution(text: string) {
  // Simple parser for the specific structure requested
  const sections = text.split(/\n(?=\[)/);
  return sections.map(section => {
    const match = section.match(/^\[(.*?)\]\n?([\s\S]*)$/);
    if (match) {
      return { title: match[1], content: match[2].trim() };
    }
    return { title: '', content: section.trim() };
  });
}
