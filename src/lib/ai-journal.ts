// AI Journal content (Fall 2026, ISYS 53203). Ratings and verdicts are Jackson's own,
// from his journal pages. Kept in code for now; can move to Supabase (projects, kind = 'ai') later.

export type ToolCategory = "Build" | "Media" | "Study" | "Fun";

export type JournalEntry = {
  slug: string; // matches journalDetails and public/ai-journal/<slug>/
  tool: string;
  category: ToolCategory;
  did: string;
  verdict: string;
  rating: number; // out of 5
};

export const journal: JournalEntry[] = [
  { slug: "lovable", tool: "Lovable", category: "Build", did: "Built Sounders Trade Hub, a Moneyball-style MLS roster and salary-cap tracker", verdict: "Real value came from ChatGPT writing its prompts", rating: 3 },
  { slug: "replit", tool: "Replit", category: "Build", did: "Migrated the Sounders project over from Lovable", verdict: "Clunky migration that burned my free credits", rating: 3 },
  { slug: "notebooklm", tool: "NotebookLM", category: "Study", did: "Turned class readings into podcast Audio Overviews for my drives", verdict: "Turns reading time into listening time with one click", rating: 4 },
  { slug: "ogt", tool: "Old Greg's Tavern", category: "Fun", did: "Played a solo D&D campaign with an AI game master", verdict: "A great supplement to real D&D, not a replacement", rating: 3.75 },
  { slug: "aistudio", tool: "Google AI Studio", category: "Build", did: "Designed and deployed my first portfolio site and a mobile contact card", verdict: "Some build issues, but it came out great", rating: 3.5 },
  { slug: "oregon", tool: "ChatGPT vs. Claude", category: "Build", did: "Recreated The Oregon Trail as a playable game inside Minecraft", verdict: "Claude built in 1 hour what ChatGPT couldn't in 3", rating: 4.5 },
  { slug: "suno", tool: "Suno", category: "Media", did: "First songs, then an orchestral head-to-head against Flow Music", verdict: "My favorite tool of the semester", rating: 4.85 },
  { slug: "flow", tool: "Google Flow Music", category: "Media", did: "Same two prompts as Suno, compared by ear", verdict: "Generous free tier, but Suno was much better", rating: 4.4 },
  { slug: "voice", tool: "ChatGPT Voice", category: "Study", did: "Designed a tattoo hands-free during a 30-minute drive", verdict: "Feels like a real conversation, but it interrupts my pauses", rating: 3.5 },
  { slug: "ideogram", tool: "Ideogram", category: "Media", did: "Made “The Hog Call” launch poster for a fictional Arkansas Formula team", verdict: "Clean text in images, but the race car details were wrong", rating: 4.5 },
  { slug: "runway", tool: "Runway", category: "Media", did: "Turned the Ideogram poster into a 12-second living-poster ad", verdict: "Good output, but one clip used 800+ credits", rating: 3.5 },
  { slug: "napkin", tool: "Napkin AI", category: "Study", did: "Turned a redacted IT knowledge base article into diagrams", verdict: "Works, but it's mostly prefab templates", rating: 3.8 },
  { slug: "qwen", tool: "Qwen3 (run locally)", category: "Build", did: "Built Lumina, an AI companion mod for my Minecraft RPG server", verdict: "A free 4B model on my laptop runs a real in-game helper", rating: 4.75 },
  { slug: "eleven", tool: "ElevenLabs", category: "Media", did: "Made Frodo and Gandalf voices and a scripted scene", verdict: "Great for normal accents, lost Max Verstappen's Dutch accent", rating: 3.5 },
];

export type FeaturedBuild = {
  title: string;
  builtWith: string;
  summary: string;
  href?: string;
  art: "orbit" | "grid" | "horizon";
};

export const featuredBuilds: FeaturedBuild[] = [
  { title: "Oregon Trail in Minecraft", builtWith: "Claude", summary: "A playable Oregon Trail inside Minecraft. Working prototype in under an hour, full game in about 8.", href: "https://github.com/JWebster019/oregon-trail-minecraft", art: "horizon" },
  { title: "Lumina", builtWith: "Qwen3, run locally", summary: "An AI companion mod for my Minecraft RPG server, running on a free 4B model on my laptop.", art: "orbit" },
  { title: "Sounders Trade Hub", builtWith: "Lovable + ChatGPT", summary: "A Moneyball-style MLS roster and salary-cap tracker.", art: "grid" },
];

export const takeaways = [
  { title: "Two tools beat one", body: "My best results came from a general assistant planning the work and a specialist tool executing it." },
  { title: "AI nails the feel, experts see the misses", body: "Wherever I knew the subject (music, Formula cars, Tolkien, accents), I could spot what it got wrong." },
  { title: "Credits decide what you can do", body: "Cost came up with almost every tool. The ones worth paying for are the assistants that do many jobs." },
];

export function journalStats() {
  const avg = journal.reduce((s, e) => s + e.rating, 0) / journal.length;
  const top = journal.reduce((a, b) => (b.rating > a.rating ? b : a));
  return {
    count: journal.length,
    average: avg.toFixed(1),
    top,
    categories: new Set(journal.map((e) => e.category)).size,
  };
}
