import { createFileRoute } from "@tanstack/react-router";
import { BackToPanel } from "@/components/aula/Section";
import { useEffect } from "react";
import lessonCss from "@/lesson/lesson.css?url";
import bodyHtml from "@/lesson-rey-dama/body.html?raw";

export const Route = createFileRoute("/el-rey-y-la-dama")({
  head: () => ({
    meta: [
      { title: "El rey y la dama · Aula de ajedrez" },
      { name: "description", content: "Clases iniciación, nivel 2: cómo mueven y capturan el rey y la dama, el jaque y el mate de rey y dama, con diagramas B12–B23." },
      { property: "og:title", content: "El rey y la dama · Aula de ajedrez" },
      { property: "og:description", content: "Ficha interactiva: el rey, la dama, el jaque, el jaque mate y el mate de rey y dama, con ejercicios." },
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
    import("@/lesson-rey-dama/app.js")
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
