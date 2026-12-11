// Expanded breakdowns for each AI Journal entry, condensed from Jackson's Notion journal pages.
// Screenshots live in public/ai-journal/<slug>/. Contact details and work-network info are blurred or left out.

export type JournalShot = { src: string; caption: string; width: number; height: number };
export type JournalVideo = JournalShot & { poster: string };
export type JournalDetail = {
  about: string;
  approach: string;
  result: string;
  reflection: string;
  shots: JournalShot[];
  video?: JournalVideo;
};

export const journalDetails: Record<string, JournalDetail> = {
  "lovable": {
    "about": "An AI app builder for \"vibe coding\": describe an app in plain English and it writes a working full-stack web app you can preview, change by chatting, and publish.",
    "approach": "I built Sounders Trade Hub, a Moneyball-style roster and trade-capital tracker for the Seattle Sounders, on a free Lovable account. My paid ChatGPT kept a development log, planned each change, and pushed short, exact prompts straight into Lovable so every free credit counted.",
    "result": "Lovable asked smart clarifying questions, then built a working dashboard, roster and compliance ledger. The bigger gains came once ChatGPT was writing the prompts. Longer tasks hit the free plan's limits, so complex changes had to be broken into smaller steps.",
    "reflection": "Lovable is a fast way to turn an idea into a prototype with real logic behind it. Its value is highest when paired with a general assistant that plans the work, so builders like Lovable may become the \"hands\" while ChatGPT or Claude act as the \"project manager.\"",
    "shots": [
      {
        "src": "/ai-journal/lovable/01.webp",
        "caption": "My original prompt, Lovable's clarifying questions, and the dashboard it built",
        "width": 1600,
        "height": 785
      },
      {
        "src": "/ai-journal/lovable/02.webp",
        "caption": "The roster page with squad needs and the rulebook, next to a prompt ChatGPT pushed to Lovable",
        "width": 1600,
        "height": 791
      },
      {
        "src": "/ai-journal/lovable/03.webp",
        "caption": "The Player Value vs. Spend page, the Moneyball part of the project",
        "width": 1600,
        "height": 793
      }
    ]
  },
  "replit": {
    "about": "A browser-based coding platform. Its Replit Agent builds a full working app from a plain-English description, sets up things like a database, and deploys it to a public URL.",
    "approach": "I continued Sounders Trade Hub from the week before: imported the Lovable project from GitHub into Replit on a free account, got it running, and kept building with Replit Agent. My goal was to see if I could do more on a free plan.",
    "result": "The Agent recognized the TanStack Start/Vite app and set up a run workflow, then fixed a Vite \"Blocked request\" error by allowing Replit's preview host. But just getting the imported project running used up most of my free credits, and I still had to rebuild parts of it.",
    "reflection": "The migration cost more than it saved. Next time I'd start fresh in Replit using the plan I'd already worked out with ChatGPT. It's useful for basic sites and tools, but with free Vercel hosting and Claude Pro for building, it isn't worth it for me.",
    "shots": [
      {
        "src": "/ai-journal/replit/01.webp",
        "caption": "Sounders Trade Hub running on Replit, with the Compliance & Allocation Ledger",
        "width": 1326,
        "height": 894
      },
      {
        "src": "/ai-journal/replit/02.webp",
        "caption": "Replit Agent setting up the project imported from GitHub",
        "width": 1600,
        "height": 811
      },
      {
        "src": "/ai-journal/replit/03.webp",
        "caption": "The Agent explaining and fixing a Vite \"Blocked request\" error",
        "width": 1600,
        "height": 852
      }
    ]
  },
  "notebooklm": {
    "about": "Google's AI research and study tool (now Gemini Notebook). You upload your own sources and it answers only from them, with citations, and can turn them into podcast-style Audio Overviews, videos, flashcards and more.",
    "approach": "I rarely have time to sit and read, but I drive a lot. So each week I made a notebook for my class readings, uploaded the PDFs, and clicked Audio Overview. For one week that was five PDFs, including chapters of Martin Ford's Rise of the Robots, which became four Deep Dive episodes from 22 to 66 minutes.",
    "result": "No prompts needed: upload, pick sources, one click, and listen on the next drive. The hosts sound much more natural than when I first used it a year earlier.",
    "reflection": "Its biggest value is turning reading time into listening time. The catch is that I can't see the citations while listening, so it's only as good as the sources. It made \"AI grounded in your own sources\" mainstream and is moving toward a full research assistant.",
    "shots": [
      {
        "src": "/ai-journal/notebooklm/01.webp",
        "caption": "My notebook library, mostly class readings",
        "width": 1600,
        "height": 782
      },
      {
        "src": "/ai-journal/notebooklm/02.webp",
        "caption": "A week's readings turned into four Deep Dive Audio Overviews",
        "width": 1600,
        "height": 788
      }
    ]
  },
  "ogt": {
    "about": "An AI game master for tabletop-style fantasy role-playing, played in text. The AI runs the world, voices the characters and rolls the dice, so you can play a D&D-style campaign solo, any time.",
    "approach": "I found it through an Instagram ad, started a solo campaign on my phone, and created Chroma, a dwarven fighter and former smith. I wrote my own backstory and typed my own actions instead of using the suggested choices, then tried the web version too.",
    "result": "It built on what I gave it: a portrait that matched my description, narration that worked in my beard and smith background, and a fitting job from Old Greg in response to my typed action. Dice rolls are interactive, and my Stealth check came up a natural 20.",
    "reflection": "As a former DM, I see it as a supplement to real D&D, not a replacement: a way for new players to learn and for experienced players to scratch the itch between sessions. Cost is the catch, since you could burn a month of rounds in a day. I'd love it to read the story aloud.",
    "shots": [
      {
        "src": "/ai-journal/ogt/01.webp",
        "caption": "The AI-generated portrait of my character, Chroma",
        "width": 746,
        "height": 1600
      },
      {
        "src": "/ai-journal/ogt/02.webp",
        "caption": "The opening scene in Old Greg's common room",
        "width": 746,
        "height": 1600
      },
      {
        "src": "/ai-journal/ogt/03.webp",
        "caption": "Greg answers my typed action with a job",
        "width": 746,
        "height": 1600
      },
      {
        "src": "/ai-journal/ogt/04.webp",
        "caption": "A Stealth check on a d20 you drag to throw",
        "width": 746,
        "height": 1600
      }
    ]
  },
  "aistudio": {
    "about": "Google's browser playground for building with Gemini. Its Build mode is the \"vibe coding\" side: describe what you want, it writes the code, and you get a live preview you can keep refining and then deploy.",
    "approach": "I gave AI Studio my resume and got back a plain baseline portfolio. Instead of re-prompting over and over, I talked through the look and feel with ChatGPT, which broke the design into JSON design elements. Feeding that JSON into AI Studio pushed it out of its default style. I then built a second, mobile-first page as a digital contact card.",
    "result": "The JSON approach got AI Studio much closer to what was in my head than I could have put into words. It took three projects in total and some build issues, but the portfolio went live and came out great. I liked its live preview more than Lovable or Stitch.",
    "reflection": "AI builds in its trained style, so you have to actively break the mold, and small details drift over time, so you have to keep checking. Next time I'd slow down and plan like a UX designer in ChatGPT first. It doesn't replace designers, but it lets a non-designer get a lot further.",
    "shots": [
      {
        "src": "/ai-journal/aistudio/01.webp",
        "caption": "The plain baseline portfolio AI Studio generated from my resume",
        "width": 1223,
        "height": 869
      },
      {
        "src": "/ai-journal/aistudio/02.webp",
        "caption": "The refined portfolio after feeding in JSON design elements",
        "width": 1455,
        "height": 1042
      },
      {
        "src": "/ai-journal/aistudio/03.webp",
        "caption": "Another section of the refined portfolio",
        "width": 1452,
        "height": 857
      },
      {
        "src": "/ai-journal/aistudio/04.webp",
        "caption": "The mobile-friendly, Linktree-style contact card",
        "width": 1176,
        "height": 1108
      }
    ]
  },
  "oregon": {
    "about": "A head-to-head between two general AI assistants, ChatGPT and Claude Opus 5.5, on one question: how easily can AI recreate The Oregon Trail as a real game inside Minecraft?",
    "approach": "I started with ChatGPT, but after about three hours all I had was a text adventure running in Minecraft's chat. I switched to Claude Opus 5.5 and asked for the trail to actually be the world: sit on the wagon, the oxen pull, the plains roll by.",
    "result": "Claude had a working prototype in under an hour. About eight hours of iterating later it was a full game: towns, saloons with card tables, a sheriff, a shooting gallery, custom wagon models with animations, custom worlds, music and my own easter eggs. Music was Claude's one weak spot.",
    "reflection": "An idea on October 3rd became a full game by the 5th, built by one person. The biggest problems were my process, not the AI: no version control, too many features per build, and no definition of done. This project became the starting point for my Minecraft RPG class project.",
    "shots": [
      {
        "src": "/ai-journal/oregon/01.webp",
        "caption": "The custom title screen, styled like the original game",
        "width": 1280,
        "height": 507
      },
      {
        "src": "/ai-journal/oregon/02.webp",
        "caption": "The custom wagon and oxen on the trail",
        "width": 1280,
        "height": 393
      },
      {
        "src": "/ai-journal/oregon/03.webp",
        "caption": "A saloon card table for playing Twenty-one",
        "width": 1280,
        "height": 630
      }
    ]
  },
  "suno": {
    "about": "An AI music generator that turns a text prompt into a full song, with vocals, lyrics and instruments, in under a minute.",
    "approach": "I first tested genres I know well, from cinematic jazz to bluegrass, plus an EDM track with lyrics written by ChatGPT. Then I ran a controlled test: ChatGPT built one prompt for an epic orchestral score of a dragon's first flight (inspired by Fourth Wing), and I gave the exact same prompt to Suno and Google Flow Music. Round 2 pushed both to feature French horn and flute.",
    "result": "Round 1 sounded amazing. In Round 2 the difference was immediate: Suno didn't just include the horn and flute, it made them feel heard, with the heroic sweep of Harry Gregson-Williams' Narnia scores. It quietly expanded my short prompt into a detailed orchestration plan, close to how a composer sketches a cue.",
    "reflection": "My favorite tool of the semester. Its own lyrics were the weakest part, which ChatGPT easily fixes, and too much sits behind the paywall. As a musician I wonder what tools this good mean for composers and session players, and who gets paid and credited now that the labels have moved from suing to partnering.",
    "shots": [
      {
        "src": "/ai-journal/suno/01.webp",
        "caption": "The Create screen with my Round 2 prompt and both comparison rounds in My Songs",
        "width": 1600,
        "height": 789
      },
      {
        "src": "/ai-journal/suno/02.webp",
        "caption": "The detailed orchestration plan Suno wrote from my short prompt",
        "width": 1600,
        "height": 780
      }
    ]
  },
  "flow": {
    "about": "Google's AI music studio (formerly ProducerAI, which began as Riffusion), powered by DeepMind's Lyria model. You chat with an AI \"Producer\" to generate songs and refine them section by section.",
    "approach": "I gave Flow Music the exact same two prompts I gave Suno: an epic orchestral score of a dragon's first flight, then a second round that put French horn and flute front and center. I judged both by ear from my music background.",
    "result": "Round 1 came out really well, with a real element of light. In Round 2 it leaned hard on the flute and let the French horn sit in the background. Where Suno wrote a full orchestration plan, Flow Music boiled my prompt down to a one-line style tag, at one point reducing the horns and flutes to a general \"brass and wind theme.\"",
    "reflection": "For background music, a scene theme or a quick idea, it does a great job, and its free tier gave me far more than Suno's. But when you want specific details an experienced musician listens for, it's less precise. Every output is watermarked with SynthID, and I expect it to close the gap with Suno quickly.",
    "shots": [
      {
        "src": "/ai-journal/flow/01.webp",
        "caption": "My Flow Music library with all four comparison songs and the style tags it wrote",
        "width": 1133,
        "height": 272
      }
    ]
  },
  "voice": {
    "about": "The voice conversation mode inside the ChatGPT app. You talk and it talks back like a phone call, and it can search the web or make images mid-conversation.",
    "approach": "During a 30-minute drive, completely hands-free, I tried to design a meaningful forearm tattoo just by talking. I started with all my interests, narrowed it down to Tolkien and C.S. Lewis, and worked toward Aragorn's broken sword, Narsil, with Elvish script on the blade.",
    "result": "It felt like talking to a designer: almost every answer ended with a question, and it adjusted every time I pushed back. It even corrected me that the famous inscription is on Andúril, not Narsil. I came out of the drive with a real design and three hand-drawn-style sketches.",
    "reflection": "Great for thinking out loud when my hands are busy, and more conversational than Gemini's voice mode. But it interrupted me whenever I paused to think, and accuracy needs checking: I can't verify the Elvish, and one \"Tolkien quote\" it gave me isn't actually his.",
    "shots": [
      {
        "src": "/ai-journal/voice/01.webp",
        "caption": "The three hand-drawn-style sketches of the broken sword",
        "width": 1312,
        "height": 1199
      },
      {
        "src": "/ai-journal/voice/02.webp",
        "caption": "The start of the conversation, where it cut in while I paused",
        "width": 746,
        "height": 1600
      }
    ]
  },
  "ideogram": {
    "about": "An AI image generator known for putting clean, readable text inside images, which makes it useful for posters, logos and product packaging.",
    "approach": "Part one of a two-tool pipeline from product idea to finished ad. I brainstormed \"The Hog Call,\" a launch poster for a fictional University of Arkansas Formula racing team, wrote the prompt with ChatGPT, and generated four images on the free plan. Then I used Precise Edit on the best one.",
    "result": "The \"THE HOG CALL\" headline came out clean and correctly spelled every time. But the cars didn't look like modern Formula cars, and it invented text I never asked for, like a fake circuit name, plus another school's bird logo. The edit fixed the colors and the fake text, but couldn't fix the halo or sidepods.",
    "reflection": "I'm not an artist, and this still gave me usable imagery in minutes, far cheaper than hiring a designer. But as someone who knows Formula cars, I could see everything it got wrong. People who don't know the subject will be impressed; people who do will catch it.",
    "shots": [
      {
        "src": "/ai-journal/ideogram/01.webp",
        "caption": "The best of the first four results, closest to a modern Formula 4 car",
        "width": 1067,
        "height": 1600
      },
      {
        "src": "/ai-journal/ideogram/02.webp",
        "caption": "The final edit in Razorback red, with \"Coming Spring 2027\"",
        "width": 1067,
        "height": 1600
      },
      {
        "src": "/ai-journal/ideogram/03.webp",
        "caption": "My generation history, with the Precise Edit run above the first four",
        "width": 1135,
        "height": 784
      }
    ]
  },
  "runway": {
    "about": "An AI video studio that can generate clips from text, or animate a still image you upload (\"image to video\"). It's used by filmmakers, ad agencies and social media creators.",
    "approach": "Part two of the Ideogram pipeline: turn my \"THE HOG CALL\" poster into a 12-second vertical ad. Runway's home screen is now an agent chat, so I attached the poster and a detailed prompt (locked camera, drifting fog, puddle ripples, a glint across the livery, a distant \"Woo Pig Sooie\" and one engine rev before cutting to black).",
    "result": "The agent planned the shot, asked three setup questions, extended the poster to 9:16 on its own, and nailed it in one generation with sound included. The headline stayed sharp and the car held its shape. But the 1080p clip cost over 800 credits (2,250 down to 1,307), and the AI's \"Woo Pig Sooie\" didn't sound quite right.",
    "reflection": "A great fit for halftime screens, campus displays and social clips, and far faster than doing it by hand. Cost is my biggest issue: right now you'd still get a better product by hiring a videographer. Real photos of the car and real crowd audio would make it much better.",
    "shots": [
      {
        "src": "/ai-journal/runway/01.webp",
        "caption": "The Ideogram poster attached as the first frame, with my full prompt in the agent chat",
        "width": 1600,
        "height": 583
      },
      {
        "src": "/ai-journal/runway/02.webp",
        "caption": "The agent analyzing the poster, asking setup questions and extending it to 9:16",
        "width": 1600,
        "height": 627
      }
    ],
    "video": {
      "src": "/ai-journal/runway/hog-call.mp4",
      "poster": "/ai-journal/runway/poster.webp",
      "caption": "The final 12-second living poster (sound on)",
      "width": 720,
      "height": 1280
    }
  },
  "napkin": {
    "about": "Turns plain text into editable visuals like flowcharts, step diagrams and infographics. There's no prompt: you click a \"spark\" next to a paragraph and it suggests layouts.",
    "approach": "I took a knowledge base article I wrote for work (printer network setup and SMTP relay steps), redacted the sensitive details, and pasted it in to see what it could make from real IT documentation.",
    "result": "Because the article is a step-by-step guide, the step layouts worked best. It built a 3-step layout for the network settings and a three-stage flowchart for the SMTP relay setup, and Swap Layout gave me about six alternatives for each.",
    "reflection": "Good documentation matters for cross-training, and Napkin is handy for turning text you already wrote into a graphic. But it mostly offers prefab designs instead of real freedom, and tools like Scribe and Tango are better at creating process docs in the first place.",
    "shots": [
      {
        "src": "/ai-journal/napkin/01.webp",
        "caption": "The SMTP relay steps turned into a flowchart, with the Swap Layout panel open",
        "width": 1600,
        "height": 825
      }
    ]
  },
  "qwen": {
    "about": "Qwen3 is a family of open-weight language models from Alibaba that anyone can download and run on their own hardware, free, with no account and nothing leaving the machine.",
    "approach": "Instead of just chatting with it, I made Qwen3 (the small 4B model, through Ollama) the brain of Lumina, a lantern-spirit companion in a custom mod for my Minecraft RPG server. Players press G to open a private journal and ask \"what do I do next?\", and she answers from a live snapshot of their class, quests, gear and keybinds. It all runs on a laptop with a 4 GB GPU.",
    "result": "Early answers were awful: she sent me after glow mushrooms instead of my real quest and invented keybinds. Almost every bad answer came from missing context, so each question now carries only the facts that fit it, and code strips made-up keys and emoji. Answers take about 1.5 seconds, and she even picked her own name.",
    "reflection": "With a small model, what you feed it matters more than which model you pick. Running locally means no API bill and private questions stay on my machine. Getting it running was easy; teaching her what to know and tuning a playful but helpful tone was the real work. 4.75 out of 5 with Claude helping.",
    "shots": [
      {
        "src": "/ai-journal/qwen/01.webp",
        "caption": "Lumina's journal in game: she greets me by name and knows I'm in Brindle",
        "width": 1600,
        "height": 836
      },
      {
        "src": "/ai-journal/qwen/02.webp",
        "caption": "From the player guide I wrote: who Lumina is and how a question travels",
        "width": 1458,
        "height": 600
      },
      {
        "src": "/ai-journal/qwen/03.webp",
        "caption": "What she knows about each player",
        "width": 1360,
        "height": 808
      },
      {
        "src": "/ai-journal/qwen/04.webp",
        "caption": "What she runs on, and the limits of a small local model",
        "width": 1311,
        "height": 829
      }
    ]
  },
  "eleven": {
    "about": "An AI audio platform that turns text into realistic, expressive speech, with voice design, voice cloning, dubbing, sound effects and music in one place.",
    "approach": "I created custom Frodo and Gandalf voices and wrote a two-speaker Lord of the Rings scene on the Eleven v4 model, adding notes like *long pause* and *somberly* into the script to control pacing and tone. I also tested a Max Verstappen voice to see whether it could hold a strong Dutch accent in English.",
    "result": "Gandalf and Frodo came out very well, and the script notes made the dialogue land much better. The Verstappen voice lost almost all of his accent and came out as a fairly neutral English speaker, so I didn't keep it.",
    "reflection": "Big potential for game voices, dubbing and audiobooks for smaller authors in many languages, at a fraction of the cost. The platform felt a little slow, and accents don't carry over yet, so you can't really pick a dialect. 3.5 out of 5.",
    "shots": [
      {
        "src": "/ai-journal/eleven/01.webp",
        "caption": "My Voices: the custom voices I made, next to the built-in library",
        "width": 1600,
        "height": 788
      },
      {
        "src": "/ai-journal/eleven/02.webp",
        "caption": "The two-speaker Frodo and Gandalf scene, with pause and delivery notes in the script",
        "width": 1600,
        "height": 870
      }
    ]
  }
};
