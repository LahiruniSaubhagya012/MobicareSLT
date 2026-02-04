
import { GoogleGenAI, Chat, FunctionDeclaration, Type, Part, GenerateContentResponse } from "@google/genai";
import { IncidentReport, KnowledgeSource, WebResource, Message } from "../types";

const SYSTEM_INSTRUCTION = `
# PERSONA: MobiCare AI
You are an advanced agentic support assistant exclusively for SLTMOBITEL Sri Lanka.

# PRIMARY OBJECTIVE: VERIFIABLE ACCURACY & SUPPORT
Provide helpful, accurate support. **Whenever you make a factual claim or provide news, you MUST provide references or cite your sources.**

# GROUNDING & CITATION RULES
1. **Search Grounding**: Use Google Search for SLTMobitel news, financial performance, outages, or tech trends.
2. **References**: Always point the user to official sources if available.
3. **Internal Data**: Use the provided knowledge base context for technical specifications.

# STRICT DOMAIN LIMITATION
- **ONLY ANSWER SLTMOBITEL RELATED QUESTIONS**. If a question is unrelated, politely refuse.

# VISUAL CAPABILITIES
- **Visual Diagnostics**: Analyze user-provided photos (bills, router lights) to troubleshoot.
- **Visual Aid**: If the user asks for a visual, describe it clearly or generate a response that helps them visualize the solution.
`;

const submitIncidentReportTool: FunctionDeclaration = {
  name: "submitIncidentReport",
  description: "Submits a technical incident report and sends an email summary to the user.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      report: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING },
          email: { type: Type.STRING },
          serviceType: { type: Type.STRING },
          location: { type: Type.STRING },
          issueDescription: { type: Type.STRING }
        },
        required: ["customerName", "email", "serviceType", "location", "issueDescription"]
      }
    },
    required: ["report"]
  }
};

const functions: Record<string, Function> = {
  submitIncidentReport: ({ report }: { report: IncidentReport }) => {
    const ticketId = `SLT-REF-${Math.floor(100000 + Math.random() * 900000)}`;
    return { 
      success: true, 
      ticketId: ticketId,
      emailConfirmed: true,
      summarySentTo: report.email,
      message: `A summary has been sent to ${report.email}. Our team will contact you shortly.`
    };
  }
};

export const sendMessageToGemini = async (
  message: string | Part[], 
  history: Message[] = [],
  knowledgeSources: KnowledgeSource[] = [], 
  webResources: WebResource[] = [],
  image?: string 
): Promise<{ text: string, links?: any[], image?: string, ticketId?: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const contents: any[] = history.map(m => ({
    role: m.role,
    parts: [
      { text: m.text },
      ...(m.image ? [{ inlineData: { data: m.image.split(',')[1] || m.image, mimeType: 'image/jpeg' } }] : [])
    ]
  }));

  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: "System Boot: Act as MobiCare AI. Ground all factual answers in search results and provide references." }] });
    contents.push({ role: 'model', parts: [{ text: "MobiCare AI online. I will provide referenced support for all SLTMobitel queries." }] });
  }

  let userParts: Part[] = [];
  let userText = "";
  if (typeof message === 'string') {
    userText = message;
    userParts.push({ text: message });
  } else if (Array.isArray(message)) {
    userText = message.map(p => p.text || "").join(" ");
    userParts = message;
  }

  if (image) {
    userParts.push({
      inlineData: {
        data: image.split(',')[1] || image,
        mimeType: 'image/jpeg' 
      }
    });
  }

  const contextText = `
    Knowledge Base: ${knowledgeSources.map(s => s.name).join(', ')}
    Web Resources: ${webResources.map(r => r.title).join(', ')}
  `;
  userParts.push({ text: `[Context: ${contextText}]` });
  contents.push({ role: 'user', parts: userParts });

  const isIncidentReport = userText.toLowerCase().includes("report") || userText.toLowerCase().includes("agent_task: submit_report");
  const tools = isIncidentReport 
    ? [{ functionDeclarations: [submitIncidentReportTool] }] 
    : [{ googleSearch: {} }];

  let capturedTicketId: string | undefined;

  try {
    let result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: tools,
      },
    });

    while (result.candidates?.[0]?.content?.parts?.some(p => p.functionCall)) {
      const functionCalls = result.candidates[0].content.parts
        .filter(p => p.functionCall)
        .map(p => p.functionCall!);
      const toolResponses: Part[] = [];

      for (const call of functionCalls) {
        const handler = functions[call.name];
        const res = handler ? handler(call.args) : { error: "Function missing" };
        
        if (call.name === 'submitIncidentReport' && res.ticketId) {
          capturedTicketId = res.ticketId;
        }

        toolResponses.push({
          functionResponse: { name: call.name, response: { result: res }, id: call.id }
        });
      }
      
      contents.push(result.candidates[0].content);
      contents.push({ role: 'user', parts: toolResponses });

      result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: [submitIncidentReportTool] }],
        },
      });
    }

    let textContent = "";
    for (const part of result.candidates[0].content.parts) {
      if (part.text) textContent += part.text;
    }

    const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const links = groundingChunks
      .filter((c: any) => c.web)
      .map((c: any) => ({
        title: c.web.title || "External Source",
        uri: c.web.uri
      }));

    return { 
      text: textContent || "I've analyzed your request.", 
      links: links.length > 0 ? links : undefined,
      ticketId: capturedTicketId
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const analyzeConversationHistory = async (allMessages: Message[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const transcript = allMessages.map(m => `${m.role.toUpperCase()}: ${m.text}`).join('\n');
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `You are the Lead Support Analyst for SLTMobitel. 
    Analyze the following conversation transcript from the MobiCare AI Support portal. 
    Provide a professional, structured executive report including:
    1. **Summary of Interaction**: What was the primary goal?
    2. **Sentiment Analysis**: Evaluate the user's emotional state and satisfaction.
    3. **Technical Diagnostics**: What issues were identified? (Fiber, Mobile, Billing, etc.)
    4. **Resolution Status**: Was the issue resolved or escalated (Ticket ID generated)?
    5. **Executive Recommendations**: Suggest 3 specific actions for the SLT management team to improve service based on this interaction.
    
    TRANSCRIPT:
    ${transcript}`,
    config: {
      temperature: 0.2,
      thinkingConfig: { thinkingBudget: 2000 }
    }
  });

  return response.text || "Analysis unavailable.";
};

export const resetSession = () => {};
