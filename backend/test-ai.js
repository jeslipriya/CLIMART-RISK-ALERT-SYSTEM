const Groq = require('groq-sdk');
require('dotenv').config();

const testGroq = async () => {
  try {
    console.log('Testing Groq API with key:', process.env.GROQ_API_KEY?.substring(0, 10) + '...');
    
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY
    });

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: 'Say "Hello, Groq is working!" if you receive this message.'
        }
      ],
      // For the most capable model (recommended)
      model: 'llama-3.3-70b-versatile',

// Alternative options:
// this.model = 'llama-3.1-8b-instant'; // Faster, smaller model
// this.model = 'mixtral-8x7b-32768'; // Good for complex tasks
// this.model = 'gemma2-9b-it'; // Another good option
      temperature: 0.7,
      max_tokens: 100
    });

    console.log('✅ Groq API Response:');
    console.log(completion.choices[0]?.message?.content);
    console.log('\n✅ API is working correctly!');
  } catch (error) {
    console.error('❌ Groq API Error:');
    console.error('Status:', error.status);
    console.error('Message:', error.message);
    console.error('Details:', error.error || error);
  }
};

testGroq();