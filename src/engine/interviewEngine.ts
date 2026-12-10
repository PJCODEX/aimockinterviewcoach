import {
  AIQuestionTurn,
  ConversationContextMemory,
  InterviewCategory,
  InterviewSetup,
  PerformanceReport,
  QuestionFeedbackItem,
  TranscriptMessage,
} from '../types/interview';
import { loadUserGeminiKey } from '../utils/storage';

export function getMaxQuestionsForDuration(minutes: 5 | 10 | 15): number {
  if (minutes === 5) return 4;
  if (minutes === 15) return 9;
  return 6;
}

const TECH_KEYWORDS = [
  'python', 'java', 'c++', 'c#', 'javascript', 'typescript', 'react', 'next.js', 'node',
  'angular', 'vue', 'sql', 'mysql', 'mongodb', 'postgres', 'html', 'css', 'tailwind',
  'django', 'flask', 'spring', 'docker', 'aws', 'git', 'machine learning', 'ai', 'data science',
  'pandas', 'excel', 'power bi', 'tableau', 'figma', 'flutter', 'android', 'kotlin', 'dsa',
  'data structures', 'algorithms', 'oop', 'dbms', 'operating system', 'networks', 'api', 'rest',
];

const UNCERTAINTY_PATTERNS = [
  "don't know", 'do not know', 'not sure', 'no idea', 'forgot', "can't remember",
  'nervous', 'scared', 'anxious', 'difficult', 'skip', 'pata nahi', 'nahi pata',
  'yaad nahi', 'dar lag', 'nervous hoon',
];

const POSITIVE_FEELING_PATTERNS = [
  'good', 'great', 'fine', 'excited', 'ready', 'confident', 'happy', 'well', 'awesome',
  'badhiya', 'accha', 'acha', 'theek', 'ready hoon',
];

export function analyzeAnswerContext(
  answer: string,
  prevMemory: ConversationContextMemory
): {
  memory: ConversationContextMemory;
  detectedTech: string[];
  isUncertain: boolean;
  isShort: boolean;
  mentionsProject: boolean;
  mentionsTeam: boolean;
  mentionsChallenge: boolean;
  wordCount: number;
} {
  const lower = answer.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const detectedTech = TECH_KEYWORDS.filter((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower);
  });

  const isUncertain = UNCERTAINTY_PATTERNS.some((p) => lower.includes(p));
  const isShort = wordCount > 0 && wordCount < 10;
  const mentionsProject = /\b(project|built|created|developed|app|website|portal|system|model|prototype)\b/i.test(lower);
  const mentionsTeam = /\b(team|group|partner|collaborat|lead|leader|hackathon|club|college)\b/i.test(lower);
  const mentionsChallenge = /\b(bug|error|issue|challenge|problem|difficult|deadline|fixed|solved)\b/i.test(lower);

  const mentionedSkills = Array.from(new Set([...prevMemory.mentionedSkills, ...detectedTech]));
  const nextMemory: ConversationContextMemory = {
    ...prevMemory,
    mentionedSkills,
    detectedNervousness: prevMemory.detectedNervousness || lower.includes('nervous') || lower.includes('scared'),
    averageWordCount:
      prevMemory.averageWordCount === 0
        ? wordCount
        : Math.round((prevMemory.averageWordCount + wordCount) / 2),
  };

  return {
    memory: nextMemory,
    detectedTech,
    isUncertain,
    isShort,
    mentionsProject,
    mentionsTeam,
    mentionsChallenge,
    wordCount,
  };
}

export function createInitialGreeting(setup: InterviewSetup): AIQuestionTurn {
  const name = setup.studentName.trim() || 'there';
  const persona = setup.interviewerPersona;
  const isHindi = setup.language === 'Hindi';

  if (isHindi) {
    return {
      acknowledgement: '',
      nextQuestion: `नमस्ते ${name}! आपके मॉक इंटरव्यू में आपका स्वागत है। मैं ${persona} हूँ, और आज मैं आपका इंटरव्यू लूंगी। आराम से गहरी सांस लें — आज आप कैसा महसूस कर रहे हैं?`,
      hint: 'बस एक छोटा और सहज जवाब दें, जैसे: "मैं अच्छा हूँ और आज के इंटरव्यू के लिए उत्साहित हूँ।"',
      framework: 'Warm Check-In',
      exampleAnswer: 'मैं बिल्कुल ठीक हूँ, धन्यवाद! थोड़ा उत्साहित हूँ और आज अभ्यास करने के लिए तैयार हूँ।',
      isClosing: false,
    };
  }

  return {
    acknowledgement: '',
    nextQuestion: `Hello ${name}! Welcome to your ${setup.category.toLowerCase()}. I'm ${persona}, and I'll be your interviewer today. Take a deep breath and relax — how are you feeling today?`,
    hint: 'Keep it natural and friendly — just a quick one-sentence greeting back is perfect.',
    framework: 'Warm Check-In',
    exampleAnswer: "I'm doing well, thank you for asking! A little excited, and ready to get started.",
    isClosing: false,
  };
}

interface QuestionTemplate {
  topic: string;
  en: string;
  hi: string;
  hintEn: string;
  hintHi: string;
  framework: string;
  exampleEn: string;
  exampleHi: string;
}

function getCategoryQuestionPool(setup: InterviewSetup, memory: ConversationContextMemory): QuestionTemplate[] {
  const role = setup.targetRole || 'Software Engineer';
  const dept = setup.department || 'your field';
  const company = setup.companyName.trim() || 'our company';
  const primarySkill =
    memory.mentionedSkills[0] ||
    setup.parsedResume?.skills[0] ||
    (dept.toLowerCase().includes('commerce') || dept.toLowerCase().includes('finance') ? 'Excel or Financial Analysis' : 'your core technical skills');
  const resumeProject = setup.parsedResume?.projects[0];

  const commonIntro: QuestionTemplate = {
    topic: 'self_intro',
    en: `Let's start with a classic one. Could you introduce yourself and share what sparked your interest in ${role}?`,
    hi: `चलिए एक आसान सवाल से शुरुआत करते हैं। क्या आप अपना परिचय दे सकते हैं और बता सकते हैं कि ${role} में आपकी रुचि कैसे शुरू हुई?`,
    hintEn: 'Use Present -> Past -> Future: your current studies/role, one key project or skill, and why this target role excites you.',
    hintHi: 'Present -> Past -> Future तरीका अपनाएं: अपनी पढ़ाई/अनुभव, एक मुख्य स्किल या प्रोजेक्ट, और यह रोल क्यों पसंद है।',
    framework: 'Present -> Past -> Future',
    exampleEn: `I'm a final-year ${dept} student who loves building practical solutions. Recently I worked with ${primarySkill} on a hands-on project, and I'm excited to grow into a ${role} role.`,
    exampleHi: `मैं ${dept} का छात्र हूँ और मुझे प्रैक्टिकल प्रोजेक्ट्स बनाना पसंद है। हाल ही में मैंने ${primarySkill} पर काम किया है और अब मैं ${role} के रूप में आगे बढ़ना चाहता हूँ।`,
  };

  const pools: Record<InterviewCategory, QuestionTemplate[]> = {
    'HR Interview': [
      commonIntro,
      {
        topic: 'strength_weakness',
        en: 'What would you say is one of your biggest strengths, and one area you are currently working to improve?',
        hi: 'आपकी सबसे बड़ी ताकत क्या है, और ऐसी कौन-सी एक चीज़ है जिसे आप अभी बेहतर बनाने पर काम कर रहे हैं?',
        hintEn: 'Pair your strength with a short real example. For the weakness, pick something genuine and share the step you take to improve it.',
        hintHi: 'अपनी ताकत के साथ एक छोटा उदाहरण दें, और कमजोरी के साथ यह बताएं कि आप उसे कैसे सुधार रहे हैं।',
        framework: 'Honest + Action Plan',
        exampleEn: 'One of my strengths is staying calm under deadlines — during finals I organized a study plan for my group. I used to overthink presentations, so now I practice aloud twice beforehand.',
        exampleHi: 'मेरी ताकत डेडलाइन में शांत रहकर काम करना है। पहले मुझे प्रेजेंटेशन में झिझक होती थी, लेकिन अब मैं पहले से अभ्यास करके इसे सुधार रहा हूँ।',
      },
      {
        topic: 'teamwork',
        en: 'Tell me about a time you worked in a team or group project. How did you handle differing opinions or responsibilities?',
        hi: 'किसी टीम या ग्रुप प्रोजेक्ट के बारे में बताएं। जब टीम में अलग-अलग राय थी, तो आपने उसे कैसे संभाला?',
        hintEn: 'Use STAR: Situation, Task, Action you took to listen and align the team, and Result.',
        hintHi: 'STAR तरीका इस्तेमाल करें: स्थिति, आपका काम, आपने टीम को कैसे जोड़ा, और नतीजा।',
        framework: 'STAR Method',
        exampleEn: 'In a college group project, two teammates disagreed on the design. I suggested listing pros and cons for both and testing a quick prototype, which helped us finish two days early.',
        exampleHi: 'कॉलेज के एक ग्रुप प्रोजेक्ट में हमारे विचारों में अंतर था। मैंने दोनों विकल्पों के फायदे लिखकर एक छोटा प्रोटोटाइप बनाने का सुझाव दिया, जिससे काम समय से पहले पूरा हुआ।',
      },
      {
        topic: 'motivation',
        en: `Why do you want to work as a ${role}, and what kind of work environment brings out your best?`,
        hi: `आप ${role} के तौर पर काम क्यों करना चाहते हैं, और किस तरह के माहौल में आप सबसे अच्छा प्रदर्शन करते हैं?`,
        hintEn: 'Connect your learning goals with collaborative culture and growth opportunities.',
        hintHi: 'अपने सीखने के लक्ष्यों को टीमवर्क और सीखने वाले माहौल से जोड़कर बताएं।',
        framework: 'PREP Structure',
        exampleEn: `I enjoy solving user problems and seeing tangible impact as a ${role}. I do my best work in supportive teams where feedback is open and people learn from each other.`,
        exampleHi: `मुझे समस्याएं सुलझाना और उसका असर देखना पसंद है। मैं ऐसे सहयोगी माहौल में सबसे अच्छा काम करता हूँ जहाँ सीखने और फीडबैक का मौका मिले।`,
      },
      {
        topic: 'pressure',
        en: 'Imagine you have two urgent tasks due on the same day. How would you prioritize and stay organized?',
        hi: 'मान लीजिए एक ही दिन दो ज़रूरी काम पूरे करने हैं। आप प्राथमिकता कैसे तय करेंगे और तनाव को कैसे संभालेंगे?',
        hintEn: 'Mention breaking tasks down, checking impact/deadlines, and communicating early if needed.',
        hintHi: 'काम को छोटे हिस्सों में बाँटने, डेडलाइन देखने और समय पर संवाद करने की बात करें।',
        framework: 'Step-by-Step Action',
        exampleEn: 'I would first check which task blocks others or has the tighter deadline, break both into 30-minute milestones, and communicate clearly with my mentor if I need a realistic timeline.',
        exampleHi: 'मैं पहले देखूंगा कि कौन-सा काम ज़्यादा ज़रूरी है, फिर दोनों को छोटे हिस्सों में बाँटकर पूरा करूंगा और ज़रूरत पड़ने पर टीम को समय पर अपडेट दूंगा।',
      },
      {
        topic: 'closing_q',
        en: 'Before we wrap up, where do you hope to grow over the next year, and what is one question you would ask an interviewer?',
        hi: 'समाप्त करने से पहले, अगले एक साल में आप खुद को कैसे आगे बढ़ते देखना चाहते हैं, और आप इंटरव्यूअर से कौन-सा एक सवाल पूछना चाहेंगे?',
        hintEn: 'Show curiosity! Asking about team expectations or learning opportunities in the first 90 days always leaves a great impression.',
        hintHi: 'जिज्ञासा दिखाएं — टीम की अपेक्षाओं या पहले 3 महीनों के सीखने के अवसरों के बारे में पूछना बहुत अच्छा लगता है।',
        framework: 'Growth + Curiosity',
        exampleEn: 'Over the next year, I want to build strong fundamentals and contribute reliably to real projects. I would ask what success looks like in the first 90 days.',
        exampleHi: 'अगले एक साल में मैं अपनी बुनियादी समझ मजबूत कर रियल प्रोजेक्ट्स में योगदान देना चाहता हूँ। मैं पूछूंगा कि पहले 90 दिनों में अच्छी परफॉर्मेंस कैसी दिखती है।',
      },
    ],
    'Technical Interview': [
      commonIntro,
      {
        topic: 'core_skill',
        en: `You have exposure to ${primarySkill}. How would you explain one core concept of ${primarySkill} to a junior student in simple words?`,
        hi: `आपने ${primarySkill} पर काम किया है। आप ${primarySkill} के किसी एक मुख्य कॉन्सेप्ट को किसी जूनियर छात्र को आसान शब्दों में कैसे समझाएंगे?`,
        hintEn: 'Start with a real-life analogy, then state what problem it solves.',
        hintHi: 'किसी रोज़मर्रा के उदाहरण से शुरुआत करें, फिर बताएं कि यह किस समस्या को हल करता है।',
        framework: 'Analogy -> Definition -> Use Case',
        exampleEn: `Think of an API like a waiter in a restaurant: you (the frontend) give an order, the waiter takes it to the kitchen (the server), and brings back the dish you asked for.`,
        exampleHi: `API को एक रेस्तरां के वेटर की तरह समझिए: आप ऑर्डर देते हैं, वेटर किचन से डेटा लाकर आपको देता है।`,
      },
      {
        topic: 'project_deep_dive',
        en: resumeProject
          ? `Looking at your resume, tell me about "${resumeProject.slice(0, 70)}". What was your exact role and the toughest technical hurdle?`
          : `Tell me about a technical project or assignment you built recently. What tools did you choose and why?`,
        hi: `अपने किसी तकनीकी प्रोजेक्ट या असाइनमेंट के बारे में बताएं। आपने उसमें कौन-सी तकनीक चुनी और क्यों?`,
        hintEn: 'Mention the goal, your tech stack, one bug or challenge you hit, and how you fixed it.',
        hintHi: 'प्रोजेक्ट का उद्देश्य, इस्तेमाल किए गए टूल्स, आई हुई एक मुश्किल और उसका हल बताएं।',
        framework: 'Goal -> Stack -> Challenge -> Fix',
        exampleEn: `I built a student task tracker using React and local storage. My biggest hurdle was keeping state synced cleanly across filters, which I solved by lifting state and normalizing the data structure.`,
        exampleHi: `मैंने एक टास्क ट्रैकर बनाया। इसमें डेटा को सही से सिंक करने में दिक्कत आई थी, जिसे मैंने स्टेट स्ट्रक्चर सुधारकर हल किया।`,
      },
      {
        topic: 'debugging',
        en: 'When your code or system suddenly breaks right before a submission or demo, what is your step-by-step debugging process?',
        hi: 'अगर किसी डेमो या सबमिशन से ठीक पहले आपका कोड काम करना बंद कर दे, तो आप स्टेप-बाय-स्टेप उसे कैसे डीबग करेंगे?',
        hintEn: 'Show calm logic: reproduce the bug, read the exact error message, isolate recent changes, test assumptions.',
        hintHi: 'शांत रहकर एरर मैसेज पढ़ना, बदलाव जांचना और छोटे हिस्सों में टेस्ट करना बताएं।',
        framework: 'Reproduce -> Isolate -> Verify',
        exampleEn: 'First I read the exact console or stack trace error rather than guessing. Then I check what changed last, reproduce it on minimal input, and verify the fix with edge cases.',
        exampleHi: 'सबसे पहले मैं एरर मैसेज ध्यान से पढ़ता हूँ, फिर आखिरी बदलाव जांचता हूँ और छोटे इनपुट पर टेस्ट करके सही समाधान पक्का करता हूँ।',
      },
      {
        topic: 'architecture_tradeoff',
        en: `For a ${role} role at ${setup.difficulty} level, how do you ensure your work is clean, readable, and easy for other teammates to maintain?`,
        hi: `एक ${role} के तौर पर आप यह कैसे सुनिश्चित करते हैं कि आपका काम या कोड साफ, समझने में आसान और टीम के लिए मेंटेनेबल हो?`,
        hintEn: 'Mention meaningful naming, breaking logic into small functions, comments for why (not what), and testing.',
        hintHi: 'साफ नामकरण, छोटे फंक्शन्स, ज़रूरी कमेंट्स और बेसिक टेस्टिंग का ज़िक्र करें।',
        framework: 'Clean Engineering Habits',
        exampleEn: 'I keep functions focused on one job, use clear variable names, handle empty/error states early, and write short notes whenever a business rule is non-obvious.',
        exampleHi: 'मैं फंक्शन्स को छोटा और स्पष्ट रखता हूँ, वेरिएबल्स के सही नाम देता हूँ और एज-केसेज़ को शुरू में ही हैंडल करता हूँ।',
      },
      {
        topic: 'tech_learning',
        en: 'Technology changes fast. Tell me about a new tool or concept you taught yourself recently and how you practiced it.',
        hi: 'टेक्नोलॉजी तेजी से बदलती है। हाल ही में आपने कौन-सी नई स्किल या टूल खुद से सीखा और उसका अभ्यास कैसे किया?',
        hintEn: 'Mention documentation, small hands-on mini-projects, and what clicked for you.',
        hintHi: 'बताएं कि आपने डॉक्यूमेंटेशन और छोटे प्रैक्टिस प्रोजेक्ट्स से कैसे सीखा।',
        framework: 'Learn -> Build -> Reflect',
        exampleEn: 'I recently learned TypeScript by converting one of my small JavaScript apps. Seeing type errors catch bugs before running the code made the value click immediately.',
        exampleHi: 'मैंने अपने एक छोटे जावास्क्रिप्ट प्रोजेक्ट को टाइपस्क्रिप्ट में बदलकर टाइपस्क्रिप्ट सीखा, जिससे मुझे इसके फायदे तुरंत समझ आए।',
      },
    ],
    'Coding Interview': [
      commonIntro,
      {
        topic: 'problem_approach',
        en: 'When you see an unfamiliar coding problem in an interview, walk me through what you do in the first 3 minutes before writing code.',
        hi: 'जब आपके सामने कोई नया कोडिंग सवाल आता है, तो कोड लिखने से पहले शुरुआती 3 मिनट में आप क्या करते हैं?',
        hintEn: 'Talk through clarifying inputs/outputs, checking edge cases (empty array, negative numbers), thinking of a brute-force idea first, then optimizing.',
        hintHi: 'इनपुट/आउटपुट समझना, एज-केस पूछना, पहले आसान तरीका सोचना और फिर उसे बेहतर बनाना बताएं।',
        framework: 'Clarify -> Brute Force -> Optimize',
        exampleEn: 'First I restate the problem in my own words and ask about edge cases like empty input or duplicates. Then I sketch a simple working solution and look for ways to reduce time complexity.',
        exampleHi: 'पहले मैं सवाल को अपने शब्दों में दोहराता हूँ, एज-केस पूछता हूँ, फिर आसान समाधान सोचकर उसकी टाइम कॉम्प्लेक्सिटी बेहतर करता हूँ।',
      },
      {
        topic: 'data_structures',
        en: 'Suppose you need to check quickly if a username already exists among 1 million users. Which data structure would you pick and why?',
        hi: 'मान लीजिए आपको 10 लाख यूज़र्स में से तुरंत चेक करना है कि कोई यूज़रनेम पहले से मौजूद है या नहीं। आप कौन-सा डेटा स्ट्रक्चर चुनेंगे और क्यों?',
        hintEn: 'Compare scanning an array O(n) vs using a Hash Set / Hash Map O(1) average lookup.',
        hintHi: 'Array में O(n) समय लगता है, जबकि Hash Set / Hash Map में औसतन O(1) समय लगता है।',
        framework: 'Choice + Time/Space Tradeoff',
        exampleEn: 'I would use a Hash Set or Hash Map because average lookup is O(1) constant time, whereas searching an unsorted list takes O(n) time.',
        exampleHi: 'मैं Hash Set या Hash Map चुनूंगा क्योंकि इसमें सर्च करने में औसतन O(1) समय लगता है, जबकि लिस्ट में O(n) लगता है।',
      },
      {
        topic: 'dry_run',
        en: 'Tell me about a tricky logic bug or edge case you caught by dry-running your code on paper or test cases.',
        hi: 'किसी ऐसे लॉजिक बग या एज-केस के बारे में बताएं जिसे आपने पेपर पर ड्राई-रन करके पकड़ा हो।',
        hintEn: 'Examples: off-by-one loop bounds, null values, empty strings, or integer overflow.',
        hintHi: 'जैसे लूप इंडेक्स की गलती, खाली इनपुट, या डुप्लीकेट वैल्यू।',
        framework: 'Bug -> Trace -> Prevention',
        exampleEn: 'In a binary search problem, my loop got stuck on a 2-element array because of how I updated `mid`. Tracing step-by-step on [2, 5] showed me the exact boundary fix.',
        exampleHi: 'बाइनरी सर्च में 2 एलिमेंट्स पर मेरा लूप अटक गया था। छोटे उदाहरण पर स्टेप-बाय-स्टेप ट्रेस करने से मुझे बाउंड्री की गलती मिल गई।',
      },
      {
        topic: 'recursion_iteration',
        en: `How do you decide whether to solve a problem iteratively with a loop versus using recursion?`,
        hi: `आप यह कैसे तय करते हैं कि किसी समस्या को लूप (iteration) से हल करना है या रिकर्शन (recursion) से?`,
        hintEn: 'Consider readability (trees/graphs favor recursion) vs stack memory overhead (deep inputs favor iteration).',
        hintHi: 'ट्री या ग्राफ जैसे सवालों में रिकर्शन आसान होता है, लेकिन मेमोरी बचाने के लिए लूप बेहतर हो सकता है।',
        framework: 'Compare Readability vs Stack Space',
        exampleEn: 'For tree or backtracking problems, recursion keeps the logic much cleaner. When input depth could be huge and cause a stack overflow, I prefer an explicit loop or stack.',
        exampleHi: 'ट्री और बैकट्रैकिंग के लिए रिकर्शन साफ रहता है, लेकिन बहुत गहरे इनपुट में स्टैक ओवरफ्लो से बचने के लिए मैं लूप पसंद करता हूँ।',
      },
      {
        topic: 'complexity',
        en: 'If you had to explain Time Complexity (Big-O) to a beginner in 30 seconds, how would you explain it?',
        hi: 'अगर आपको 30 सेकंड में किसी नए छात्र को Time Complexity (Big-O) समझाना हो, तो आप कैसे समझाएंगे?',
        hintEn: 'Explain that it measures how the number of steps grows as input size grows — not exact seconds on one computer.',
        hintHi: 'बताएं कि यह दिखाता है कि डेटा बढ़ने पर काम के स्टेप्स कितनी तेजी से बढ़ते हैं।',
        framework: 'Simple Concept + Example',
        exampleEn: 'Big-O describes how your algorithm scales when data grows. Finding one name on a page by scanning every line is O(n), while opening a dictionary in the middle each time is O(log n).',
        exampleHi: 'Big-O बताता है कि डेटा बढ़ने पर कोड की रफ्तार कैसे बदलती है। हर नाम पढ़ना O(n) है, और डिक्शनरी को बीच से खोलकर ढूँढना O(log n) है।',
      },
    ],
    'Internship Interview': [
      commonIntro,
      {
        topic: 'why_internship',
        en: `What are you hoping to learn most during an internship as a ${role}, and how have you prepared yourself so far?`,
        hi: `${role} की इंटर्नशिप के दौरान आप सबसे ज़्यादा क्या सीखना चाहते हैं, और अब तक आपने खुद को कैसे तैयार किया है?`,
        hintEn: 'Show eagerness to learn real workflows (code reviews, teamwork) plus one concrete thing you already practiced.',
        hintHi: 'रियल प्रोजेक्ट्स, टीम के साथ काम और अपनी अब तक की तैयारी का उदाहरण दें।',
        framework: 'Eagerness + Preparation',
        exampleEn: 'I want to experience production workflows like code reviews and collaborative deadlines. To prepare, I built two mini-projects and practiced using Git cleanly.',
        exampleHi: 'मैं असली प्रोजेक्ट वर्कफ़्लो और टीम के साथ काम करना सीखना चाहता हूँ। इसके लिए मैंने छोटे प्रोजेक्ट्स बनाए हैं और Git का अभ्यास किया है।',
      },
      {
        topic: 'mini_project',
        en: 'Even small college or personal projects count a lot! Walk me through one project or assignment you are proud of.',
        hi: 'छोटे कॉलेज या पर्सनल प्रोजेक्ट्स भी बहुत मायने रखते हैं! किसी ऐसे प्रोजेक्ट या असाइनमेंट के बारे में बताएं जिस पर आपको गर्व हो।',
        hintEn: 'Explain what it does in 1 sentence, what you built personally, and what you learned.',
        hintHi: 'एक लाइन में बताएं प्रोजेक्ट क्या करता है, आपने क्या बनाया, और इससे क्या सीखा।',
        framework: 'What -> Your Contribution -> Learning',
        exampleEn: 'I built a simple expense tracker for students. I handled the input form validation and summary chart, and learned how important clear error messages are for users.',
        exampleHi: 'मैंने छात्रों के लिए एक खर्च ट्रैकर बनाया। इसमें मैंने डेटा एंट्री और चार्ट पर काम किया और यूज़र एक्सपीरियंस के बारे में सीखा।',
      },
      {
        topic: 'asking_help',
        en: 'During an internship, if you get stuck on a task for over an hour, what do you do?',
        hi: 'इंटर्नशिप के दौरान अगर आप किसी काम में एक घंटे से ज़्यादा अटक जाएं, तो आप क्या करेंगे?',
        hintEn: 'Try researching & debugging for 20-30 mins first, then ask a mentor with clear context of what you already tried.',
        hintHi: 'पहले खुद कोशिश करना और फिर अपने मेंटर से यह बताकर मदद मांगना कि आपने क्या-क्या ट्राई किया है।',
        framework: 'Try First -> Document -> Ask Smartly',
        exampleEn: 'I spend 20 to 30 minutes checking docs and testing hypotheses. If I am still blocked, I message my mentor summarizing the error and the two things I already tried so I respect their time.',
        exampleHi: 'मैं पहले 20-30 मिनट खुद डॉक्यूमेंटेशन देखता हूँ, और फिर भी हल न मिले तो अपने मेंटर को एरर और अपनी कोशिशों के साथ साफ सवाल पूछता हूँ।',
      },
      {
        topic: 'availability_commit',
        en: 'How do you balance college classes or exams with practical skill-building or internship responsibilities?',
        hi: 'आप कॉलेज की पढ़ाई और परीक्षाओं के साथ प्रैक्टिकल स्किल्स या इंटर्नशिप की ज़िम्मेदारियों को कैसे संतुलित करते हैं?',
        hintEn: 'Share a realistic routine: time-blocking, daily consistency, or communicating exam dates ahead of time.',
        hintHi: 'अपना टाइम-मैनेजमेंट रूटीन और पहले से प्लानिंग करने का तरीका साझा करें।',
        framework: 'Routine + Proactive Communication',
        exampleEn: 'I block dedicated evening hours for project work and keep a weekly task list. During exam weeks, I plan ahead and let teammates know my schedule early.',
        exampleHi: 'मैं रोज़ शाम का समय प्रैक्टिकल अभ्यास के लिए तय रखता हूँ और परीक्षा के समय पहले से प्लान बनाकर टीम को सूचित कर देता हूँ।',
      },
    ],
    'Campus Placement Interview': [
      commonIntro,
      {
        topic: 'academics_favorite',
        en: `Since you are from ${dept}, which subject in your curriculum did you enjoy the most, and why?`,
        hi: `आप ${dept} से हैं — आपकी पढ़ाई में आपका सबसे पसंदीदा विषय कौन-सा रहा है और क्यों?`,
        hintEn: 'Pick a subject relevant to your target role and connect one concept from it to real-world use.',
        hintHi: 'अपने लक्ष्य वाले रोल से जुड़ा कोई विषय चुनें और उसका प्रैक्टिकल उपयोग बताएं।',
        framework: 'Subject -> Concept -> Real Use',
        exampleEn: 'I really enjoyed Database Management Systems because organizing data cleanly with normalization and writing fast SQL queries directly powers almost every real application.',
        exampleHi: 'मुझे DBMS विषय बहुत पसंद आया क्योंकि सही डेटा डिज़ाइन और SQL क्वेरीज़ लगभग हर असली एप्लिकेशन की नींव हैं।',
      },
      {
        topic: 'final_year_project',
        en: 'In campus placements, panels love hearing about your major or minor project. What problem did your project solve?',
        hi: 'कैंपस प्लेसमेंट में आपके मेजर या माइनर प्रोजेक्ट पर ज़रूर बात होती है। आपके प्रोजेक्ट ने कौन-सी समस्या हल की?',
        hintEn: 'Focus on the problem statement, your exact individual contribution, and one measurable outcome.',
        hintHi: 'समस्या क्या थी, उसमें आपका व्यक्तिगत योगदान क्या था, और उसका परिणाम बताएं।',
        framework: 'Problem -> My Role -> Outcome',
        exampleEn: 'Our team built a campus lost-and-found portal so students didn’t have to spam group chats. I built the search and claim verification flow.',
        exampleHi: 'हमारी टीम ने कैंपस के लिए एक खोया-पाया पोर्टल बनाया। मैंने उसमें सर्च और क्लेम वेरिफिकेशन वाला हिस्सा तैयार किया।',
      },
      {
        topic: 'adaptability',
        en: 'In your first job after college, you might be placed in a new tech stack or team. How comfortable are you adapting quickly?',
        hi: 'कॉलेज के बाद पहली नौकरी में आपको किसी नई तकनीक या टीम में काम मिल सकता है। आप नए बदलावों के साथ कितनी जल्दी तालमेल बिठाते हैं?',
        hintEn: 'Give an example of learning a new tool or adapting during a college event or semester.',
        hintHi: 'किसी नए टूल या नई परिस्थिति को जल्दी सीखने का एक छोटा उदाहरण दें।',
        framework: 'Mindset + Proof Example',
        exampleEn: 'I focus on core fundamentals because syntax changes, but logic stays similar. Last semester I picked up a new framework in one weekend to meet a hackathon deadline.',
        exampleHi: 'मैं बुनियादी कॉन्सेप्ट्स पर ध्यान देता हूँ जिससे नई तकनीक सीखना आसान हो जाता है। पिछले सेमेस्टर में मैंने हैकाथॉन के लिए एक नया टूल दो दिन में सीखा था।',
      },
      {
        topic: 'relocation_team',
        en: 'Campus hires often work in cross-functional teams or new cities. What excites you most about starting your full-time career?',
        hi: 'कैंपस से चुने जाने के बाद नई टीमों या नए शहर में काम करने का मौका मिलता है। अपने करियर की शुरुआत को लेकर आप सबसे ज़्यादा किस बात से उत्साहित हैं?',
        hintEn: 'Express openness to learning, collaborating with seniors, and taking ownership.',
        hintHi: 'सीखने की उत्सुकता, सीनियर्स से मार्गदर्शन और ज़िम्मेदारी लेने की भावना दिखाएं।',
        framework: 'Positive Attitude + Ownership',
        exampleEn: 'I am excited to learn from experienced engineers, take ownership of real tasks, and grow both technically and professionally in a new environment.',
        exampleHi: 'मैं अनुभवी लोगों से सीखने, असली काम की ज़िम्मेदारी लेने और नए माहौल में आगे बढ़ने के लिए बहुत उत्साहित हूँ।',
      },
    ],
    'General Interview': [
      commonIntro,
      {
        topic: 'skills_background',
        en: `Which skills or tools do you feel most confident using right now for a ${role} role?`,
        hi: `${role} रोल के लिए अभी आप किन स्किल्स या टूल्स में सबसे ज़्यादा आत्मविश्वास महसूस करते हैं?`,
        hintEn: 'Pick 2-3 honest skills and briefly say where you used each one.',
        hintHi: '2-3 ईमानदार स्किल्स चुनें और बताएं कि आपने उनका उपयोग कहाँ किया है।',
        framework: 'Top 2-3 Skills + Context',
        exampleEn: `Right now I'm most confident with ${primarySkill} and structured problem-solving, which I've practiced in my coursework and personal mini-projects.`,
        exampleHi: `अभी मुझे ${primarySkill} और समस्या सुलझाने में सबसे ज़्यादा भरोसा है, जिसका मैंने अपने कोर्स और प्रोजेक्ट्स में अभ्यास किया है।`,
      },
      {
        topic: 'problem_solving',
        en: 'Tell me about a time you faced an unexpected challenge — in studies, work, or daily life — and how you solved it.',
        hi: 'किसी ऐसी अनपेक्षित चुनौती के बारे में बताएं जिसका सामना आपने पढ़ाई या काम में किया और उसे कैसे हल किया।',
        hintEn: 'Keep it simple with STAR: what went wrong, what you tried, and what you learned.',
        hintHi: 'STAR तरीका अपनाएं: क्या मुश्किल आई, आपने क्या कदम उठाए और क्या सीखा।',
        framework: 'STAR Method',
        exampleEn: 'Before a presentation, our shared slides file got corrupted. I stayed calm, recovered an earlier version from history, and rebuilt the missing two slides in 20 minutes.',
        exampleHi: 'एक प्रेजेंटेशन से पहले हमारी फाइल खराब हो गई थी। मैंने घबराए बिना पुराना वर्जन रिकवर किया और 20 मिनट में बची हुई स्लाइड्स दोबारा बना लीं।',
      },
      {
        topic: 'feedback',
        en: 'How do you usually react when someone gives you constructive feedback or points out a mistake?',
        hi: 'जब कोई आपको सुधार के लिए फीडबैक देता है या आपकी कोई गलती बताता है, तो आप उसे कैसे लेते हैं?',
        hintEn: 'Show maturity: listen without getting defensive, ask a clarifying question, and apply it.',
        hintHi: 'शांति से सुनना, सही वजह समझना और उसे आगे लागू करना बताएं।',
        framework: 'Listen -> Clarify -> Improve',
        exampleEn: 'I try to listen carefully without taking it personally, ask what a better approach looks like, and make a note so I improve the very next time.',
        exampleHi: 'मैं इसे व्यक्तिगत रूप से लिए बिना ध्यान से सुनता हूँ, बेहतर तरीका पूछता हूँ और अगली बार उसे लागू करता हूँ।',
      },
      {
        topic: 'future_goals',
        en: `What motivates you to pursue ${role}, and what is one skill you want to master in the next 6 months?`,
        hi: `आपको ${role} की दिशा में आगे बढ़ने की प्रेरणा कहाँ से मिलती है, और अगले 6 महीनों में आप कौन-सी एक स्किल मास्टर करना चाहते हैं?`,
        hintEn: 'Connect your curiosity to a specific, realistic 6-month learning goal.',
        hintHi: 'अपनी रुचि को अगले 6 महीनों के एक स्पष्ट सीखने के लक्ष्य से जोड़ें।',
        framework: 'Motivation + 6-Month Goal',
        exampleEn: 'I love seeing ideas turn into useful tools for people. In the next 6 months, I want to deepen my system thinking and communication under pressure.',
        exampleHi: 'मुझे आइडियाज़ को उपयोगी चीज़ों में बदलते देखना अच्छा लगता है। अगले 6 महीनों में मैं अपनी तकनीकी और संवाद क्षमता को और मजबूत करना चाहता हूँ।',
      },
    ],
    'Resume-Based Interview': [
      commonIntro,
      {
        topic: 'resume_skills',
        en:
          setup.parsedResume && setup.parsedResume.skills.length > 0
            ? `I noticed ${setup.parsedResume.skills.slice(0, 3).join(', ')} on your resume. Which of these have you used most deeply in a real project?`
            : `Looking at the skills listed on your CV, which one are you strongest in, and where have you applied it?`,
        hi:
          setup.parsedResume && setup.parsedResume.skills.length > 0
            ? `आपके रिज्यूमे में मैंने ${setup.parsedResume.skills.slice(0, 3).join(', ')} देखा। इनमें से किसका उपयोग आपने किसी असली प्रोजेक्ट में सबसे गहराई से किया है?`
            : `आपके CV में दी गई स्किल्स में से आपकी सबसे मजबूत स्किल कौन-सी है, और आपने इसे कहाँ इस्तेमाल किया है?`,
        hintEn: 'Only highlight what you can confidently explain! Give one concrete example of using that skill.',
        hintHi: 'उसी स्किल के बारे में बताएं जिसे आप अच्छे से समझा सकें और उसका एक ठोस उदाहरण दें।',
        framework: 'Skill -> Proof -> Outcome',
        exampleEn: `Out of my listed skills, I've used ${primarySkill} the most. I applied it to build interactive features and learned how to structure components cleanly.`,
        exampleHi: `मेरी स्किल्स में मैंने ${primarySkill} का सबसे ज़्यादा इस्तेमाल किया है। इससे मैंने कई प्रैक्टिकल फीचर्स बनाए हैं।`,
      },
      {
        topic: 'resume_project',
        en: resumeProject
          ? `Can you walk me through this item on your CV: "${resumeProject.slice(0, 80)}"? Why did you build it and what was your contribution?`
          : `Tell me about the most important project or experience on your resume. What was the goal and what did you personally build?`,
        hi: resumeProject
          ? `आपके CV में लिखे इस बिंदु के बारे में बताएं: "${resumeProject.slice(0, 80)}"। इसे बनाने के पीछे क्या उद्देश्य था और आपका योगदान क्या रहा?`
          : `अपने रिज्यूमे के सबसे महत्वपूर्ण प्रोजेक्ट या अनुभव के बारे में बताएं। आपका व्यक्तिगत योगदान क्या था?`,
        hintEn: 'Be specific about "I" vs "we" — interviewers want to know what YOU personally owned.',
        hintHi: '"हमने" के बजाय स्पष्ट बताएं कि "मैंने" इसमें क्या हिस्सा खुद बनाया।',
        framework: 'Context -> My Ownership -> Result',
        exampleEn: 'In that project, I personally owned the frontend layout and API integration. It taught me how to handle loading states and user validation cleanly.',
        exampleHi: 'इस प्रोजेक्ट में मैंने खुद फ्रंटएंड और डेटा इंटीग्रेशन संभाला। इससे मुझे यूज़र वैलिडेशन और एरर हैंडलिंग की अच्छी समझ मिली।',
      },
      {
        topic: 'resume_challenge',
        en: 'What was one decision or mistake you would do differently if you rebuilt that resume project today?',
        hi: 'अगर आप आज अपने उस रिज्यूमे प्रोजेक्ट को दोबारा बनाएं, तो उसमें क्या सुधार या अलग बदलाव करेंगे?',
        hintEn: 'Self-reflection shows maturity! Mention cleaner design, automated tests, or better performance.',
        hintHi: 'आत्म-विश्लेषण बहुत अच्छा लगता है — बेहतर डिज़ाइन, टेस्टिंग या परफॉर्मेंस का ज़िक्र करें।',
        framework: 'Reflect -> Improve',
        exampleEn: 'If I rebuilt it today, I would add better mobile responsiveness from day one and write unit tests for the core calculations.',
        exampleHi: 'अगर मैं इसे आज दोबारा बनाऊं, तो शुरू से ही मोबाइल डिज़ाइन और मुख्य लॉजिक के लिए टेस्ट केस जोड़ूंगा।',
      },
      {
        topic: 'resume_fit',
        en: `How do the experiences on your resume prepare you to succeed as a ${role}?`,
        hi: `आपके रिज्यूमे में शामिल अनुभव आपको एक ${role} के रूप में सफल होने के लिए कैसे तैयार करते हैं?`,
        hintEn: 'Connect 2 dots from your CV directly to what a ${role} does every day.',
        hintHi: 'अपने CV के 2 अनुभवों को ${role} की रोज़मर्रा की ज़रूरतों से जोड़ें।',
        framework: 'CV Evidence -> Role Fit',
        exampleEn: `My hands-on project work taught me debugging and fast iteration, while my coursework gave me strong fundamentals — both of which directly support a ${role} role.`,
        exampleHi: `मेरे प्रोजेक्ट्स ने मुझे तेज़ी से सीखना और समस्याएं हल करना सिखाया, जो ${role} की भूमिका के लिए सीधे उपयोगी है।`,
      },
    ],
    'Company-Specific Interview': [
      commonIntro,
      {
        topic: 'why_company',
        en: `What interests you specifically about ${company}, and why do you see yourself thriving there as a ${role}?`,
        hi: `${company} में आपको विशेष रूप से क्या आकर्षित करता है, और आप वहाँ ${role} के रूप में खुद को क्यों देखते हैं?`,
        hintEn: 'Mention the company’s products, users, learning culture, or scale — and how your skills align.',
        hintHi: 'कंपनी के प्रोडक्ट्स, सीखने की संस्कृति या स्तर के साथ अपनी रुचि को जोड़ें।',
        framework: 'Company Value + Your Fit',
        exampleEn: `I admire how ${company} builds products used at real scale while valuing engineering quality. As a ${role}, I want to contribute my ${primarySkill} skills and learn from strong mentors.`,
        exampleHi: `मुझे ${company} के प्रोडक्ट्स की गुणवत्ता और बड़े स्तर पर उनका प्रभाव बहुत पसंद है। मैं वहाँ अपनी ${primarySkill} स्किल्स के साथ सीखना और योगदान देना चाहता हूँ।`,
      },
      {
        topic: 'ownership_scale',
        en: `At ${company}, teams value ownership and user empathy. Tell me about a time you went the extra mile to make something better for a user or teammate.`,
        hi: `${company} जैसी जगहों पर ओनरशिप और यूज़र की समझ को बहुत महत्व दिया जाता है। किसी ऐसे मौके के बारे में बताएं जब आपने किसी काम को बेहतर बनाने के लिए अतिरिक्त प्रयास किया हो।`,
        hintEn: 'Share even a small story where you noticed a gap and fixed it without being asked.',
        hintHi: 'कोई छोटा उदाहरण भी चलेगा जहाँ आपने खुद पहल करके किसी चीज़ को बेहतर बनाया।',
        framework: 'STAR Method',
        exampleEn: 'In a team submission, I noticed users were confused by our form labels, so I stayed an extra hour to add clear helper text and validation hints, which cut errors completely.',
        exampleHi: 'एक प्रोजेक्ट में मैंने देखा कि यूज़र्स को फॉर्म समझने में दिक्कत हो रही थी, इसलिए मैंने खुद पहल करके साफ निर्देश और वैलिडेशन जोड़े।',
      },
      {
        topic: 'role_scenario',
        en: `Suppose on your first month at ${company} as a ${role}, you are handed an unfamiliar codebase or process with light documentation. How do you ramp up?`,
        hi: `मान लीजिए ${company} में आपके पहले महीने में आपको एक नया सिस्टम या कोडबेस दिया जाता है जिसकी डॉक्यूमेंटेशन कम है। आप उसे जल्दी कैसे समझेंगे?`,
        hintEn: 'Run it locally, trace one end-to-end flow, read tests, take notes, and ask focused questions.',
        hintHi: 'सिस्टम को चलाकर देखना, एक मुख्य फ्लो समझना, नोट्स बनाना और सटीक सवाल पूछना बताएं।',
        framework: 'Explore -> Trace -> Document',
        exampleEn: 'I would start by running the project locally, tracing one core user flow from start to finish, checking existing tests, and documenting what I learn to share back with the team.',
        exampleHi: 'मैं सबसे पहले सिस्टम को लोकली चलाकर देखूंगा, एक मुख्य यूज़र फ्लो को समझूंगा और अपने नोट्स तैयार करूंगा।',
      },
      {
        topic: 'company_bar',
        en: `What do you think separates a good ${role} from a truly great one at ${company}?`,
        hi: `आपके अनुसार ${company} में एक अच्छे ${role} और एक बेहतरीन ${role} के बीच क्या अंतर होता है?`,
        hintEn: 'Think beyond technical skills: clear communication, user focus, reliability, and curiosity.',
        hintHi: 'सिर्फ तकनीकी ज्ञान से आगे सोचें: साफ संवाद, यूज़र पर ध्यान, विश्वसनीयता और सीखने की ललक।',
        framework: 'Technical + Mindset',
        exampleEn: 'Technical skill gets the job started, but a great teammate communicates clearly, cares about the end user, and helps lift the people around them.',
        exampleHi: 'तकनीकी समझ ज़रूरी है, लेकिन एक बेहतरीन प्रोफेशनल साफ संवाद करता है, यूज़र की ज़रूरत समझता है और टीम को साथ लेकर चलता है।',
      },
    ],
  };

  return pools[setup.category] || pools['General Interview'];
}

function buildHumanAcknowledgement(
  answer: string,
  questionIndex: number,
  setup: InterviewSetup,
  analysis: ReturnType<typeof analyzeAnswerContext>
): string {
  const isHindi = setup.language === 'Hindi';
  const name = setup.studentName.trim();
  const lower = answer.toLowerCase();

  // Warmup reaction (after "How are you feeling today?")
  if (questionIndex === 0) {
    if (analysis.isUncertain || lower.includes('nervous') || lower.includes('scared') || lower.includes('tense')) {
      return isHindi
        ? `यह बिल्कुल स्वाभाविक है${name ? `, ${name}` : ''} — थोड़ा नर्वस होना दिखाता है कि आप इसे गंभीरता से ले रहे हैं। इसे बस एक दोस्ताना बातचीत की तरह लीजिए, कोई दबाव नहीं है।`
        : `That's completely normal${name ? `, ${name}` : ''} — feeling a little nervous just means you care. Think of this as a friendly practice chat with zero pressure.`;
    }
    if (POSITIVE_FEELING_PATTERNS.some((p) => lower.includes(p))) {
      return isHindi
        ? `यह सुनकर बहुत अच्छा लगा! यही सकारात्मक ऊर्जा इंटरव्यू में काफी मदद करती है।`
        : `That's great to hear! Bringing a calm, positive mindset makes a big difference.`;
    }
    return isHindi
      ? `अच्छा लगा आपसे जुड़कर${name ? `, ${name}` : ''}। चलिए आराम से शुरुआत करते हैं।`
      : `Thanks for sharing${name ? `, ${name}` : ''}. Let's ease right into it.`;
  }

  // Uncertain / "I don't know"
  if (analysis.isUncertain) {
    return isHindi
      ? `ईमानदारी से बताने के लिए धन्यवाद — हर सवाल का जवाब आना ज़रूरी नहीं है। चलिए एक अलग और आसान पहलू पर बात करते हैं।`
      : `I appreciate your honesty — nobody knows everything, and being honest is much better than guessing. Let's look at another angle.`;
  }

  // React to specific tech mentioned!
  if (analysis.detectedTech.length > 0) {
    const techList = analysis.detectedTech.slice(0, 2).join(' and ');
    return isHindi
      ? `बहुत बढ़िया — आपने ${techList} का ज़िक्र किया, जो आज के समय में काफी उपयोगी स्किल है।`
      : `Nice! You mentioned ${techList}, which is very relevant for a ${setup.targetRole} role.`;
  }

  if (analysis.mentionsProject) {
    return isHindi
      ? `यह सुनकर अच्छा लगा कि आपने प्रैक्टिकल प्रोजेक्ट पर काम किया है — अनुभव से सीखना सबसे बेहतरीन होता है।`
      : `That sounds like a solid hands-on project — practical building teaches you so much more than theory alone.`;
  }

  if (analysis.mentionsTeam) {
    return isHindi
      ? `टीमवर्क का यह अनुभव काफी महत्वपूर्ण है, क्योंकि असली काम हमेशा टीम के साथ मिलकर ही होता है।`
      : `Good point on teamwork — collaborating well with others is huge in any real workplace.`;
  }

  if (analysis.isShort) {
    return isHindi
      ? `समझ गया, धन्यवाद। अगले सवाल में आप चाहें तो थोड़ा और उदाहरण जोड़ सकते हैं।`
      : `Got it, thanks for sharing that briefly. Feel free to add a quick example whenever you'd like as we go.`;
  }

  const naturalAcksEn = [
    'That makes a lot of sense — thank you for explaining your thought process clearly.',
    'Good perspective! I like how you broke that down.',
    'Thank you for sharing that example — it gives me a much clearer picture of how you work.',
  ];
  const naturalAcksHi = [
    'बहुत अच्छा — आपने अपनी बात काफी साफ तरीके से रखी।',
    'यह एक अच्छा नज़रिया है। आपके सोचने का तरीका स्पष्ट दिखा।',
    'उदाहरण के साथ समझाने के लिए धन्यवाद, इससे आपकी समझ साफ दिखती है।',
  ];

  const list = isHindi ? naturalAcksHi : naturalAcksEn;
  return list[questionIndex % list.length];
}

function buildCoachingFeedback(
  answer: string,
  analysis: ReturnType<typeof analyzeAnswerContext>,
  isHindi: boolean
): string {
  if (!answer.trim()) {
    return isHindi ? 'जवाब रिकॉर्ड नहीं हुआ — अगली बार माइक चेक करें या टेक्स्ट में लिखें।' : 'No answer was captured — try speaking clearly or typing in the box.';
  }
  if (analysis.isUncertain) {
    return isHindi
      ? 'टिप: अगर कोई सवाल न आए, तो जो थोड़ा भी संबंधित कॉन्सेप्ट आता है उसे शांत रहकर बताएं और सीखने की इच्छा दिखाएं।'
      : 'Tip: When unsure, share what related concept you DO know and how you would look it up — interviewers value a learning mindset.';
  }
  if (analysis.wordCount < 14) {
    return isHindi
      ? 'टिप: आपका जवाब सही दिशा में था, लेकिन 2-3 वाक्यों में एक छोटा उदाहरण जोड़ने से जवाब और प्रभावशाली बनेगा।'
      : 'Tip: Good start! Try expanding to 2–4 sentences with one specific example to make your answer much stronger.';
  }
  if (analysis.detectedTech.length > 0 || analysis.mentionsProject || analysis.mentionsChallenge) {
    return isHindi
      ? 'बढ़िया जवाब! आपने ठोस उदाहरण और तकनीकी संदर्भ जोड़ा, जिससे आपका उत्तर विश्वसनीय लगा।'
      : 'Nice work! Including concrete tools, projects, or actions made your answer credible and easy to follow.';
  }
  return isHindi
    ? 'अच्छा प्रवाह! और बेहतर बनाने के लिए उत्तर के अंत में एक छोटा नतीजा या सीख (Result) जोड़ें।'
    : 'Clear response! To level it up even further, finish with the result or what you learned from that experience.';
}

export async function generateNextInterviewTurn(params: {
  setup: InterviewSetup;
  history: TranscriptMessage[];
  questionIndex: number;
  maxQuestions: number;
  candidateAnswer: string;
  memory: ConversationContextMemory;
}): Promise<{ turn: AIQuestionTurn; memory: ConversationContextMemory; usedGemini: boolean }> {
  const { setup, history, questionIndex, maxQuestions, candidateAnswer, memory } = params;
  const analysis = analyzeAnswerContext(candidateAnswer, memory);
  const nextMemory = analysis.memory;

  // 1. Optional user-supplied Gemini API key (client-side opt-in) or Netlify Function
  const userKey = loadUserGeminiKey();
  if (userKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7500);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(userKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text: `You are ${setup.interviewerPersona}, a friendly, patient, polite human-like AI interviewer for ${setup.studentName || 'the candidate'} (${setup.educationLevel}, ${setup.department}, ${setup.experienceLevel}) applying for ${setup.targetRole} (${setup.category}, ${setup.difficulty}, Language: ${setup.language}). Ask ONE natural conversational question at a time referencing their last answer. Return ONLY JSON with keys: acknowledgement, nextQuestion, hint, framework, exampleAnswer, coachingFeedback, isClosing.`,
                },
              ],
            },
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Question ${questionIndex} of ${maxQuestions}. Transcript: ${JSON.stringify(
                      history.slice(-8)
                    )}. Latest answer: ${JSON.stringify(candidateAnswer)}.`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
          }),
        }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as AIQuestionTurn;
          if (parsed?.nextQuestion) {
            return { turn: parsed, memory: nextMemory, usedGemini: true };
          }
        }
      }
    } catch {
      // Fall through cleanly to Netlify function or local smart engine
    }
  }

  // 2. Try Netlify Function (when deployed with GEMINI_API_KEY env var)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('/.netlify/functions/interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode: 'turn',
        setup,
        history: history.slice(-10),
        questionIndex,
        maxQuestions,
        candidateAnswer,
      }),
    });
    clearTimeout(timeout);
    if (res.ok) {
      const json = await res.json();
      if (!json.fallback && json.data?.nextQuestion) {
        return { turn: json.data as AIQuestionTurn, memory: nextMemory, usedGemini: true };
      }
    }
  } catch {
    // Local dev without netlify dev or offline — seamlessly use local Smart Interview Engine
  }

  // 3. Built-in Contextual Smart Interview Engine (zero-dependency, instant, realistic)
  const isHindi = setup.language === 'Hindi';
  const acknowledgement = buildHumanAcknowledgement(candidateAnswer, questionIndex, setup, analysis);
  const coachingFeedback = buildCoachingFeedback(candidateAnswer, analysis, isHindi);

  // Closing turn when all questions are completed
  if (questionIndex >= maxQuestions) {
    const name = setup.studentName.trim() || (isHindi ? 'दोस्त' : 'there');
    const closingQuestion = isHindi
      ? `${name}, आज के मॉक इंटरव्यू में शामिल होने के लिए बहुत-बहुत धन्यवाद! आपने पूरे आत्मविश्वास के साथ सवालों के जवाब दिए। अब मैं आपकी विस्तृत परफॉर्मेंस रिपोर्ट तैयार कर रही हूँ।`
      : `Thank you so much for your time today, ${name}! You handled the conversation really thoughtfully. I'm putting together your personalized performance report right now.`;

    return {
      turn: {
        acknowledgement,
        nextQuestion: closingQuestion,
        hint: '',
        framework: 'Interview Complete',
        exampleAnswer: '',
        coachingFeedback,
        isClosing: true,
      },
      memory: nextMemory,
      usedGemini: false,
    };
  }

  // Dynamic contextual follow-up if candidate just introduced themselves and mentioned a tech skill!
  if (questionIndex === 1 && analysis.detectedTech.length > 0 && !nextMemory.askedTopics.includes('dynamic_tech_followup')) {
    const skill = analysis.detectedTech[0];
    nextMemory.askedTopics.push('dynamic_tech_followup');
    return {
      turn: {
        acknowledgement,
        nextQuestion: isHindi
          ? `आपने अपने परिचय में ${skill} का ज़िक्र किया। आपने ${skill} के साथ किस तरह का काम या प्रोजेक्ट किया है, और यह आपको क्यों पसंद है?`
          : `You mentioned ${skill} in your introduction — what kind of project or problem have you worked on using ${skill}, and what do you enjoy about it?`,
        hint: isHindi
          ? `बताएं कि आपने ${skill} से क्या बनाया और एक छोटी चीज़ जो आपने उससे सीखी।`
          : `Share one project or assignment where you used ${skill} and one thing you learned while using it.`,
        framework: 'Skill -> Example -> Learning',
        exampleAnswer: isHindi
          ? `मैंने ${skill} का उपयोग करके एक छोटा प्रोजेक्ट बनाया था, जिससे मुझे लॉजिक और डीबगिंग की काफी अच्छी प्रैक्टिस मिली।`
          : `I used ${skill} to build a small student project recently. It helped me understand how to break down features and test edge cases.`,
        coachingFeedback,
        isClosing: false,
      },
      memory: nextMemory,
      usedGemini: false,
    };
  }

  // Pick next unasked question from category pool
  const pool = getCategoryQuestionPool(setup, nextMemory);
  const nextItem = pool.find((q) => !nextMemory.askedTopics.includes(q.topic)) || pool[questionIndex % pool.length];
  nextMemory.askedTopics.push(nextItem.topic);

  return {
    turn: {
      acknowledgement,
      nextQuestion: isHindi ? nextItem.hi : nextItem.en,
      hint: isHindi ? nextItem.hintHi : nextItem.hintEn,
      framework: nextItem.framework,
      exampleAnswer: isHindi ? nextItem.exampleHi : nextItem.exampleEn,
      coachingFeedback,
      isClosing: false,
    },
    memory: nextMemory,
    usedGemini: false,
  };
}

export async function generatePerformanceReport(params: {
  setup: InterviewSetup;
  transcript: TranscriptMessage[];
  durationSeconds: number;
}): Promise<PerformanceReport> {
  const { setup, transcript, durationSeconds } = params;
  const candidateMsgs = transcript.filter((m) => m.speaker === 'candidate');
  const aiQuestions = transcript.filter((m) => m.speaker === 'ai');
  const isHindi = setup.language === 'Hindi';

  // Build fallback local analytical evaluation grounded strictly in the real transcript
  const wordCounts = candidateMsgs.map((m) => m.text.trim().split(/\s+/).filter(Boolean).length);
  const totalWords = wordCounts.reduce((a, b) => a + b, 0);
  const avgWords = candidateMsgs.length > 0 ? totalWords / candidateMsgs.length : 0;

  const allCandidateText = candidateMsgs.map((m) => m.text.toLowerCase()).join(' ');
  const fillerMatches = (allCandidateText.match(/\b(um+|uh+|like|basically|actually|you know)\b/g) || []).length;
  const techHits = TECH_KEYWORDS.filter((kw) => allCandidateText.includes(kw)).length;
  const uncertaintyHits = UNCERTAINTY_PATTERNS.filter((p) => allCandidateText.includes(p)).length;
  const structureHits = (allCandidateText.match(/\b(because|for example|project|built|result|learned|team|solved)\b/g) || []).length;

  const clamp = (n: number) => Math.max(42, Math.min(96, Math.round(n)));

  const communicationScore =
    candidateMsgs.length === 0
      ? 40
      : clamp(58 + Math.min(24, avgWords * 0.75) - Math.min(12, fillerMatches * 2.5));
  const clarityScore =
    candidateMsgs.length === 0
      ? 40
      : clamp(56 + Math.min(22, avgWords * 0.65) + Math.min(14, structureHits * 3));
  const confidenceScore =
    candidateMsgs.length === 0
      ? 40
      : clamp(64 + Math.min(18, avgWords * 0.45) - uncertaintyHits * 7 - Math.min(10, fillerMatches * 2));
  const relevanceScore =
    candidateMsgs.length === 0
      ? 40
      : clamp(58 + Math.min(20, techHits * 5) + Math.min(14, structureHits * 2.5));

  const overallScore = Math.round(
    (communicationScore + clarityScore + confidenceScore + relevanceScore) / 4
  );

  const questionFeedback: QuestionFeedbackItem[] = [];
  for (let i = 0; i < candidateMsgs.length; i++) {
    const ans = candidateMsgs[i];
    const matchingQ =
      aiQuestions.find((q) => q.questionIndex !== undefined && q.questionIndex === ans.questionIndex) ||
      aiQuestions[i];
    const wc = ans.text.trim().split(/\s+/).filter(Boolean).length;
    const rating: QuestionFeedbackItem['rating'] =
      wc >= 24 ? 'Strong' : wc >= 10 ? 'Good' : 'Needs Practice';

    questionFeedback.push({
      question: matchingQ ? matchingQ.text : `Question ${i + 1}`,
      userAnswerSummary: ans.text.length > 140 ? `${ans.text.slice(0, 140)}...` : ans.text,
      rating,
      tip:
        ans.coachingFeedback ||
        (rating === 'Strong'
          ? isHindi
            ? 'अच्छा और स्पष्ट उत्तर — उदाहरण जोड़ने से प्रभाव और बढ़ा।'
            : 'Well-structured answer with good detail and clear pacing.'
          : rating === 'Good'
            ? isHindi
              ? 'अच्छा उत्तर! एक छोटा रियल उदाहरण जोड़ने से यह और मजबूत होगा।'
              : 'Solid response. Adding one specific example or outcome would make it stand out.'
            : isHindi
              ? 'उत्तर थोड़ा छोटा था — 2-3 वाक्यों में कारण और उदाहरण जोड़ने का अभ्यास करें।'
              : 'A bit brief — try expanding to 2–3 sentences with a concrete example.'),
    });
  }

  const strengths: string[] = [];
  if (candidateMsgs.length >= 3) {
    strengths.push(
      isHindi
        ? `आपने पूरे सत्र में सक्रिय रूप से ${candidateMsgs.length} सवालों के जवाब दिए।`
        : `Completed ${candidateMsgs.length} conversational turns with steady engagement.`
    );
  }
  if (avgWords >= 18) {
    strengths.push(
      isHindi
        ? 'आपके उत्तर पर्याप्त विस्तार के साथ थे, जिससे आपकी सोच स्पष्ट समझ आई।'
        : 'Provided well-elaborated answers with helpful context instead of one-word replies.'
    );
  } else {
    strengths.push(
      isHindi
        ? 'आपके जवाब सीधे और संक्षिप्त रहे, जो बात को कम समय में रखने के लिए अच्छा है।'
        : 'Kept responses concise and to the point without rambling.'
    );
  }
  if (techHits > 0 || structureHits > 0) {
    strengths.push(
      isHindi
        ? 'आपने अपने उत्तरों में संबंधित तकनीकी शब्द और प्रोजेक्ट उदाहरण जोड़े।'
        : 'Referenced relevant skills, projects, or concrete examples to back up your points.'
    );
  } else {
    strengths.push(
      isHindi
        ? 'आपने शांत और विनम्र स्वर बनाए रखा, जो एक प्रोफेशनल इंटरव्यू के लिए ज़रूरी है।'
        : 'Maintained a polite, professional tone suitable for a real interview.'
    );
  }

  const improvements: string[] = [];
  if (avgWords < 16) {
    improvements.push(
      isHindi
        ? 'अपने जवाबों को 3-4 वाक्यों तक बढ़ाएं (कॉन्टेक्स्ट + एक्शन + नतीजा)।'
        : 'Aim for 3–4 sentences per answer using Situation -> Action -> Result so interviewers see your full impact.'
    );
  }
  if (fillerMatches > 2) {
    improvements.push(
      isHindi
        ? 'बोलते समय "um/like/basically" जैसे शब्दों की जगह 1 सेकंड का शांत विराम लें।'
        : `Detected ${fillerMatches} filler words — pausing silently for 1 second instead sounds much more confident.`
    );
  }
  if (techHits === 0) {
    improvements.push(
      isHindi
        ? `अपने टारगेट रोल (${setup.targetRole}) से जुड़े 2-3 टूल्स या प्रोजेक्ट उदाहरण उत्तर में ज़रूर शामिल करें।`
        : `Weave in 1–2 specific tools, skills, or projects relevant to ${setup.targetRole} to boost role relevance.`
    );
  }
  if (improvements.length < 3) {
    improvements.push(
      isHindi
        ? 'हर उत्तर के अंत में एक लाइन में बताएं कि उस अनुभव से आपने क्या सीखा।'
        : 'Wrap up behavioral answers with one sentence on what you learned or achieved.'
    );
  }

  const nextSteps = isHindi
    ? [
        'Learning Mode में STAR मेथड के साथ 3 प्रश्नों का अभ्यास करें।',
        'अपने परिचय (Self-Introduction) को 45 सेकंड में बोलकर रिकॉर्ड करें।',
        '3 दिन बाद उसी श्रेणी में एक और 10-मिनट का मॉक इंटरव्यू दें।',
      ]
    : [
        'Practice 3 questions in Learning Mode using the STAR framework hints.',
        'Rehearse a crisp 45-second self-introduction covering Present, Past, and Future.',
        `Retake a ${setup.category} session at ${setup.difficulty === 'Beginner' ? 'Intermediate' : setup.difficulty} difficulty to track your score jump.`,
      ];

  const summary =
    candidateMsgs.length === 0
      ? isHindi
        ? 'यह सत्र बिना रिकॉर्ड किए गए उत्तरों के समाप्त हुआ। अगली बार Voice या Text मोड से अभ्यास करें!'
        : 'This session ended before any answers were recorded. Try completing a few questions next time to unlock full insights!'
      : isHindi
        ? `बहुत अच्छा प्रयास, ${setup.studentName || 'दोस्त'}! आपने ${setup.targetRole} के लिए ${candidateMsgs.length} प्रश्नों का उत्तर दिया और ${overallScore}% का स्कोर हासिल किया। लगातार अभ्यास से आपका आत्मविश्वास और तेज़ी से बढ़ेगा।`
        : `Nice effort, ${setup.studentName || 'candidate'}! You answered ${candidateMsgs.length} questions for ${setup.targetRole} and achieved an overall readiness score of ${overallScore}%. Keep practicing with structured examples to push past 85%!`;

  const baseReport: PerformanceReport = {
    id: `rep_${Date.now()}`,
    createdAt: new Date().toISOString(),
    setup,
    durationSeconds,
    questionsAnswered: candidateMsgs.length,
    overallScore,
    communicationScore,
    clarityScore,
    confidenceScore,
    relevanceScore,
    summary,
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
    nextSteps,
    questionFeedback,
    transcript,
  };

  // Optional Gemini report upgrade if Netlify function is active
  if (candidateMsgs.length >= 2) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch('/.netlify/functions/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: 'report',
          setup,
          history: transcript,
        }),
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        if (!json.fallback && json.data?.overallScore) {
          return {
            ...baseReport,
            ...json.data,
            id: baseReport.id,
            createdAt: baseReport.createdAt,
            setup,
            durationSeconds,
            questionsAnswered: candidateMsgs.length,
            transcript,
          };
        }
      }
    } catch {
      // Stick with accurate local evaluation
    }
  }

  return baseReport;
}
