
import { Injectable } from '@angular/core';
import { GoogleGenAI, Type, SchemaType } from '@google/genai';
import { Exam, Question } from '../types';

@Injectable({
  providedIn: 'root'
})
export class ExamService {
  private genAI: GoogleGenAI;

  constructor() {
    this.genAI = new GoogleGenAI({ apiKey: process.env['API_KEY']! });
  }

  async generateExam(pdfFiles: { base64: string, mimeType: string }[]): Promise<Exam> {
    const parts = pdfFiles.map(file => ({
      inlineData: {
        mimeType: file.mimeType,
        data: file.base64
      }
    }));

    // Execute requests in parallel to speed up generation
    const [mcqData, tfData, essayData] = await Promise.all([
      this.generateMCQSection(parts),
      this.generateTFSection(parts),
      this.generateEssaySection(parts)
    ]);

    // Merge and re-index questions
    let currentId = 1;
    const allQuestions: Question[] = [];

    const addQuestions = (qs: any[]) => {
      qs.forEach(q => {
        allQuestions.push({
          ...q,
          id: currentId++
        });
      });
    };

    addQuestions(mcqData.questions);
    addQuestions(tfData.questions);
    addQuestions(essayData.questions);

    return {
      title: essayData.title || "Comprehensive Exam",
      questions: allQuestions
    };
  }

  private async generateMCQSection(parts: any[]): Promise<{ questions: Question[] }> {
    const schema: SchemaType = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ["MCQ"] },
              questionText: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Exactly 4 options"
              },
              correctAnswer: { type: Type.STRING, description: "Must match one of the options exactly" },
              explanation: { type: Type.STRING }
            },
            required: ["type", "questionText", "options", "correctAnswer", "explanation"]
          }
        }
      },
      required: ["questions"]
    };

    const prompt = `Generate exactly 15 Multiple Choice Questions (MCQ) based on the documents. Difficulty: Mixed.`;
    return this.callAI(parts, prompt, schema);
  }

  private async generateTFSection(parts: any[]): Promise<{ questions: Question[] }> {
    const schema: SchemaType = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ["TF"] },
              questionText: { type: Type.STRING },
              correctAnswer: { type: Type.STRING, enum: ["True", "False"] },
              explanation: { type: Type.STRING }
            },
            required: ["type", "questionText", "correctAnswer", "explanation"]
          }
        }
      },
      required: ["questions"]
    };

    const prompt = `Generate exactly 10 True/False Questions (TF) based on the documents.`;
    return this.callAI(parts, prompt, schema);
  }

  private async generateEssaySection(parts: any[]): Promise<{ title: string, questions: Question[] }> {
    const schema: SchemaType = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "A creative title for the entire exam" },
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ["ESSAY"] },
              questionText: { type: Type.STRING },
              correctAnswer: { type: Type.STRING, description: "Key points for grading" },
              explanation: { type: Type.STRING }
            },
            required: ["type", "questionText", "correctAnswer", "explanation"]
          }
        }
      },
      required: ["title", "questions"]
    };

    const prompt = `Generate a creative exam Title and exactly 5 Essay Questions (ESSAY) based on the documents.`;
    return this.callAI(parts, prompt, schema);
  }

  private async callAI(parts: any[], prompt: string, schema: SchemaType): Promise<any> {
    const contents = {
      parts: [...parts, { text: prompt }]
    };

    let attempt = 0;
    const maxRetries = 3;
    let delay = 1000;

    while (attempt < maxRetries) {
      try {
        const response = await this.genAI.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
            systemInstruction: "You are an expert exam creator. Strict JSON output.",
            thinkingConfig: { thinkingBudget: 0 } // Disable thinking for lower latency
          }
        });

        const jsonText = response.text;
        if (!jsonText) throw new Error("No data returned from AI");
        
        return JSON.parse(jsonText);
      } catch (error) {
        attempt++;
        console.error(`AI Request failed (attempt ${attempt}):`, error);
        if (attempt >= maxRetries) throw error;
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
  }

  readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}
