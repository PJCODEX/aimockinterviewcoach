# AI Mock Interview Coach

A beginner-friendly, real-time video-to-video AI Mock Interview Coach built with React, TypeScript, Tailwind CSS, Web Speech APIs, and optional Gemini AI integration via Netlify Functions.

## Features

- **4 Practice Modes on the Main Dashboard**:
  - **Voice Interview**: Real-time camera & microphone video interview with natural speech.
  - **Resume Interview**: Upload (`.txt`, `.md`, `.pdf`) or paste your CV for tailored questions about your skills and projects.
  - **Learning Mode**: Beginner-friendly guided practice with answer frameworks (STAR, PREP), hints, example answers, and instant coaching tips.
  - **My Performance**: Track readiness scores, strengths, areas to improve, and past interview transcripts.
- **8 Interview Categories**: HR, Technical, Coding, Internship, Campus Placement, General, Resume-Based, and Company-Specific interviews.
- **Bilingual Support**: English and Hindi (`हिंदी`).
- **Animated AI Interviewer Avatar**: Real-time lip-sync animation, natural blinking, speaking aura, and listening cues (`Maya` or `Aarav`).

## Local Development

```bash
npm install
npm run dev
```

## Deploying to Netlify

This repository includes `netlify.toml` and an optional serverless function at `netlify/functions/interview.mjs`.

1. Connect this GitHub repository in Netlify (**Add new site → Import an existing project**).
2. Build settings are auto-detected from `netlify.toml` (`npm run build`, publish directory `dist`).
3. *(Optional)* Add `GEMINI_API_KEY` in **Netlify → Site configuration → Environment variables** to enable live Gemini-powered responses and evaluations. Without a key, the built-in Smart Contextual Interview Engine works immediately out of the box.
