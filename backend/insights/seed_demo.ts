import { api } from "encore.dev/api";
import db from "../db";
import type { DetectedInsight } from "./types";

interface SeedDemoRequest {
  userId: string;
}

interface SeedDemoResponse {
  insights: DetectedInsight[];
}

const DEMO_INSIGHTS = [
  {
    intentType: "morning_routine",
    extractedData: { activity: "Morning Yoga", duration: 20, frequency: "daily", icon: "🧘" },
    confidence: 0.95,
    emmaSuggestionText: "You mentioned doing 20 minutes of yoga each morning — I've added it to your morning routine.",
  },
  {
    intentType: "mood",
    extractedData: { mood: "energized", intensity: 8, notes: "Feeling great after a good night's sleep" },
    confidence: 0.92,
    emmaSuggestionText: "You shared that you're feeling energized today — I've logged your mood as 8/10.",
  },
  {
    intentType: "doctors_orders",
    extractedData: { medication: "Vitamin D3", dosage: "2000 IU", frequency: "daily", name: "Vitamin D3" },
    confidence: 0.88,
    emmaSuggestionText: "I noticed you take Vitamin D3 (2000 IU) daily — I've added it to your health tracker.",
  },
  {
    intentType: "diet_nutrition",
    extractedData: { goal: "reduce sugar intake", restriction: "low sugar", goals: ["reduce sugar intake", "eat more whole foods"] },
    confidence: 0.91,
    emmaSuggestionText: "You mentioned wanting to reduce sugar and eat more whole foods — I've saved your nutrition goals.",
  },
  {
    intentType: "evening_routine",
    extractedData: { activity: "Reading before bed", duration: 30, description: "Reading fiction for 30 minutes to wind down" },
    confidence: 0.87,
    emmaSuggestionText: "You shared that reading for 30 minutes before bed helps you wind down — added to your evening routine.",
  },
];

export const seedDemoInsights = api<SeedDemoRequest, SeedDemoResponse>(
  { expose: true, method: "POST", path: "/insights/seed-demo" },
  async (req) => {
    const { userId } = req;

    await db.exec`
      DELETE FROM conversation_detected_insights
      WHERE user_id = ${userId} AND status = 'pending'
    `;

    const demoSessionId = 999999;

    const insights: DetectedInsight[] = [];

    for (const demo of DEMO_INSIGHTS) {
      const inserted = await db.queryRow<DetectedInsight>`
        INSERT INTO conversation_detected_insights
          (session_id, user_id, intent_type, extracted_data, confidence, emma_suggestion_text, status)
        VALUES
          (${demoSessionId}, ${userId}, ${demo.intentType}, ${JSON.stringify(demo.extractedData)}::jsonb, ${demo.confidence}, ${demo.emmaSuggestionText}, 'pending')
        RETURNING
          id, session_id as "sessionId", user_id as "userId",
          intent_type as "intentType", extracted_data as "extractedData",
          confidence, emma_suggestion_text as "emmaSuggestionText",
          status, created_at as "createdAt", applied_at as "appliedAt",
          dismissed_at as "dismissedAt"
      `;
      if (inserted) insights.push(inserted);
    }

    return { insights };
  }
);
