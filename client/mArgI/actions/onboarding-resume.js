"use server"

import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI = null;
const rawKey = process.env.GEMINI_API_KEY || "";
let cleanKey = rawKey.split("#")[0].trim();
if (cleanKey.startsWith("AAIza")) {
    cleanKey = cleanKey.substring(1); // Fix common typo "AAIza" -> "AIza"
}
if (cleanKey) {
    genAI = new GoogleGenerativeAI(cleanKey);
}

export async function parseResumeForOnboarding(formData) {
  try {
    if (!genAI) {
      // Fallback if no GEMINI_API_KEY is defined in environment
      return { success: false, error: "AI Parsing is currently unavailabe. Please fill manually." };
    }

    const file = formData.get("resume");
    if (!file) throw new Error("No resume file provided");

    const arrayBuffer = await file.arrayBuffer();
    const base64String = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = file.type;
    const allowedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword"
    ];

    if (!allowedMimeTypes.includes(mimeType)) {
      throw new Error("Only PDF and Word documents (.docx, .doc) are supported currently.");
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `A user has uploaded their resume to create a profile.
    Please analyze the resume and return a JSON object with TWO main keys:
    1. "structuredData": A JSON object matching the schema below (for onboarding fields).
    2. "fullMarkdown": A clean, well-formatted Markdown version of the ENTIRE resume content, suitable for a resume builder.

    Schema for "structuredData":
    {
      "college": "",       // Name of the college/university. Leave empty if none found.
      "degree": "",        // Degree Level. MATCH ONE OF: "High School / Intermediate", "Diploma (Polytechnic/Vocational)", "Bachelor’s Degree (B.Tech, B.E., B.Sc, B.Com, B.A., BCA, BBA)", "Master’s Degree (M.Tech, M.E., M.Sc, MBA, MCA, M.Com, M.A.)", "Professional Certification (CA, CS, CMA)", "Doctorate / Ph.D.", "Post-Graduate Diploma (PGDM/Executive)". Leave empty if none fit.
      "branch": "",        // Field of study. Leave empty if none found.
      "isGraduated": true, // Boolean. SET TO TRUE if their education end date is in the past or they have completed their degree. SET TO FALSE ONLY if their end date is in the future or "Present".
      "currentYear": "",   // String of number (e.g., "1", "2", "3", "4"). Only fill if isGraduated is false. Determine based on dates.
      "graduationYear": "",// String of 4-digit year (e.g., "2022"). Only fill if isGraduated is true.
      "location": "",      // Country or general location of the individual.
      "skills": "",        // Comma-separated list of technical/professional skills.
      "bio": "",           // A short 1-2 sentence professional summary or bio written in first person.
      "experience": "",    // A string number representing total years of professional experience (e.g., "2" or "3"). Round to nearest integer. Leave empty if none.
      "currentLevel": "",  // Seniority Level. MATCH ONE OF: "Intern / Trainee", "Entry Level (Junior/Associate)", "Mid-Level (Lead/Senior)", "Management (Manager/Director)", "Executive (VP/C-Suite/Founder)". Leave empty if none.
      "department": "",    // Job Function. Give a short department name like "Technical", "Data", "Product & Design", "Operations", "Growth", or "Support".
      "specialization": "",// Trending Role. MATCH ONE OF: "Prompt Engineer / AI Orchestrator", "Sustainability / ESG Consultant", "Blockchain & Fintech Developer", "Cybersecurity Threat Hunter", "Renewable Energy Engineer", "Virtual Event Coordinator / Metaverse Guide". Leave empty if none.
      "workMode": "",      // Work preference. MATCH ONE OF: "Remote (Work from Anywhere)", "Hybrid (2-3 Days Office)", "On-site (100% Office)", "Digital Nomad (International Remote)". Leave empty if unknown.
      "expectedCurrency": ""// Currency expectation MATCH ONE OF: "INR", "USD", "EUR", "GBP". Leave empty if unknown.
    }

    Return ONLY a valid JSON object. DO NOT include markdown code block markers.`;

    const modelNames = ["gemini-3.1-flash-lite", "gemini-3-flash", "gemini-3.1-pro", "gemini-2.5-flash-lite"];
    let result = null;
    let lastError = null;

    for (const modelName of modelNames) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        result = await model.generateContent([
          prompt,
          {
            inlineData: {
              data: base64String,
              mimeType,
            },
          },
        ]);
        if (result && result.response) break;
      } catch (err) {
        lastError = err;
        console.warn(`Model ${modelName} failed, trying next...`, err.message);
        continue;
      }
    }

    if (!result) {
      throw new Error("All AI models failed to parse the resume. Please try again later or fill manually. Error: " + lastError?.message);
    }

    const text = result.response.text().trim();
    const cleanedText = text.replace(/```json/i, "").replace(/```/g, "").trim();

    const parsedResponse = JSON.parse(cleanedText);
    
    return { 
        success: true, 
        data: parsedResponse.structuredData,
        markdown: parsedResponse.fullMarkdown 
    };
  } catch (error) {
    console.error("Resume parsing error:", error);
    return { success: false, error: "Failed to parse resume: " + error.message };
  }
}
