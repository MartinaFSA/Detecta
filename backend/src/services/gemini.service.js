import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const movementsSchema = {
  type: Type.OBJECT,
  properties: {
    movements: {
      type: Type.ARRAY,
      description: "List of financial transactions found in the document.",
      items: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING, description: "Transaction date in DD/MM/YYYY format." },
          description: { type: Type.STRING, description: "Clean description of the transaction (e.g., 'Compra AL30D', 'COMIS.MANT.CTA')." },
          amount: { type: Type.NUMBER, description: "Final net amount. Negative for expenses/fees, positive for income/earnings." },
          currency: { type: Type.STRING, description: "Transaction currency: 'ARS' or 'USD'." }
        },
        required: ['date', 'description', 'amount', 'currency']
      }
    }
  },
  required: ['movements']
};

export async function getColumnMap(textSnippet) {
  const prompt = `
    Analyze the following financial summary snippet.
    Identify the 0-based column indices for date, description, net amount, and currency.
    If columns align via spaces and commas are used as decimals, set 'separator' to 'whitespace'.
    
    Snippet:
    """
    ${textSnippet}
    """
  `;

  try {
    const response = await generateWithRetry(async () =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hasHeader: { type: Type.BOOLEAN },
              separator: { type: Type.STRING, enum: [",", ";", "\t", "whitespace"] },
              dateFormat: { type: Type.STRING },
              indices: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.INTEGER },
                  description: { type: Type.INTEGER },
                  amount: { type: Type.INTEGER },
                  currency: { type: Type.INTEGER }
                },
                required: ['date', 'description', 'amount']
              }
            },
            required: ['hasHeader', 'separator', 'dateFormat', 'indices']
          }
        }
      })
    );
    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error fetching column map from Gemini:", error);
    throw error;
  }
}

export async function extractMovementsFromPDF(fileBuffer) {
  const prompt = `
    Analyze this PDF financial statement. Extract all transactions.
    Include hidden fees (e.g., maintenance costs, taxes like 'IMP.LEY 25413', VAT).
    Ensure expenses/fees are NEGATIVE and deposits/earnings are POSITIVE.
  `;

  try {
    const response = await generateWithRetry(async () => ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          inlineData: {
            data: fileBuffer.toString("base64"),
            mimeType: "application/pdf"
          }
        },
        { text: prompt }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: movementsSchema
      }
    })
    );

    const parsedJson = JSON.parse(response.text);
    return parsedJson.movements || [];
  } catch (error) {
    console.error("Error extracting PDF data from Gemini:", error);
    throw error;
  }
}

export async function extractMovementsFromHTML(htmlContent) {
  const prompt = `
    Analyze this HTML table snippet containing transactions.
    1. Identify transaction type and asset symbols to create a clean description (e.g., 'Compra AL30D').
    2. Map the final net total amount.
    3. Ensure purchases are NEGATIVE and sales are POSITIVE numbers.
    4. Standardize currency to 'ARS' or 'USD'.

    HTML content:
    """
    ${htmlContent}
    """
  `;

  try {
    const response = await generateWithRetry(async () => ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: movementsSchema
      }
    })
    );

    const parsedJson = JSON.parse(response.text);
    return parsedJson.movements || [];
  } catch (error) {
    console.error("Error extracting HTML data from Gemini:", error);
    throw error;
  }
}

export async function analyzeLeaksAndMovements(movementsJson) {
  const prompt = `
    Analyze this consolidated timeline of multi-platform financial movements.
    Detect leaks, inefficient maintenance fees, and arbitrage spread losses (e.g., moving funds between brokers/wallets where value drops on the same day).
    Provide a realistic net period balance.

    Movements data:
    ${JSON.stringify(movementsJson, null, 2)}
  `;

  try {
    const response = await generateWithRetry(async () =>
      ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              generalSummary: {
                type: Type.OBJECT,
                properties: {
                  totalIncome: { type: Type.NUMBER },
                  totalExpenses: { type: Type.NUMBER },
                  totalHiddenLeaks: { type: Type.NUMBER },
                  realNetBalance: { type: Type.NUMBER }
                },
                required: ['totalIncome', 'totalExpenses', 'totalHiddenLeaks', 'realNetBalance']
              },
              leakAlerts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    severity: { type: Type.STRING, enum: ["CRITICAL", "WARNING", "INFO"] },
                    associatedEntity: { type: Type.STRING },
                    title: { type: Type.STRING },
                    contextMessage: { type: Type.STRING },
                    amountLost: { type: Type.NUMBER }
                  },
                  required: ['severity', 'associatedEntity', 'title', 'contextMessage', 'amountLost']
                }
              }
            },
            required: ['generalSummary', 'leakAlerts']
          }
        }
      })
    );

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error analyzing leaks in Gemini:", error);
    throw error;
  }
}

async function generateWithRetry(fn, maxRetries = 5) {
  let delay = 1000;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const status =
        error?.status ||
        error?.code ||
        error?.error?.code;

      const retriable =
        status === 503 ||
        status === 429;

      if (!retriable || attempt === maxRetries) {
        throw error;
      }

      console.log(
        `[Gemini Retry] Attempt ${attempt}/${maxRetries} - waiting ${delay}ms`
      );

      await new Promise(resolve =>
        setTimeout(resolve, delay)
      );

      delay *= 2;
    }
  }
}