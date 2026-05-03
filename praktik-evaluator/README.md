# Praktikrapport Evaluator

Vejledende AI-vurdering af praktikrapporter på datamatikeruddannelsen, Erhvervsakademi København.

## Struktur

```
praktik-evaluator/
├── backend/   – Javalin 6 API (Java 21, Maven)
└── frontend/  – React + Vite
```

## Krav

- Java 21
- Maven 3.9+
- Node 20+
- En `OPENAI_API_KEY` miljøvariabel

## Start backend

```bash
cd backend
export OPENAI_API_KEY=sk-...
mvn package
java -jar target/praktik-evaluator-backend-1.0-SNAPSHOT.jar
```

API lytter på **http://localhost:7070**.

## Start frontend

```bash
cd frontend
npm install
npm run dev
```

Åbn **http://localhost:5173** i browseren.

## API

### `POST /evaluate`

**Request**
```json
{ "rapport": "den studerendes rapporttekst" }
```

**Response 200**
```json
{
  "samlet_vurdering": "...",
  "kriterier": [
    { "id": "K1", "navn": "...", "niveau": "høj|middel|lav", "begrundelse": "..." }
  ],
  "styrker": ["..."],
  "forbedringsomraader": ["..."],
  "eksamensspoergsmaal": ["..."]
}
```

**Fejl**
- `400` – Rapport mangler eller er tom
- `500` – OpenAI-kald fejlede

## CI

GitHub Actions kører `mvn compile` (backend) og `npm run build` (frontend) ved push/PR til `main`.
