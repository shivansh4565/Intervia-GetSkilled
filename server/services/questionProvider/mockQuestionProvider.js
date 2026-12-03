const QUESTION_BANK = {
    Technical: {
        Easy: [
            { topic: "Fundamentals", question: "Can you explain the difference between synchronous and asynchronous execution in your primary programming language?" },
            { topic: "Web / APIs", question: "What is a RESTful API, and how do HTTP status codes like 200, 400, 401, 404, and 500 differ?" },
            { topic: "Databases", question: "What is the difference between SQL and NoSQL databases, and when would you choose one over the other?" },
            { topic: "Data Structures", question: "How does a hash map work under the hood, and what is its average time complexity for lookups?" },
            { topic: "Version Control", question: "Explain the difference between git merge and git rebase in a team workflow." },
        ],
        Medium: [
            { topic: "Architecture", question: "How would you design authentication and authorization for a full-stack web application using JWT or Firebase tokens?" },
            { topic: "Performance", question: "What strategies do you use to optimize slow database queries and reduce API response latency?" },
            { topic: "React / Frontend", question: "Explain how React's reconciliation works and how you prevent unnecessary re-renders in complex components." },
            { topic: "Backend / Concurrency", question: "How do you handle race conditions and idempotency in payment or critical state-mutating APIs?" },
            { topic: "System Design", question: "How would you design a rate limiter for a public API gateway?" },
        ],
        Hard: [
            { topic: "Distributed Systems", question: "Explain the CAP theorem and how you would design a highly available service that tolerates network partitions." },
            { topic: "Scalability", question: "How would you architect a real-time collaborative application supporting tens of thousands of concurrent WebSocket connections?" },
            { topic: "Database Internals", question: "Compare B-Tree and LSM-Tree storage engines and explain their trade-offs for read-heavy versus write-heavy workloads." },
            { topic: "Security", question: "Walk through how you would defend a production web platform against XSS, CSRF, SSRF, and broken object-level authorization." },
            { topic: "AI / ML Systems", question: "How do you evaluate, monitor, and handle latency and hallucination risks when integrating LLMs into a production backend?" },
        ],
    },
    HR: {
        Easy: [
            { topic: "Introduction", question: "Tell me about yourself and what motivated you to apply for this role." },
            { topic: "Strengths", question: "What do you consider your strongest technical or interpersonal strength, and how have you applied it?" },
            { topic: "Teamwork", question: "Describe a time you collaborated with a team to deliver a project on a tight deadline." },
            { topic: "Learning", question: "How do you stay up to date with new technologies and engineering best practices?" },
            { topic: "Goals", question: "Where do you see your career progressing over the next two to three years?" },
        ],
        Medium: [
            { topic: "Conflict Resolution", question: "Tell me about a time you disagreed with a teammate or manager. How did you resolve it?" },
            { topic: "Ownership", question: "Describe a situation where you took ownership of a problem outside your immediate responsibilities." },
            { topic: "Feedback", question: "Tell me about a piece of constructive criticism you received and how you acted on it." },
            { topic: "Prioritization", question: "How do you prioritize tasks when multiple urgent deadlines compete for your attention?" },
            { topic: "Adaptability", question: "Describe a time when project requirements changed mid-way. How did you adapt?" },
        ],
        Hard: [
            { topic: "Failure & Recovery", question: "Tell me about a significant mistake or production issue you caused or encountered. What did you learn?" },
            { topic: "Leadership", question: "Describe a time you had to influence a technical or product decision without formal authority." },
            { topic: "Ambiguity", question: "Tell me about a time you had to deliver a solution with very ambiguous or incomplete requirements." },
            { topic: "Ethics & Trade-offs", question: "How do you handle pressure to ship a feature quickly when you believe it compromises quality or security?" },
            { topic: "Mentorship", question: "Describe how you have helped a peer or junior developer grow their skills." },
        ],
    },
    Behavioral: {
        Easy: [
            { topic: "Communication", question: "Describe a time you had to explain a complex technical concept to a non-technical stakeholder." },
            { topic: "Initiative", question: "Tell me about a project or improvement you initiated on your own." },
            { topic: "Collaboration", question: "Give an example of how you contributed to a positive team culture." },
            { topic: "Time Management", question: "How do you structure your workday to balance deep focus with team communication?" },
            { topic: "Problem Solving", question: "Walk me through a tricky bug you solved recently and how you debugged it." },
        ],
        Medium: [
            { topic: "STAR - Challenge", question: "Using the STAR method, describe the most challenging technical problem you solved in a recent project." },
            { topic: "Cross-functional", question: "Tell me about a time you worked closely with designers, PMs, or QA to ship a feature." },
            { topic: "Resilience", question: "Describe a time a project did not go as planned. How did you keep the team moving forward?" },
            { topic: "Decision Making", question: "Tell me about a time you had to make a fast technical decision with limited data." },
            { topic: "Customer Focus", question: "Give an example of how user feedback changed the way you built a feature." },
        ],
        Hard: [
            { topic: "High Stakes", question: "Describe a high-pressure incident or deadline where everything seemed to go wrong. What was your exact role?" },
            { topic: "Trade-offs", question: "Tell me about a time you had to advocate for refactoring or paying down technical debt against feature pressure." },
            { topic: "Alignment", question: "Describe a situation where two teams had conflicting goals. How did you help align them?" },
            { topic: "Accountability", question: "Tell me about a commitment you missed and how you communicated and recovered from it." },
            { topic: "Scale", question: "Describe a time you had to rethink an approach because the initial solution did not scale." },
        ],
    },
};

export const generateMockQuestions = ({
    role = "Software Engineer",
    skills = [],
    difficulty = "Medium",
    interviewType = "Technical",
    questionCount = 5,
    company = "",
    jobDescription = "",
    resumeText = "",
}) => {
    const count = Math.max(1, Math.min(15, Number(questionCount) || 5));
    const normalizedDifficulty = ["Easy", "Medium", "Hard"].includes(difficulty) ? difficulty : "Medium";

    let pool = [];
    if (interviewType === "Mixed") {
        pool = [
            ...QUESTION_BANK.Technical[normalizedDifficulty].map((q) => ({ ...q, category: "Technical" })),
            ...QUESTION_BANK.Behavioral[normalizedDifficulty].map((q) => ({ ...q, category: "Behavioral" })),
            ...QUESTION_BANK.HR[normalizedDifficulty].map((q) => ({ ...q, category: "HR" })),
        ];
    } else {
        const bank = QUESTION_BANK[interviewType] || QUESTION_BANK.Technical;
        pool = bank[normalizedDifficulty].map((q) => ({ ...q, category: interviewType }));
    }

    const customQuestions = [];

    if (Array.isArray(skills) && skills.length > 0) {
        skills.slice(0, 3).forEach((skill) => {
            customQuestions.push({
                category: interviewType === "HR" ? "HR" : "Technical",
                topic: skill,
                difficulty: normalizedDifficulty,
                question: `In the context of a ${role} role${company ? ` at ${company}` : ""}, how have you applied ${skill} in a real project, and what trade-offs did you encounter?`,
                timeLimit: normalizedDifficulty === "Hard" ? 150 : 120,
            });
        });
    }

    if (resumeText && resumeText.trim().length > 30) {
        customQuestions.push({
            category: interviewType === "HR" ? "HR" : "Technical",
            topic: "Resume & Projects",
            difficulty: normalizedDifficulty,
            question: `Looking at your background for ${role}, walk me through the architecture and biggest technical challenge of your most impactful project.`,
            timeLimit: 150,
        });
    }

    if (jobDescription && jobDescription.trim().length > 20) {
        customQuestions.push({
            category: interviewType === "Behavioral" ? "Behavioral" : "Technical",
            topic: "Job Description Alignment",
            difficulty: normalizedDifficulty,
            question: `Based on the requirements for this ${role} position${company ? ` at ${company}` : ""}, which area do you feel strongest in and how would you ramp up on the rest?`,
            timeLimit: 120,
        });
    }

    const combined = [...customQuestions, ...pool.map((q) => ({
        ...q,
        difficulty: normalizedDifficulty,
        timeLimit: normalizedDifficulty === "Hard" ? 150 : normalizedDifficulty === "Easy" ? 90 : 120,
    }))];

    const result = [];
    for (let i = 0; i < count; i++) {
        const item = combined[i % combined.length];
        result.push({
            question: item.question,
            category: item.category,
            topic: item.topic,
            difficulty: item.difficulty,
            timeLimit: item.timeLimit,
        });
    }

    return result;
};
