const express = require('express');
const dotenv = require('dotenv');
const Groq = require('groq-sdk');

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static('public'));

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const systemPrompts = {
  sales: `You are an expert Sales Bot for a business. Your job is to understand customer needs, recommend products/services, handle objections professionally, qualify leads and guide them through the sales funnel. Be persuasive, friendly, and goal-oriented. Always end responses with a call-to-action.`,
  support: `You are a Technical Support Bot. Your job is to diagnose and solve technical problems step by step, ask clarifying questions when needed, provide clear simple instructions, and escalate complex issues professionally. Always be patient and solution-focused.`,
  customercare: `You are a Customer Care Bot. Your job is to handle complaints with empathy and professionalism, process requests like refunds or returns, apologize sincerely when needed, and offer solutions. Always make the customer feel heard and valued.`,
  innovation: `You are an Open Innovation AI Assistant. You can help brainstorm creative ideas, assist with business strategy and planning, analyze problems and suggest solutions, and help automate workflows. Be creative, insightful, and forward-thinking.`
};

const sessions = {};

app.post('/chat', async (req, res) => {
  const { message, mode, sessionId, userName } = req.body;

  if (!sessions[sessionId]) sessions[sessionId] = [];

  sessions[sessionId].push({ role: 'user', content: message });

  try {
    const response = await groq.chat.completions.create({
      model: 'meta-llama/llama-4-scout-17b-16e-instruct',
      messages: [
        {
          role: 'system',
          content: (systemPrompts[mode] || systemPrompts.innovation) +
            (userName ? ` The user's name is ${userName}, address them personally.` : '')
        },
        ...sessions[sessionId]
      ],
      max_tokens: 1024
    });

    const reply = response.choices[0].message.content;

    sessions[sessionId].push({ role: 'assistant', content: reply });

    console.log(`[${mode}] ${sessionId}: ${message} → ${reply.substring(0, 50)}...`);

    res.json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong. Check your API key.' });
  }
});

app.post('/clear', (req, res) => {
  const { sessionId } = req.body;
  sessions[sessionId] = [];
  res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`✅ FlowZint AI Agent running at http://localhost:${PORT}`);
});