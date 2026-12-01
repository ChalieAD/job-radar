// Chalie's profile: the single source of truth for matching.
// HAVE = skills on the CV. LEARNING = familiar with / learning. GAPS = not on the CV.

type Bank = Record<string, RegExp[]>;

export const HAVE: Bank = {
  "AI automation": [/\bai automation\b/, /\bautomat(ed|ion|ing) workflows?\b/, /\bworkflow automation\b/],
  "AI agents": [/\bai agents?\b/, /\bagentic\b/, /\bmulti-agent\b/],
  "Prompt engineering": [/\bprompt(s| engineering| design)\b/],
  LLMs: [/\bllms?\b/, /\blarge language models?\b/, /\bgenerative ai\b/, /\bgen ?ai\b/],
  Claude: [/\bclaude\b/, /\banthropic\b/],
  "ChatGPT / OpenAI": [/\bchatgpt\b/, /\bopenai\b/, /\bgpt-?\d/],
  Gemini: [/\bgemini\b/],
  n8n: [/\bn8n\b/],
  MCP: [/\bmcps?\b/, /\bmodel context protocol\b/],
  APIs: [/\bapis?\b/, /\brest(ful)? api/, /\bintegrations?\b/],
  Webhooks: [/\bwebhooks?\b/],
  JSON: [/\bjson\b/],
  "Web scraping": [/\bscrap(e|ing|er)\b/],
  "Supabase / PostgreSQL": [/\bsupabase\b/, /\bpostgres(ql)?\b/],
  "GitHub Actions": [/\bgithub actions\b/, /\bci\/cd\b/],
  "Next.js / Vercel": [/\bnext\.?js\b/, /\bvercel\b/],
  "No-code / low-code": [/\bno-?code\b/, /\blow-?code\b/],
  "AI chatbots": [/\bchatbots?\b/, /\bconversational ai\b/],
  SEO: [/\bseo\b/, /\bsearch engine optimi[sz]ation\b/],
  "SEM / paid search": [/\bsem\b/, /\bppc\b/, /\bpaid search\b/],
  "Content marketing": [/\bcontent (marketing|creation|strategy)\b/, /\bsocial media\b/],
  "Short-form video": [/\bshort-?form\b/, /\btiktok\b/, /\breels\b/, /\byoutube shorts\b/],
  "CRO / A/B testing": [/\bcro\b/, /\bconversion rate\b/, /\ba\/b test/],
  "Email marketing": [/\bemail marketing\b/],
  Analytics: [/\banalytics\b/, /\bkpis?\b/, /\bdashboards?\b/],
  "Market research": [/\bmarket research\b/, /\bcompetitor (analysis|research)\b/],
  "E-commerce": [/\be-?commerce\b/, /\bdtc\b/, /\bonline retail\b/],
  "Process improvement": [/\bprocess (mapping|improvement|optimi[sz]ation)\b/, /\befficienc(y|ies)\b/],
  "Documentation & training": [/\bdocumentation\b/, /\btraining\b/, /\benablement\b/, /\badoption\b/],
};

export const LEARNING: Bank = {
  Zapier: [/\bzapier\b/],
  Make: [/\bmake\.com\b/, /\bintegromat\b/, /\bzapier,? (or |and )?make\b/, /\bmake,? (or |and )?zapier\b/],
  Airtable: [/\bairtable\b/],
  Shopify: [/\bshopify\b/],
  HubSpot: [/\bhubspot\b/],
  "Google Ads": [/\bgoogle ads\b/, /\badwords\b/],
  Apollo: [/\bapollo\.io\b/, /\bapollo\b/],
  Clay: [/\bclay\b/],
};

export const GAPS: Bank = {
  Python: [/\bpython\b/],
  SQL: [/\bsql\b/],
  "JavaScript / TypeScript": [/\bjavascript\b/, /\btypescript\b/],
  Salesforce: [/\bsalesforce\b/],
  "Power Automate": [/\bpower automate\b/],
  "Power BI": [/\bpower bi\b/],
  "Microsoft Copilot": [/\bcopilot\b/],
  "UiPath / RPA": [/\buipath\b/, /\brpa\b/],
  Notion: [/\bnotion\b/],
  "Monday.com": [/\bmonday\.com\b/],
  "Google Analytics": [/\bgoogle analytics\b/, /\bga4\b/],
  Figma: [/\bfigma\b/],
  Lovable: [/\blovable\b/],
  "AWS / Azure / GCP": [/\baws\b/, /\bazure\b/, /\bgcp\b/],
  LangChain: [/\blangchain\b/],
  "RAG / vector databases": [/\brag\b/, /\bvector (db|database)s?\b/, /\bembeddings\b/],
  "Excel (advanced)": [/\badvanced excel\b/, /\bvlookup\b/, /\bpivot tables?\b/],
  CRM: [/\bcrm\b/],
};

// Daily searches. Each runs for Manchester (hybrid/onsite) and UK remote.
export const SEARCHES: [lane: string, query: string][] = [
  ["AI automation", "ai automation"],
  ["AI automation", "automation specialist"],
  ["AI automation", "automation analyst"],
  ["AI enablement", "ai enablement"],
  ["AI enablement", "ai adoption"],
  ["AI enablement", "ai operations"],
  ["No-code", "no code automation"],
  ["GTM / RevOps", "gtm engineer"],
  ["GTM / RevOps", "revops automation"],
  ["Marketing automation", "marketing automation"],
  ["E-commerce & AI", "ecommerce ai"],
  ["AI automation", "ai workflow"],
];

export const HOME = "Manchester";
export const SALARY_FLOOR = 25000;
