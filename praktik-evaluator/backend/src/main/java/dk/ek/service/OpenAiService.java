package dk.ek.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class OpenAiService {

    private static final String API_URL = "https://api.anthropic.com/v1/messages";
    private static final String MODEL = "claude-sonnet-4-6";
    private static final String ANTHROPIC_VERSION = "2023-06-01";

    private static final String SYSTEM_PROMPT = """
            Du er en AI-assistent tilknyttet Erhvervsakademi København og hjælper undervisere med vejledende vurdering af praktikrapporter på datamatikeruddannelsen.

            Du modtager en rubric og en studerendes praktikrapport og returnerer en struktureret vurdering.

            Regler:
            - Brug udelukkende niveaubetegnelserne lav, middel eller høj – aldrig karakterer
            - Begrund hvert niveau med direkte reference til specifikke afsnit eller formuleringer i rapporten
            - Vær fair, præcis og konstruktiv
            - Din vurdering er vejledende og ikke en endelig bedømmelse
            - Returner KUN valid JSON – ingen forklaringer, ingen markdown-blokke, ingen preamble

            JSON-skema:
            {
              "samlet_vurdering": "string",
              "kriterier": [
                {
                  "id": "string",
                  "navn": "string",
                  "niveau": "lav|middel|høj",
                  "begrundelse": "string"
                }
              ],
              "styrker": ["string"],
              "forbedringsomraader": ["string"],
              "eksamensspoergsmaal": ["string"]
            }
            """;

    private static final String RUBRIC = """
            # Rubric – Praktikrapport, Datamatiker, EK

            | Kriterium | Høj | Middel | Lav |
            |-----------|-----|--------|-----|
            | **K1 · Virksomhedsindsigt og daglig drift** (15 %) | Nuanceret indblik i struktur, workflow, kultur og samarbejdsrelationer belyst fra flere vinkler. Den studerende forstår hvordan delene hænger sammen. | God beskrivelse af virksomhedens daglige arbejde med konkrete eksempler. Forståelse for virksomhedens kerneopgaver er tydelig. | Overfladisk og primært faktuel beskrivelse. Ingen reel indsigt i drift, kultur eller teamets arbejde. |
            | **K2 · Faglig kompetence og læringsmål** (30 %) | Metoder anvendes, begrundes og reflekteres. Konkrete leverancer dokumenterer faglig kompetence. Fagligt og tværfagligt samarbejde er velbeskrevet med professionel tilgang. | Tekniske og analytiske metoder bruges og beskrives med eksempler. Samarbejde og ny læring er til stede. Planlægning og formidling indgår i rollen. | Faglige metoder nævnes sporadisk eller uden begrundelse. Ingen synlig kompetenceudvikling eller struktureret arbejdstilgang. |
            | **K3 · Teori–praksis-kobling** (20 %) | Flere teorier og modeller kobles analytisk og velbegrundet til konkrete opgaver, valg og erfaringer. Koblingerne forklarer og forstår – navngiver ikke blot. | Én eller to teorier eller modeller fra studiet kobles til praksis med konkrete eksempler. | Ingen eller meget svag kobling til fagindhold fra studiet. Teorier og modeller er fraværende eller blot nævnt i forbifarten. |
            | **K4 · Refleksion og personlig udvikling** (20 %) | Ægte analytisk selvrefleksion. Den studerende opdager noget nyt om sig selv. Inkluderer kritisk blik og refleksion over hvad der ikke gik som forventet. Balanceret og konkret udbytte for begge parter. | God refleksion med konkrete eksempler og nogen selvkritik. Udbytte beskrives for begge parter. | Overvejende beskrivende og positiv tone. Ingen kritisk selvrefleksion. Udbytte beskrives kun for én part eller meget overfladisk. |
            | **K5 · DARE, SHARE, CARE** (15 %) | Alle tre værdier er tydeligt til stede med konkrete eksempler. SHARE er aktiv – den studerende giver og bidrager, ikke kun modtager. | Én eller to værdier demonstreres med konkrete eksempler fra praktikken. | Kerneværdierne er ikke synlige, eller nævnes kun som tomme slogans uden konkrete eksempler. |
            """;

    private final HttpClient httpClient = HttpClient.newHttpClient();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String evaluate(String rapport) {
        String apiKey = System.getenv("my-secret-key");
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("Miljøvariablen my-secret-key er ikke sat");
        }

        String userPrompt = "Anvend rubricen nedenfor til at vurdere den studerendes praktikrapport.\n\n"
                + "Rubric:\n" + RUBRIC + "\n---\n\nRapport:\n" + rapport;

        try {
            String requestBody = objectMapper.writeValueAsString(new java.util.LinkedHashMap<>() {{
                put("model", MODEL);
                put("max_tokens", 4096);
                put("system", SYSTEM_PROMPT);
                put("messages", java.util.List.of(
                        java.util.Map.of("role", "user", "content", userPrompt)
                ));
            }});

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(API_URL))
                    .header("Content-Type", "application/json")
                    .header("x-api-key", apiKey)
                    .header("anthropic-version", ANTHROPIC_VERSION)
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new RuntimeException("Claude returnerede HTTP " + response.statusCode() + ": " + response.body());
            }

            JsonNode root = objectMapper.readTree(response.body());
            String text = root.path("content").get(0).path("text").asText().strip();
            if (text.startsWith("```")) {
                text = text.replaceFirst("^```[a-zA-Z]*\\n?", "").replaceFirst("\\n?```$", "").strip();
            }
            return text;

        } catch (RuntimeException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Fejl ved kald til Claude: " + e.getMessage(), e);
        }
    }
}
