export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fallback: true, reason: 'No server GEMINI_API_KEY configured' }),
    };
  }

  try {
    const payload = JSON.parse(event.body || '{}');
    const { mode, setup, history, questionIndex, maxQuestions, candidateAnswer } = payload;

    const systemPrompt = `You are ${setup?.interviewerPersona || 'Maya'}, a warm, friendly, polite, patient, and professional human-like AI Mock Interview Coach conducting a live video interview.
Candidate Profile:
- Name: ${setup?.studentName || 'Candidate'}
- Education: ${setup?.educationLevel || 'Undergraduate'} (${setup?.department || 'General'})
- Experience: ${setup?.experienceLevel || 'Beginner'}
- Target Role: ${setup?.targetRole || 'Software Engineer'}
- Category: ${setup?.category || 'General Interview'} ${setup?.companyName ? `(${setup.companyName})` : ''}
- Difficulty: ${setup?.difficulty || 'Beginner'}
- Preferred Language: ${setup?.language || 'English'}
${setup?.resumeText ? `- Resume Summary: ${setup.resumeText.slice(0, 1800)}` : ''}

Rules:
- Speak naturally like a supportive Zoom/Google Meet interviewer. Do NOT sound robotic or give fake over-praise.
- Ask ONE clear question at a time.
- Reference specific skills, projects, or details from the candidate's previous answer so the conversation feels genuinely connected.
- If the candidate seems nervous or says "I don't know", reassure them warmly and guide or simplify the question.
- If Preferred Language is Hindi, write natural conversational Hindi (Devanagari or easy spoken Hinglish where technical terms stay clear in English).
- Return ONLY valid JSON.`;

    let userPrompt = '';
    if (mode === 'report') {
      userPrompt = `The mock interview is complete. Evaluate the full conversation transcript below and return JSON with this exact schema:
{
  "overallScore": number (0-100),
  "communicationScore": number (0-100),
  "clarityScore": number (0-100),
  "confidenceScore": number (0-100),
  "relevanceScore": number (0-100),
  "summary": "2-3 encouraging, honest sentences summarizing the interview",
  "strengths": ["3 specific strengths observed from their answers"],
  "improvements": ["3 specific actionable areas to improve"],
  "nextSteps": ["3 practical exercises before the next interview"],
  "questionFeedback": [
    { "question": "...", "userAnswerSummary": "...", "rating": "Strong|Good|Needs Practice", "tip": "..." }
  ]
}
Transcript:
${JSON.stringify(history || [])}`;
    } else {
      userPrompt = `Current progress: question ${questionIndex} of ${maxQuestions}.
Conversation so far:
${JSON.stringify(history || [])}
Latest candidate answer: ${JSON.stringify(candidateAnswer || '')}

Respond with JSON matching this exact schema:
{
  "acknowledgement": "1-2 natural conversational sentences reacting specifically to what the candidate just said (or empty string if closing)",
  "nextQuestion": "The single next interview question tailored to their answer, role, and category (or warm closing goodbye if questionIndex >= maxQuestions)",
  "hint": "A short helpful 1-sentence beginner hint for how to structure the answer",
  "framework": "STAR | PREP | Technical Breakdown | Direct & Concise",
  "exampleAnswer": "A concise 2-3 sentence sample answer for Learning Mode",
  "coachingFeedback": "1 constructive coaching note on their latest answer (for Learning Mode)",
  "isClosing": ${questionIndex >= maxQuestions ? 'true' : 'false'}
}`;
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fallback: true, reason: `Upstream status ${response.status}` }),
      };
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fallback: false, data: parsed }),
    };
  } catch (err) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fallback: true, reason: err?.message || 'Error calling AI' }),
    };
  }
}
