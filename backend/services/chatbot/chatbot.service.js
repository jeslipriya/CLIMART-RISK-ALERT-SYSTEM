const Groq = require('groq-sdk');

class ChatbotService {
    constructor() {
    console.log('🔧 Initializing Chatbot Service...');
    console.log('GROQ_API_KEY exists:', !!process.env.GROQ_API_KEY);
    
    if (!process.env.GROQ_API_KEY) {
        console.error('❌ GROQ_API_KEY is not set in environment variables!');
    } else {
        console.log('✅ GROQ_API_KEY found (first 10 chars):', process.env.GROQ_API_KEY.substring(0, 10) + '...');
    }
    
    try {
        this.groq = new Groq({
        apiKey: process.env.GROQ_API_KEY
        });
        console.log('✅ Groq client initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize Groq client:', error);
    }
    
    // Use the working model from your test
    this.model = 'llama-3.3-70b-versatile'; 
    
    // Alternative options you can try:
    // this.model = 'llama-3.1-8b-instant'; // Faster, smaller model
    // this.model = 'mixtral-8x7b-32768';   // Good for complex tasks
    // this.model = 'gemma2-9b-it';          // Another good option
    
    console.log('Using model:', this.model);
    }

    async generateResponse(userQuestion, climateData, location, user) {
    console.log('\n🎯 ===== CHATBOT SERVICE =====');
    console.log('Question:', userQuestion);
    
    try {
        // Ensure climateData has all required fields
        const safeClimateData = {
        temperature: climateData?.temperature || { current: 'N/A' },
        humidity: climateData?.humidity || { value: 'N/A' },
        wind: climateData?.wind || { speed: 'N/A' },
        precipitation: climateData?.precipitation || { value: 0 },
        airQuality: climateData?.airQuality || { aqi: 'N/A' },
        risks: climateData?.risks || []
        };

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
        });

        // Create a simple, focused prompt
        const systemPrompt = `You are a helpful climate assistant. Answer questions about weather and climate based on the provided real-time data. Be friendly and concise.`;

        const userPrompt = `
    Location: ${location?.name || location?.address?.city || 'Your area'}
    Current Conditions (as of ${dateStr}):
    - Temperature: ${safeClimateData.temperature.current}°C
    - Humidity: ${safeClimateData.humidity.value}%
    - Wind Speed: ${safeClimateData.wind.speed} m/s
    - Precipitation: ${safeClimateData.precipitation.value} mm
    - Air Quality Index: ${safeClimateData.airQuality.aqi}
    ${safeClimateData.risks.length > 0 ? `- Active Risks: ${safeClimateData.risks.map(r => r.riskType).join(', ')}` : '- No active risks'}

    User Question: "${userQuestion}"

    Please provide a helpful response based on this real-time weather data.
    `;

        console.log('📤 Sending to Groq...');
        
        const completion = await this.groq.chat.completions.create({
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ],
        model: this.model,
        temperature: 0.7,
        max_tokens: 500
        });

        const response = completion.choices[0]?.message?.content;
        console.log('✅ Got response from Groq');

        return {
        success: true,
        response: response || "I'm not sure how to answer that. Please ask a climate-related question."
        };

    } catch (error) {
        console.error('❌ Groq API Error:', error);
        
        // Return a friendly fallback response
        return {
        success: false,
        error: error.message,
        response: "I'm having trouble connecting to my knowledge base. Based on the available data, I can see that " +
                `the temperature in your area is ${climateData?.temperature?.current || 'unknown'}°C with ` +
                `${climateData?.humidity?.value || 'unknown'}% humidity. Is there something specific about ` +
                "the weather you'd like to know?"
        };
    }
    }

  buildClimateContext(data, location) {
    return {
      location: location,
      temperature: data?.temperature,
      humidity: data?.humidity,
      wind: data?.wind,
      precipitation: data?.precipitation,
      airQuality: data?.airQuality,
      pressure: data?.pressure,
      clouds: data?.clouds,
      uvIndex: data?.uvIndex,
      visibility: data?.visibility,
      risks: data?.risks || []
    };
  }

  formatClimateData(data) {
    if (!data) return "No real-time data available for this location.";
    
    const parts = [];
    
    // Temperature
    if (data.temperature?.current) {
      parts.push(`- Temperature: ${data.temperature.current}°C (feels like ${data.temperature.feelsLike || data.temperature.current}°C)`);
      if (data.temperature.min && data.temperature.max) {
        parts.push(`  - Today's range: ${data.temperature.min}°C to ${data.temperature.max}°C`);
      }
    }
    
    // Humidity
    if (data.humidity?.value) {
      parts.push(`- Humidity: ${data.humidity.value}%`);
    }
    
    // Wind
    if (data.wind?.speed) {
      parts.push(`- Wind: ${data.wind.speed} m/s from ${data.wind.direction || 'unknown'} direction`);
      if (data.wind.gusts) {
        parts.push(`  - Gusts up to: ${data.wind.gusts} m/s`);
      }
    }
    
    // Precipitation
    if (data.precipitation?.value !== undefined) {
      parts.push(`- Precipitation: ${data.precipitation.value} mm`);
      if (data.precipitation.probability) {
        parts.push(`  - Probability: ${data.precipitation.probability}%`);
      }
    }
    
    // Air Quality
    if (data.airQuality?.aqi) {
      const aqiLevel = this.getAQILevel(data.airQuality.aqi);
      parts.push(`- Air Quality: ${data.airQuality.aqi} (${aqiLevel})`);
    }
    
    // Pressure
    if (data.pressure?.value) {
      parts.push(`- Pressure: ${data.pressure.value} hPa`);
    }
    
    // UV Index
    if (data.uvIndex) {
      parts.push(`- UV Index: ${data.uvIndex} ${this.getUVWarning(data.uvIndex)}`);
    }
    
    // Cloud cover
    if (data.clouds?.cover !== undefined) {
      parts.push(`- Cloud Cover: ${data.clouds.cover}%`);
    }
    
    // Visibility
    if (data.visibility?.value) {
      parts.push(`- Visibility: ${data.visibility.value} km`);
    }
    
    return parts.length > 0 ? parts.join('\n') : "Limited weather data available.";
  }

  formatRisks(risks) {
    if (!risks || risks.length === 0) {
      return "No active climate risks detected in your area.";
    }
    
    return risks.map(r => {
      const riskEmoji = {
        flood: '🌊',
        drought: '☀️',
        heatwave: '🔥',
        cyclone: '🌀',
        wildfire: '🔥'
      };
      return `${riskEmoji[r.riskType] || '⚠️'} ${r.riskType.toUpperCase()}: ${r.riskLevel} level - ${r.description || 'Take precautions'}`;
    }).join('\n');
  }

  getAQILevel(aqi) {
    if (aqi <= 50) return 'Good';
    if (aqi <= 100) return 'Moderate';
    if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
    if (aqi <= 200) return 'Unhealthy';
    if (aqi <= 300) return 'Very Unhealthy';
    return 'Hazardous';
  }

  getUVWarning(uv) {
    if (uv <= 2) return '(Low)';
    if (uv <= 5) return '(Moderate - wear sunscreen)';
    if (uv <= 7) return '(High - seek shade at noon)';
    if (uv <= 10) return '(Very High - extra protection needed)';
    return '(Extreme - avoid being outside)';
  }
}

module.exports = new ChatbotService();