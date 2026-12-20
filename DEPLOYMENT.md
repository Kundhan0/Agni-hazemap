# Deployment

The application has two deployable services: the Vite website and the Python
FactoryZoneDetector API. Deploy the detector first, then use its public HTTPS
URL in the website environment variables.

## 1. Deploy FactoryZoneDetector

Deploy `FactoryZoneDetector` as a Docker web service (Render, Railway, Fly.io,
or any Docker host). The included `Dockerfile` starts Uvicorn on port 8000.

Set these environment variables on the API service:

```
CORS_ORIGINS=https://your-website-domain.example
```

The detector uses Tesseract OCR. Docker hosts must provide the `tesseract-ocr`
system package; add it to the image build if your chosen platform does not
already include it. Persistent disk storage is also required for `input/` and
`output/` if the detector maps must survive service restarts.

## 2. Deploy the website

Deploy `Agni-HazemapWebsite/project` to Vercel, Netlify, or another static Vite
host. Configure the variables from `.env.example`, including:

```
VITE_ZONE_DETECTOR_API_URL=https://your-detector-domain.example
```

Use `npm run build` as the build command and publish `dist`.

## 3. Database

Apply every migration in `Agni-HazemapWebsite/project/supabase/migrations` to
the production Supabase project. Configure the production website domain in
Supabase Authentication redirect URLs.

## Notes

- A blueprint must be uploaded as an image file for OCR processing. A blueprint
  URL can still be saved as workspace documentation.
- Camera `location` must be assigned to a detected room and a cloud stream URL
  supplied before it can be sent to the detector.
- The current detector keeps one active monitoring session. For multi-company
  production deployment, add workspace-scoped detector storage before allowing
  concurrent monitoring sessions.
