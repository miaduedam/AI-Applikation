package dk.ek.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import dk.ek.model.EvaluationRequest;
import dk.ek.service.OpenAiService;
import io.javalin.http.Context;

public class EvaluationController {

    private final OpenAiService openAiService = new OpenAiService();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public void evaluate(Context ctx) {
        EvaluationRequest req;
        try {
            req = ctx.bodyAsClass(EvaluationRequest.class);
        } catch (Exception e) {
            ctx.status(400).json(java.util.Map.of("fejl", "Ugyldigt request-format"));
            return;
        }

        if (req.getRapport() == null || req.getRapport().isBlank()) {
            ctx.status(400).json(java.util.Map.of("fejl", "Feltet 'rapport' må ikke være tomt"));
            return;
        }

        try {
            String result = openAiService.evaluate(req.getRapport());
            Object parsed = objectMapper.readValue(result, Object.class);
            ctx.status(200).json(parsed);
        } catch (Exception e) {
            ctx.status(500).json(java.util.Map.of("fejl", "Fejl ved evaluering: " + e.getMessage()));
        }
    }
}
