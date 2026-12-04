# Study Buddy

An agentic study pipeline. Upload your notes or a PDF, and four AI agents turn them into a quiz, explanations for your mistakes, and a revision schedule.

## How it works

Each agent does one job and passes its output to the next.

| # | Agent | Input | Output |
|---|-------|-------|--------|
| 1 | **Extractor** | Your notes (text, Markdown or PDF) | 6-10 key concepts with short summaries and importance ratings |
| 2 | **Quiz agent** | The extracted concepts | About 8 multiple-choice questions, each tied to a concept |
| 3 | **Tutor** | The questions you got wrong | A plain explanation, the likely misconception and a memory tip for each |
| 4 | **Planner** | Per-concept mastery (strong, weak, untested), exam date, minutes per day | A day-by-day plan of up to 14 days, with weak concepts first and revisited later |

```
notes -> Extractor -> Quiz agent -> [you answer] -> Tutor -> Planner -> schedule
```

The Planner uses spaced repetition: weak concepts appear early and return on later days, and the last day is a mixed review.

## Features

- Upload `.txt`, `.md` or `.pdf` (first 40 pages), or paste text
- Live pipeline panel showing which agent is running
- Per-concept mastery after the quiz
- Revision plan that fits your exam date and daily time
- No build step: one `index.html` and one serverless function

## Project structure

```
index.html     The whole front end (HTML, CSS, JS)
api/ask.js     Vercel serverless function that calls the Gemini or Anthropic API
```

## Run it

You need an API key from [Google AI Studio](https://aistudio.google.com/api-keys) (Gemini, has a free tier) or from the [Anthropic console](https://console.anthropic.com/).

### Deploy on Vercel (free Hobby plan)

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Leave the framework preset as **Other**. No build command is needed.
3. Under **Environment Variables**, add `GEMINI_API_KEY` with your key (or `ANTHROPIC_API_KEY` to use Claude). Enable it for Production.
4. Deploy.

Optional: set `GEMINI_MODEL` (default `gemini-3.5-flash`) or `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`). If both keys are set, Gemini is used. Redeploy after changing variables.

### Run locally

```bash
npm i -g vercel
export GEMINI_API_KEY=your-key-here
vercel dev
```

Then open the URL it prints.

## Notes

- **Cost:** every visitor's quiz and plan runs on your API key. On a free Gemini key, heavy use hits rate limits; on a paid key, set a spend limit in the provider console before sharing the link publicly.
- **Scanned PDFs** have no text layer and will fail. Paste the text instead.
- **Privacy:** notes are sent to the AI provider through your Vercel function. Nothing is stored.
- Notes longer than about 24,000 characters are trimmed before extraction.

## Ideas for next steps

- Save progress between sessions
- Retake mode that only quizzes weak concepts
- Flashcard export
- Access code or sign-in to protect the API key
