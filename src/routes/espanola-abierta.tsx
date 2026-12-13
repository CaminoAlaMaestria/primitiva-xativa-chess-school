import { createFileRoute } from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';
import { BookOpen, Clapperboard, Cpu, Crown, Dumbbell, History, Lightbulb } from 'lucide-react';
import { BackToPanel } from '@/components/aula/Section';
import { Button } from '@/components/ui/button';
import { revealBoard } from '@/lib/reveal-board';
import { PgnStudyViewer } from '@/components/karpov/PgnStudyViewer';
import { StudyExerciseBoard } from '@/components/karpov/StudyExercise';
import { ABIERTA_EXERCISES, ABIERTA_FAMOUS, ABIERTA_STUDY } from '@/data/abierta';
import video19 from '@/assets/espanola-abierta-19.mp4.asset.json';
import video20 from '@/assets/espanola-abierta-20.mp4.asset.json';
import video21 from '@/assets/espanola-abierta-21.mp4.asset.json';

export const Route = createFileRoute('/espanola-abierta')({
  head: () => ({ meta: [
    { title: 'Variante Abierta de la Española · Aula de Ajedrez' },
    { name: 'description', content: 'Variante Abierta de la Española (C80–C83): historia, ideas clave, tres vídeos, seis ejercicios y partidas famosas de Kárpov y Kaspárov.' },
    { property: 'og:title', content: 'Variante Abierta · Aula de Ajedrez' },
    { property: 'og:description', content: 'Historia y anécdotas de la Española Abierta, vídeos, estudio comentado, ejercicios y partidas famosas con material disponible sin conexión.' },
    { property: 'og:type', content: 'article' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: AbiertaPage,
});

const VIDEOS = [video19, video20, video21];
function StudySection({ number, title, children }: { number: number | string; title: string; children: ReactNode }) {
  return <section className="border-b border-border pb-8">
    <header className="aula-bar mb-6 flex items-center gap-3 rounded-md px-5 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{number}</span>
      <h2 className="font-display text-xl font-bold text-primary">{title}</h2>
    </header>
    {children}
  </section>;
}

function AbiertaPage() {
  const [video, setVideo] = useState(0);
  const [exercise, setExercise] = useState(0);
  const [famous, setFamous] = useState(0);
  const current = ABIERTA_EXERCISES[exercise];
  const famousGame = ABIERTA_FAMOUS[famous];
  return <main className="theme-projector min-h-screen bg-background text-foreground">
    <header className="border-b-2 border-primary/60 bg-card px-4 py-10 text-center">
      <BackToPanel />
      <p className="mt-4 font-display text-sm text-primary">Apertura Española · C80–C83</p>
      <h1 className="mt-3 font-display text-4xl font-black text-primary sm:text-6xl">Variante Abierta</h1>
      <p className="mx-auto mt-4 max-w-3xl text-lg leading-relaxed">1.e4 e5 2.Cf3 Cc6 3.Ab5 a6 4.Aa4 Cf6 5.0-0 Cxe4</p>
    </header>
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['C80–C83', 'Código ECO'],
          ['5…Cxe4 6.d4', 'Jugadas clave'],
          ['3', 'Capítulos en vídeo'],
          ['6', 'Ejercicios del estudio'],
          ['2', 'Partidas famosas'],
        ].map(([value, label]) => <div key={label} className="min-w-0 rounded-lg border border-primary/40 bg-card p-4 text-center"><div className="break-words font-display text-2xl font-black text-primary">{value}</div><div className="mt-1 text-sm text-muted-foreground">{label}</div></div>)}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <StudySection number="H" title="Historia de la variante">
          <div className="mb-4 flex items-center gap-2 font-bold text-primary"><History aria-hidden="true" className="shrink-0" />Una defensa clásica y dinámica</div>
          <p>La <b>Variante Abierta</b> nace tras <b>5…Cxe4</b>: las negras capturan el peón e4 en vez de mantener el centro cerrado. Se estudia desde el siglo XIX y fue una de las defensas impulsadas por <b>Siegbert Tarrasch</b>, partidario del desarrollo activo y la lucha por el centro.</p>
          <p className="mt-3">Su secuencia principal continúa <b>6.d4 b5 7.Ab3 d5 8.dxe5 Ae6</b>. Las blancas recuperan un peón y ganan espacio; las negras buscan actividad para sus piezas, con el caballo en e4 y el alfil en e6 apoyando d5.</p>
          <p className="mt-3">Fue una de las armas más características de <b>Víktor Korchnói</b> contra Kárpov en sus duelos por el título mundial. También apareció en el Mundial de 1995 entre Kaspárov y Anand.</p>
          <p className="mt-3">Su clasificación habitual es <b>C80–C83</b>, según la continuación. <b>C84</b> pertenece a la Española cerrada, no a la Variante Abierta.</p>
        </StudySection>
        <StudySection number="A" title="Anécdotas e ideas">
          <div className="mb-4 flex items-center gap-2 font-bold text-primary"><Lightbulb aria-hidden="true" className="shrink-0" />Del campeonato mundial al tablero</div>
          <ul className="space-y-3">
            <li><b>Baguio 1978.</b> Korchnói confió repetidamente en esta defensa frente a Kárpov. La partida 8, incluida abajo, terminó con victoria de las blancas y muestra la importancia de la preparación en un duelo mundial.</li>
            <li><b>Nueva York 1995.</b> Tras perder la partida 9, Kaspárov respondió ganando la décima contra la Variante Abierta de Anand. Esa victoria igualó el marcador y marcó un punto de inflexión en el encuentro.</li>
            <li><b>El ataque Keres: 9.De2.</b> La dama prepara presión sobre la columna e y el caballo de e4. Es una alternativa a 9.c3, que refuerza el centro y prepara el desarrollo del caballo de b1.</li>
            <li><b>No es un peón gratis.</b> Después de 5…Cxe4, las negras deben responder al golpe central d4 con precisión: retrasarse en el desarrollo puede dejar al rey expuesto a clavadas y sacrificios.</li>
            <li><b>Estructura frente a actividad.</b> Las blancas intentan fijar y atacar el peón d5; las negras buscan contrajuego antes de que su actividad desaparezca. Ese equilibrio explica el carácter combativo de la variante.</li>
          </ul>
        </StudySection>
      </div>
      <div className="flex items-center gap-3"><BookOpen className="shrink-0 text-primary" /><p className="text-lg leading-relaxed">Las negras capturan el peón central y las blancas buscan actividad con d4 y presión sobre la columna e.</p></div>
      <StudySection number={1} title="Vídeos de Ajedrez Hispano">
        <div className="mb-5 flex flex-wrap gap-2" aria-label="Capítulos">
          {VIDEOS.map((v, i) => <Button key={v.asset_id} variant={video === i ? 'default' : 'outline'} aria-pressed={video === i} onClick={() => setVideo(i)}><Clapperboard />Capítulo {19 + i}</Button>)}
        </div>
        <video key={video} controls preload="auto" className="mx-auto aspect-video w-full max-w-4xl rounded-lg bg-wood" src={VIDEOS[video]?.url} aria-label={`Española Abierta — capítulo ${19 + video}`} />
      </StudySection>
      <StudySection number={2} title="Tablero de análisis con variantes">
        <div className="mb-4 flex items-center gap-2 text-primary"><Cpu /><span className="text-lg">Estudio completo</span></div>
        <PgnStudyViewer game={ABIERTA_STUDY} studyId="abierta-study" />
      </StudySection>
      <StudySection number={3} title="Ejercicios del estudio">
        <div className="mb-6 flex flex-wrap gap-2" aria-label="Ejercicios">
          {ABIERTA_EXERCISES.map((ex, i) => <Button key={ex.id} variant={exercise === i ? 'default' : 'outline'} aria-pressed={exercise === i} onClick={(e) => { setExercise(i); revealBoard(e.currentTarget); }}><Dumbbell />Ejercicio {ex.id}</Button>)}
        </div>
        {current && <StudyExerciseBoard key={current.id} exercise={current} />}
      </StudySection>
      <StudySection number={4} title="Partidas famosas · Victorias de las blancas">
        <div className="mb-5 flex flex-wrap gap-2" aria-label="Partidas famosas">
          {ABIERTA_FAMOUS.map((entry, i) => <Button key={entry.title} variant={famous === i ? 'default' : 'outline'} aria-pressed={famous === i} onClick={(e) => { setFamous(i); revealBoard(e.currentTarget); }}><Crown />{entry.title}</Button>)}
        </div>
        {famousGame && <>
          <h3 className="font-display text-xl font-bold text-primary">{famousGame.title}</h3>
          <p className="mb-5 mt-2 text-lg">{famousGame.detail}</p>
          <PgnStudyViewer key={famous} game={famousGame.game} intro={famousGame.intro} studyId={`abierta-famous-${famous}`} />
        </>}
      </StudySection>
    </div>
  </main>;
}