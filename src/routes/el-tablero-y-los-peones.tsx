import { createFileRoute } from "@tanstack/react-router";
import { BackToPanel } from "@/components/aula/Section";
import { useEffect } from "react";
import lessonCss from "@/lesson/lesson.css?url";
import bodyHtml from "@/lesson-tablero/body.html?raw";

export const Route = createFileRoute("/el-tablero-y-los-peones")({
  head: () => ({
    meta: [
      { title: "El tablero y los peones · Aula de ajedrez" },
      { name: "description", content: "Clases iniciación, nivel 1: el tablero, la posición inicial y los peones, con diagramas B1–B11." },
      { property: "og:title", content: "El tablero y los peones · Aula de ajedrez" },
      { property: "og:description", content: "Ficha interactiva: filas, columnas, centro, flancos, posición inicial y movimiento del peón, con ejercicios." },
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
    import("@/lesson-tablero/app.js")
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
