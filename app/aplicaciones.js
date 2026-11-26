"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import { ArrowUpRight, Box, HardHat, Maximize, Minimize, MoveHorizontal, Pause, Play, RotateCcw, Target } from "lucide-react";
import { numero } from "./graficas";
import EscenaAplicada2D from "./escenas-aplicadas";
import {
  balanceoGrua, duracionColumpios, duracionGrua, finalTrasladoGrua, gravedad, periodoLineal,
} from "./fisica-aplicada.mjs";

const EscenasAplicadas3D = dynamic(() => import("./escenas-aplicadas-3d"), {
  ssr: false,
  loading: () => <p className="app-3d-loading" role="status">Cargando la escena 3D…</p>,
});

const formato = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const maniobras = [
  { id: "directo", nombre: "Directo", compensada: false, color: "#354258" },
  { id: "compensado", nombre: "Compensado", compensada: true, color: "#315bd8" },
];
const maniobrasPorModo = { ambos: maniobras, directo: [maniobras[0]], compensado: [maniobras[1]] };
const ejemplos = [
  {
    id: "grua", nombre: "Grúa", titulo: "Dos grúas, dos maniobras", icono: HardHat,
    explicacion: "Compara dos maneras de trasladar una carga suspendida. En la maniobra compensada, el segundo impulso comienza medio período después del primero.",
    control: { etiqueta: "Longitud del cable", min: 2, max: 8, paso: 0.5, inicial: 5 },
    duracion: duracionGrua, iniciar: "Trasladar la carga",
    fuente: ["Estudio experimental sobre grúas", "https://www.mdpi.com/2076-3417/12/12/5945"],
  },
  {
    id: "columpios", nombre: "Columpios", titulo: "Dos columpios, dos períodos", icono: MoveHorizontal,
    explicacion: "Los dos parten juntos desde 20°. Cambia la longitud del segundo para ver cuál completa primero una oscilación.",
    control: { etiqueta: "Longitud del segundo columpio", min: 1, max: 4, paso: 0.25, inicial: 4 },
    duracion: duracionColumpios, iniciar: "Soltar los columpios",
    fuente: ["OpenStax · Péndulos", "https://openstax.org/books/f%C3%ADsica-universitaria-volumen-1/pages/15-4-pendulos"],
  },
];

function SinWebGL({ volver }) {
  useEffect(() => { volver(); }, [volver]);
  return <p className="app-3d-loading" role="status">Abriendo la escena 2D…</p>;
}

function Leyenda({ columpios, longitud, visibles }) {
  const opciones = columpios
    ? [{ id: "fijo", nombre: "Columpio 1 · 1 m", color: "#354258" }, { id: "ajustable", nombre: "Columpio 2 · " + formato.format(longitud) + " m", color: "#315bd8" }]
    : visibles;
  return <div className="app-scene-legend" aria-label="Leyenda de la escena">
    {opciones.map(({ id, nombre, color }) => <span key={id}><i style={{ backgroundColor: color }} />{nombre}</span>)}
  </div>;
}

function Ciclo({ segundos, periodo, etiqueta, azul }) {
  const completados = segundos / periodo;
  const ciclos = Math.floor(completados + 1e-9);
  return <div className={azul ? "app-result is-blue" : "app-result"}>
    <dl className="app-result-label"><dt>{etiqueta}</dt><dd>{numero(periodo)} s</dd></dl>
    <div className="app-cycle" aria-hidden="true"><span style={{ width: Math.max(0, completados - ciclos) * 100 + "%" }} /></div>
    <p>{ciclos} {ciclos === 1 ? "ciclo completo" : "ciclos completos"}</p>
  </div>;
}

function Lecturas({ columpios, longitud, tiempo, irA }) {
  const periodo = periodoLineal(longitud);
  const instantanea = columpios ? periodo : finalTrasladoGrua(longitud, true) + periodo / 4;

  return <div className="app-insights">
    <div className="app-formula">
      <span>Período natural</span>
      <strong aria-label="T sub cero es dos pi por la raíz cuadrada de la longitud dividida entre la gravedad">T₀ = 2π√(L/g)</strong>
      <p>2π√({formato.format(longitud)} / {numero(gravedad)}) ≈ <b>{numero(periodo)} s</b></p>
    </div>
    <div className="app-results">
      {columpios ? <>
        <Ciclo segundos={tiempo} periodo={periodoLineal(1)} etiqueta="Columpio 1 · 1 m" />
        <Ciclo segundos={tiempo} periodo={periodo} etiqueta={"Columpio 2 · " + formato.format(longitud) + " m"} azul />
      </> : maniobras.map(({ id, nombre, compensada }) => (
        <div className={compensada ? "app-result is-blue" : "app-result"} key={id}>
          <dl className="app-result-label"><dt>{nombre}</dt><dd>{numero(balanceoGrua(longitud, compensada), 1)}°</dd></dl>
          <p>Balanceo máximo tras parar</p>
          <p>{compensada ? "Segunda maniobra a los " + numero(periodo / 2) + " s" : "Una sola maniobra"}</p>
        </div>
      ))}
    </div>
    <div className="app-proof">
      <button className="outline-action" type="button" onClick={() => irA(instantanea)}>
        <Target size={15} aria-hidden="true" />{columpios ? "Ver el primer ciclo del columpio 2" : "Ver después de frenar"}
      </button>
      <p>{columpios
        ? "Al pasar de 1 m a 4 m, el período se duplica. El modelo 3D representa ambas cuerdas a la misma escala."
        : "El modelo usa cable de longitud fija y ángulos pequeños. El recorrido horizontal del carro está ampliado para que se vea la maniobra."}</p>
    </div>
  </div>;
}

function Demostracion({ caso }) {
  const { etiqueta, min, max, paso, inicial } = caso.control;
  const columpios = caso.id === "columpios";
  const duracion = caso.duracion;
  const [longitud, setLongitud] = useState(inicial);
  const [modo, setModo] = useState("ambos");
  const [tiempo, setTiempo] = useState(0);
  const [velocidad, setVelocidad] = useState(1);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [tridimensional, setTridimensional] = useState(true);
  const [error3D, setError3D] = useState(false);
  const [guias, setGuias] = useState(true);
  const [vista, setVista] = useState({ frontal: false });
  const [ampliada, setAmpliada] = useState(false);
  const teatro = useRef(null);
  const reloj = useMotionValue(0);
  const reproductor = useRef(null);
  const visibles = maniobrasPorModo[modo];
  const valorLongitud = formato.format(longitud) + " m";

  useMotionValueEvent(reloj, "change", (valor) => {
    setTiempo(valor === duracion ? duracion : Math.floor(valor * 20) / 20);
  });

  useEffect(() => () => reproductor.current?.stop(), []);
  useEffect(() => {
    function alCambiarPantalla() {
      setAmpliada(document.fullscreenElement === teatro.current);
    }
    document.addEventListener("fullscreenchange", alCambiarPantalla);
    return () => document.removeEventListener("fullscreenchange", alCambiarPantalla);
  }, []);

  useEffect(() => {
    if (!ampliada) return;
    function alPulsar(evento) {
      if (evento.key === "Escape" && !document.fullscreenElement) setAmpliada(false);
    }
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [ampliada]);

  const volverA2D = useCallback(() => {
    setError3D(true);
    setTridimensional(false);
  }, []);
  const alternativa = useMemo(() => <SinWebGL volver={volverA2D} />, [volverA2D]);

  async function alternarAmpliacion() {
    if (document.fullscreenElement === teatro.current) {
      await document.exitFullscreen();
    } else if (ampliada) {
      setAmpliada(false);
    } else {
      try {
        await teatro.current.requestFullscreen();
      } catch {
        setAmpliada(true);
      }
    }
  }

  function detener() {
    reproductor.current?.stop();
    setReproduciendo(false);
  }

  function irA(instante) {
    detener();
    reloj.set(instante);
    setTiempo(instante);
  }

  function reproducir(ritmo) {
    reproductor.current?.stop();
    if (reloj.get() >= duracion) reloj.set(0);
    setReproduciendo(true);
    reproductor.current = animate(reloj, duracion, {
      duration: (duracion - reloj.get()) / ritmo,
      ease: "linear",
      onComplete() {
        setTiempo(duracion);
        setReproduciendo(false);
      },
    });
  }

  const alFinal = tiempo >= duracion;
  const etiquetaReproducir = reproduciendo ? "Pausar" : alFinal ? "Repetir" : tiempo > 0 ? "Continuar" : caso.iniciar;
  const IconoReproducir = reproduciendo ? Pause : Play;
  const escena = { reloj, longitud, maniobras: visibles, columpios, guias };

  return (
    <article className="app-case">
      <header className="app-case-header">
        <div><h2>{caso.titulo}</h2><p>{caso.explicacion}</p></div>
        <div className="app-parameter">
          <label htmlFor="app-longitud">{etiqueta}</label>
          <output htmlFor="app-longitud">{valorLongitud}</output>
          <input id="app-longitud" type="range" min={min} max={max} step={paso} value={longitud} aria-valuetext={valorLongitud}
            onChange={(evento) => {
              irA(0);
              setLongitud(Number(evento.target.value));
            }} />
        </div>
      </header>

      <div className={ampliada ? "app-theater is-expanded" : "app-theater"} ref={teatro}>
        <div className="app-stage-toolbar">
          {columpios ? <span className="app-stage-name">Columpios</span> :
            <div className="app-switch" role="group" aria-label="Maniobras visibles">
              {[["ambos", "Comparar"], ...maniobras.map(({ id, nombre }) => [id, nombre])].map(([id, texto]) => (
                <button type="button" key={id} aria-pressed={modo === id} onClick={() => setModo(id)}>{texto}</button>
              ))}
            </div>}
          <div className="app-stage-actions">
            <label className="app-guides"><input type="checkbox" checked={guias} onChange={(e) => setGuias(e.target.checked)} /> Guías</label>
            <div className="view-toggle" role="group" aria-label="Dimensión de la escena">
              <button type="button" aria-pressed={!tridimensional} onClick={() => setTridimensional(false)}>2D</button>
              <button type="button" aria-pressed={tridimensional} onClick={() => { setError3D(false); setTridimensional(true); }}>3D</button>
            </div>
            <button type="button" className="outline-action app-icon-button" aria-expanded={ampliada}
              aria-label={ampliada ? "Salir de vista ampliada" : "Ampliar escena"} title={ampliada ? "Salir de vista ampliada" : "Ampliar escena"}
              onClick={alternarAmpliacion}>
              {ampliada ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="app-viewport">
          <Leyenda columpios={columpios} longitud={longitud} visibles={visibles} />
          {tridimensional
            ? <EscenasAplicadas3D {...escena} vista={vista} volver={volverA2D} alternativa={alternativa} />
            : <EscenaAplicada2D {...escena} />}
          {tridimensional && <div className="app-camera" role="group" aria-label="Posición de la cámara">
            <button type="button" className="outline-action" onClick={() => setVista({ frontal: true })}><Box size={15} aria-hidden="true" /> De frente</button>
            <button type="button" className="outline-action app-icon-button" aria-label="Restablecer cámara" title="Restablecer cámara"
              onClick={() => setVista({ frontal: false })}><RotateCcw size={15} aria-hidden="true" /></button>
          </div>}
        </div>
        {error3D && <p className="app-scene-status" role="status">La vista 3D requiere WebGL. La animación sigue en 2D.</p>}
        <div className="app-player">
          <div className="app-player-buttons">
            <button type="button" className="app-play" onClick={() => reproduciendo ? detener() : reproducir(velocidad)}>
              <IconoReproducir size={15} fill="currentColor" aria-hidden="true" />{etiquetaReproducir}
            </button>
            <button type="button" className="outline-action app-icon-button" aria-label="Reiniciar animación" title="Reiniciar animación"
              onClick={() => irA(0)}><RotateCcw size={16} aria-hidden="true" /></button>
          </div>
          <label className="app-timeline">
            <span className="sr-only">Tiempo de la animación</span>
            <input type="range" min="0" max="1" step="any" value={tiempo / duracion}
              aria-valuetext={numero(tiempo, 1) + " segundos"}
              onChange={(e) => irA(Number(e.target.value) * duracion)}
              onKeyDown={(e) => {
                const salto = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 }[e.key];
                if (salto == null) return;
                e.preventDefault();
                irA(Math.max(0, Math.min(duracion, reloj.get() + salto)));
              }} />
            <span className="app-time">{numero(tiempo, 1)} / {numero(duracion, 0)} s</span>
          </label>
          <select value={velocidad} aria-label="Velocidad de la animación" onChange={(e) => {
            const ritmo = Number(e.target.value);
            setVelocidad(ritmo);
            if (reproduciendo) reproducir(ritmo);
          }}>
            <option value="0.5">0,5×</option><option value="1">1×</option><option value="2">2×</option>
          </select>
        </div>
      </div>

      <Lecturas columpios={columpios} longitud={longitud} tiempo={tiempo} irA={(t) => { setModo("ambos"); irA(t); }} />
      <footer className="app-case-footer">
        {tridimensional && <p>Arrastra para girar. Usa la rueda o pellizca para acercar.</p>}
        <a href={caso.fuente[1]} target="_blank" rel="noreferrer">{caso.fuente[0]} <ArrowUpRight size={13} aria-hidden="true" /></a>
      </footer>
    </article>
  );
}

export default function Aplicaciones() {
  const [seleccion, setSeleccion] = useState(0);

  function navegar(evento, indice) {
    const siguiente = { ArrowLeft: 1 - indice, ArrowRight: 1 - indice, Home: 0, End: 1 }[evento.key];
    if (siguiente == null) return;
    evento.preventDefault();
    setSeleccion(siguiente);
    document.getElementById("ejemplo-" + ejemplos[siguiente].id).focus();
  }

  return (
    <div className="app-examples">
      <div className="app-example-list" role="tablist" aria-label="Ejemplos de la vida real">
        {ejemplos.map(({ id, nombre, icono: Icono }, indice) => (
          <button type="button" role="tab" id={"ejemplo-" + id} key={id} aria-controls={"demostracion-" + id}
            aria-selected={indice === seleccion} tabIndex={indice === seleccion ? 0 : -1}
            onClick={() => setSeleccion(indice)} onKeyDown={(evento) => navegar(evento, indice)}>
            <Icono size={18} aria-hidden="true" /> {nombre}
          </button>
        ))}
      </div>
      {ejemplos.map((ejemplo, indice) => (
        <div key={ejemplo.id} id={"demostracion-" + ejemplo.id} role="tabpanel" tabIndex={0}
          aria-labelledby={"ejemplo-" + ejemplo.id} hidden={seleccion !== indice}>
          {seleccion === indice && <Demostracion caso={ejemplo} />}
        </div>
      ))}
    </div>
  );
}
