package dk.ek;

import dk.ek.controller.EvaluationController;
import io.javalin.Javalin;

public class Main {

    public static void main(String[] args) {
        Javalin app = Javalin.create(config -> {
            config.bundledPlugins.enableCors(cors -> {
                cors.addRule(rule -> rule.anyHost());
            });
        }).start(7070);

        EvaluationController controller = new EvaluationController();
        app.post("/evaluate", controller::evaluate);
    }
}
