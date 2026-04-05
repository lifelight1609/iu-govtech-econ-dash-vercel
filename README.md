# CEDS Tribal Dashboard

Interactive Next.js dashboard for tribal economic strategy work using the provided Census sheet.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## What is included

- Full-page single-nation dashboard with a top dropdown selector
- Light, professional government-style layout with colorful accents
- Trend chart for the selected metric
- Normalized CEDS priority profile for the selected snapshot year
- Snapshot cards for income, unemployment, poverty, and housing
- AI Powered Analysis button that returns a SWOT-style summary
- Full raw data explorer filtered to the selected tribal nation
- CSV download button for the active nation

## AI Powered Analysis

The dashboard sends a formatted prompt to `/api/swot`.

The API route first tries **Google Gemini**. If the Gemini API key is missing, invalid, or the request is rate-limited or otherwise fails, the route falls back to the local **Ollama** model.


### How to verify the app is reaching Gemini

Open your browser DevTools, click **AI Powered Analysis**, and inspect the network request to `/api/swot`. The response includes an `X-LLM-Provider` header set to `gemini`, `ollama`, or `error`. You can also check the server terminal because the API route can be extended to log which provider answered.

The response is longer now because the prompt explicitly asks for a detailed multi-section SWOT output and the Gemini request allows a higher token limit.

### Local development environment variables

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
OLLAMA_ENDPOINT=http://localhost:11434
OLLAMA_MODEL=tinyllama
```

Optional notes:
- `GOOGLE_API_KEY` can also be used instead of `GEMINI_API_KEY`.
- If Gemini is unavailable, the app automatically falls back to Ollama.

### Vercel deployment

Add the same variables in your Vercel project settings under **Settings > Environment Variables**:

- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional)
- `OLLAMA_ENDPOINT`
- `OLLAMA_MODEL`

You can also add them with the Vercel CLI:

```bash
vercel env add GEMINI_API_KEY
vercel env add GEMINI_MODEL
vercel env add OLLAMA_ENDPOINT
vercel env add OLLAMA_MODEL
```

After changing environment variables in Vercel, redeploy the project so the new values apply.

### Keeping keys out of GitHub

Do not commit `.env.local`.

The project should include these ignore rules:

```gitignore
.env
.env.local
.env.*.local
```

## Data

The imported source file is preserved in `data/us_census_data_both.csv` and the app uses `data/census-data.json` for the dashboard.

If you replace the source CSV, regenerate the JSON to keep the app in sync.
