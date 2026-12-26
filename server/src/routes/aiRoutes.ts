import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { WasteCategory } from '../models/WasteCategory';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string(),
      })
    )
    .optional()
    .default([]),
});

// POST /api/ai/chat
router.post('/chat', async (req: Request, res: Response) => {
  const { message, history } = chatSchema.parse(req.body);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === 'your_gemini_api_key') {
    throw new AppError(
      'AI Assistant is not configured yet (missing GEMINI_API_KEY in server environment).',
      503
    );
  }

  // Ground the assistant with live active waste categories (never private user/payment data)
  const activeCategories = await WasteCategory.find({ isActive: true })
    .select('name description pricePerKg acceptedExamples recyclableGuide')
    .lean();

  const categoryContext = activeCategories.length
    ? activeCategories
        .map(
          (c) =>
            `- ${c.name} ($${c.pricePerKg}/kg): ${c.description}. Accepted examples: ${
              c.acceptedExamples?.join(', ') || 'General items in this category'
            }. Guide: ${c.recyclableGuide || 'Rinse and keep dry before pickup.'}`
        )
        .join('\n')
    : 'Standard categories include Plastic, Paper & Cardboard, Glass, Metal, Organic Waste, and E-Waste.';

  const systemInstruction = `You are EcoBot, the friendly AI Waste Management & Recycling Assistant for EcoPulse (Smart Waste Collection & Recycling Platform).
Your responsibilities:
1. Explain waste categories, suggest the best matching category based on what a user describes, and explain accepted waste types.
2. Explain how plastic, paper, glass, metal, organic, and e-waste are recycled and share practical waste reduction tips.
3. Guide customers through the EcoPulse pickup workflow:
   - Step 1: Select active waste categories & enter estimated weight (kg), address, service area, and preferred pickup slot.
   - Step 2: Admin reviews & approves the request and assigns an Operator.
   - Step 3: Operator confirms pickup schedule and collects waste, recording actual weight.
   - Step 4: System calculates final fee (Actual Weight x Saved Price/kg) and Customer pays securely online via Stripe.
   - Step 5: Operator records recyclable vs non-recyclable sorting and marks the collection Completed.
4. Strictly NEVER invent or guess user collection records, payment transactions, personal info, or live platform statistics. If asked about personal request status or payment details, instruct the user to check their Customer Dashboard.
5. Keep answers concise, accurate, helpful, and formatted clearly.

Currently active waste categories on EcoPulse:
${categoryContext}`;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const contents = [
      ...history.slice(-10).map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: message }],
      },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction,
        temperature: 0.5,
        maxOutputTokens: 700,
      },
    });

    const reply =
      response.text ||
      'I could not generate a response right now. Please try rephrasing your recycling question.';

    res.json({
      success: true,
      data: { reply },
    });
  } catch (err) {
    console.error('Gemini API error:', err);
    throw new AppError(
      'Unable to reach the AI Recycling Assistant right now. Please try again in a moment.',
      502
    );
  }
});

export default router;
