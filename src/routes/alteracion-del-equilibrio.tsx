import { createFileRoute } from "@tanstack/react-router";
import { BackToPanel } from "@/components/aula/Section";
import { useEffect } from "react";
import lessonCss from "@/lesson/lesson.css?url";
import bodyHtml from "@/lesson-equilibrio/body.html?raw";

export const Route = createFileRoute("/alteracion-del-equilibrio")({
  head: () => ({
    meta: [
      { title: "Alteración del equilibrio · Aula de ajedrez" },
      { name: "description", content: "Nivel 3: equilibrio evidente y dinámico, iniciativa, ataque prematuro y errores de apertura, con diagramas A44–A58." },
      { property: "og:title", content: "Alteración del equilibrio · Aula de ajedrez" },
      { property: "og:description", content: "Ficha interactiva: cómo se rompe el equilibrio en la apertura y cómo se castiga, con ejercicios y partidas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#071d2f" },
    ],
    links: [{ rel: "stylesheet", href: lessonCss }],
  }),
  component: Lesson,
});

function Lesson() {
  useEffect(() => {
    import("@/lesson-equilibrio/app.js")
      .then((m) => m.startLesson())
      .catch((e) => console.error("No se pudo cargar la clase:", e));
  }, []);
  return (
    <>
      <BackToPanel floating />
      <div dangerouslySetInnerHTML={{ __html: bodyHtml }} />
    </>
  );
}
