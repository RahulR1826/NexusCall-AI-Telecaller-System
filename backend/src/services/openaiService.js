import axios from "axios";

// Eleven Labs conversational response (using their API with a system prompt approach)
// For production, consider using Eleven Labs' Projects/Agents API or another LLM service
export const generateResponse = async (messages) => {
  try {
    // Mock AI response generation using Eleven Labs configured backend
    // You can integrate with Eleven Labs Projects API or another LLM service here
    
    // Fallback intelligent response based on conversation context
    const lastMessage = messages[messages.length - 1]?.content || "";
    
    // Simple response generation logic
    const responses = {
      demo: "Thank you for your interest. Our AI Tele Caller can help you automate cold calling with human-like conversations. Would you like to know more about our features?",
      demo_crmintegration: "We support all major CRMs including Salesforce, HubSpot, Pipedrive, and Zoho. Integration is seamless and can be set up within 2 hours.",
      demo_pricing: "Our pricing is flexible and scales with your call volume. We offer enterprise pricing for high-volume campaigns.",
      demo_default: "How can I help you today? Feel free to ask about our features, pricing, or schedule a demo."
    };
    
    // Determine response based on keywords in the message
    let responseKey = "demo_default";
    if (lastMessage.toLowerCase().includes("crm") || lastMessage.toLowerCase().includes("integration")) {
      responseKey = "demo_crmintegration";
    } else if (lastMessage.toLowerCase().includes("price") || lastMessage.toLowerCase().includes("cost")) {
      responseKey = "demo_pricing";
    }
    
    return responses[responseKey] || responses.demo_default;
  } catch (error) {
    console.error("Error generating response:", error);
    return "I apologize, I'm having trouble processing that. Could you please rephrase your question?";
  }
};
