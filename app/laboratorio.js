"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { Download, Pause, Play, RotateCcw } from "lucide-react";
import Aplicaciones from "./aplicaciones";
import { descargar, GraficaAngulo, GraficaError, numero } from "./graficas";
import ModoExposicion from "./exposicion";
import { anguloEn, Escena2D, Escena3D } from "./vistas-pendulo";

const casos = [10, 45, 90, 150];
const duracion = 10;
const secciones = [
  { id: "simulacion", titulo: "Simulación" },
  { id: "resultados", titulo: "Resultados" },
  { id: "modelo", titulo: "Modelo" },
  { id: "aplicaciones", titulo: "Aplicaciones" },
];

function Medicion({ simulacion }) {
  const real = simulacion?.periodo_no_lineal;
  const lineal = simulacion?.periodo_lineal;
  const error = simulacion?.error_periodo;
  return (
      <dl className="measurements" aria-label="Períodos y error">
        <div><dt>Período lineal</dt><dd>{lineal == null ? "—" : numero(lineal, 4) + " s"}</dd></div>
        <div><dt>Período no lineal</dt><dd>{real == null ? "—" : numero(real, 4) + " s"}</dd></div>
        <div className="difference">
          <dt>Error del período</dt><dd>{error == null ? "—" : numero(error) + " %"}</dd>
          {error != null && <small>{error > 1 ? "Supera el 1 %" : "Dentro del 1 %"}</small>}
        </div>
      </dl>
  );
}

async function consultar(params, signal) {
  const respuesta = await fetch("/api/pendulo?" + new URLSearchParams(params), { signal });
  if (!respuesta.ok) throw new Error("Falló el cálculo.");
  return respuesta.json();
}

export default function Laboratorio() {
  const [angulo, setAngulo] = useState(90);
  const [respuesta, setRespuesta] = useState(null);
  const [resultados, setResultados] = useState(null);
  const [errorSimulacion, setErrorSimulacion] = useState(false);
  const [errorResultados, setErrorResultados] = useState(false);
  const [reintento, setReintento] = useState(0);
  const [tiempo, setTiempo] = useState(0);
  const [velocidad, setVelocidad] = useState(1);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [vista, setVista] = useState("simulacion");
  const [vista3D, setVista3D] = useState(false);
  const [zoom, setZoom] = useState(false);
  const reloj = useMotionValue(0);
  const reproductor = useRef(null);
  const simulacion = respuesta?.angulo === angulo ? respuesta.datos : null;
  const anguloLineal = useTransform(() => anguloEn(simulacion?.muestras, reloj.get(), 1, angulo));
  const anguloReal = useTransform(() => anguloEn(simulacion?.muestras, reloj.get(), 2, angulo));
  const volverA2D = useCallback(() => setVista3D(false), []);

  useMotionValueEvent(reloj, "change", (valor) => setTiempo(Math.round(valor * 10) / 10));

  useEffect(() => {
    const control = new AbortController();
    const espera = setTimeout(async () => {
      try {
        setErrorSimulacion(false);
        const datos = await consultar({ angulo }, control.signal);
        if (!control.signal.aborted) setRespuesta({ angulo, datos });
      } catch {
        if (!control.signal.aborted) setErrorSimulacion(true);
      }
    }, 90);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [angulo, reintento]);

  useEffect(() => {
    const control = new AbortController();
    consultar({ accion: "resultados" }, control.signal).then(setResultados).catch(() => {
      if (!control.signal.aborted) setErrorResultados(true);
    });
    return () => control.abort();
  }, []);

  useEffect(() => () => reproductor.current?.stop(), []);

  const parar = useCallback(() => {
    reproductor.current?.stop();
    setReproduciendo(false);
  }, []);

  useEffect(() => {
    function leerSeccion() {
      const id = window.location.hash.slice(1) || "simulacion";
      if (secciones.some(seccion => seccion.id === id)) {
        parar();
        setVista(id);
      }
    }
    leerSeccion();
    window.addEventListener("hashchange", leerSeccion);
    return () => window.removeEventListener("hashchange", leerSeccion);
  }, [parar]);

  const reproducir = useCallback((ritmo) => {
    if (reloj.get() >= duracion) reloj.set(0);
    setReproduciendo(true);
    reproductor.current = animate(reloj, duracion, {
      duration: (duracion - reloj.get()) / ritmo,
      ease: "linear",
      onComplete: () => setReproduciendo(false),
    });
  }, [reloj]);

  const alternar = useCallback(() => {
    if (reproduciendo) parar();
    else reproducir(velocidad);
  }, [reproduciendo, parar, reproducir, velocidad]);

  const irA = useCallback((instante) => {
    parar();
    reloj.set(instante);
  }, [parar, reloj]);

  function elegir(anguloNuevo) {
    if (anguloNuevo === angulo) return;
    parar();
    reloj.set(0);
    setRespuesta(null);
    setErrorSimulacion(false);
    setAngulo(anguloNuevo);
  }

  function elegirVista(id) {
    if (id === vista) return;
    parar();
    setVista(id);
    window.history.replaceState(null, "", "#" + id);
  }

  function navegarTeclado(evento, indice) {
    const ultimo = secciones.length - 1;
    const destino = {
      ArrowLeft: indice === 0 ? ultimo : indice - 1,
      ArrowRight: indice === ultimo ? 0 : indice + 1,
      Home: 0,
      End: ultimo,
    }[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    const { id } = secciones[destino];
    elegirVista(id);
    document.getElementById("tab-" + id).focus();
  }

  function exportarCSV() {
    const filas = resultados.curva.map(({ angulo, periodo, error }) =>
      [angulo, resultados.periodo_lineal.toFixed(8), periodo.toFixed(8), error.toFixed(6)].join(","));
    const datos = ["angulo_grados,periodo_lineal_s,periodo_no_lineal_s,error_porcentual", ...filas].join("\r\n");
    const url = URL.createObjectURL(new Blob([datos + "\r\n"], { type: "text/csv;charset=utf-8" }));
    descargar(url, "resultados-pendulo.csv");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
      <main className={vista === "aplicaciones" ? "page-width is-aplicaciones" : "page-width"}>
        <header className="intro">
          <p className="discipline">Ecuaciones diferenciales <span>·</span> Proyecto 5</p>
          <h1>Laboratorio del péndulo</h1>
          <p>¿Hasta qué ángulo funciona la aproximación lineal?</p>
          <div className="tabs" role="tablist" aria-label="Secciones del laboratorio">
            {secciones.map(({ id, titulo }, indice) => (
              <button type="button" role="tab" id={"tab-" + id} key={id} aria-controls={id}
                aria-selected={vista === id} tabIndex={vista === id ? 0 : -1}
                onClick={() => elegirVista(id)} onKeyDown={(e) => navegarTeclado(e, indice)}>
                {titulo}
              </button>
            ))}
          </div>
        </header>

        <section className="stack" id="simulacion" role="tabpanel" aria-labelledby="tab-simulacion" hidden={vista !== "simulacion"}>
          {vista === "simulacion" && <>
          <article className="stage">
            <div className="stage-heading">
              <h2>Comparación en movimiento</h2>
              <div className="stage-actions">
                <div className="view-toggle" role="group" aria-label="Vista de los péndulos">
                  <button type="button" onClick={volverA2D} aria-pressed={!vista3D}>2D</button>
                  <button type="button" onClick={() => setVista3D(true)} aria-pressed={vista3D}>3D</button>
                </div>
                <ModoExposicion angulo={angulo} simulacion={simulacion} pausarSimulacion={parar} />
              </div>
            </div>
            <div className="angle-control">
              <div className="angle-slider">
                <label htmlFor="angulo">Ángulo inicial <output htmlFor="angulo">{angulo}°</output></label>
                <input id="angulo" type="range" min="1" max="170" value={angulo}
                  aria-label="Ángulo inicial en grados" aria-valuetext={angulo + " grados"}
                  onChange={(e) => elegir(Number(e.target.value))} />
              </div>
              <div className="presets" aria-label="Ángulos de la guía">
                {casos.map((caso) => <button type="button" key={caso} aria-pressed={angulo === caso} onClick={() => elegir(caso)}>{caso}°</button>)}
              </div>
            </div>
            {vista3D
              ? <Escena3D lineal={anguloLineal} real={anguloReal} volver={volverA2D} />
              : <Escena2D lineal={anguloLineal} real={anguloReal} />}
            <div className="player">
              <button type="button" className="play" aria-label={reproduciendo ? "Pausar" : "Reproducir"} title={reproduciendo ? "Pausar" : "Reproducir"} disabled={!simulacion}
                onClick={alternar}>
                {reproduciendo ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
              </button>
              <button type="button" className="restart" aria-label="Volver al inicio" title="Volver al inicio" disabled={!simulacion}
                onClick={() => irA(0)}><RotateCcw size={17} /></button>
              <label className="time-control">
                <input type="range" min="0" max={duracion} step=".1" aria-label="Tiempo en segundos" value={tiempo}
                  disabled={!simulacion}
                  onChange={(e) => irA(Number(e.target.value))} />
                <output>{numero(tiempo, 1)} / 10 s</output>
              </label>
              <select aria-label="Velocidad de reproducción" value={velocidad}
                onChange={(e) => {
                  const ritmo = Number(e.target.value);
                  setVelocidad(ritmo);
                  if (reproduciendo) { parar(); reproducir(ritmo); }
                }}>
                <option value=".5">0,5×</option><option value="1">1×</option><option value="2">2×</option>
              </select>
            </div>
            {!simulacion && <div className={errorSimulacion ? "stage-status" : "sr-only"} role="status">
              {errorSimulacion ? <>No se pudo calcular el movimiento. <button type="button" onClick={() => setReintento(reintento + 1)}>Reintentar</button></> : "Calculando el movimiento…"}
            </div>}
            <Medicion simulacion={simulacion} />
          </article>

          {simulacion
            ? <GraficaAngulo muestras={simulacion.muestras} angulo={angulo} reloj={reloj}
                errorRk4={simulacion.error_rk4} lineal={anguloLineal} real={anguloReal}
                reproduciendo={reproduciendo} alternar={alternar} irA={irA} />
            : <article className="panel chart-placeholder"><h2>Ángulo en el tiempo</h2><p>La gráfica se mostrará cuando estén disponibles los datos.</p></article>}
          </>}
        </section>

        <section className="stack" id="resultados" role="tabpanel" aria-labelledby="tab-resultados" hidden={vista !== "resultados"}>
          {vista === "resultados" && (resultados ? <>
            <GraficaError resultados={resultados} zoom={zoom} setZoom={setZoom} />
            <article className="panel case-panel">
              <div className="panel-heading"><h2>Ángulos de la guía</h2>
                <button type="button" className="outline-action" onClick={exportarCSV}><Download size={16} /> Descargar CSV</button>
              </div>
              <table>
                <thead><tr><th scope="col">Ángulo</th><th scope="col">Período</th><th scope="col">Error</th></tr></thead>
                <tbody>{resultados.casos.map((caso) => <tr key={caso.angulo} className={caso.angulo === angulo ? "current" : undefined}>
                  <th scope="row">{caso.angulo}°</th><td>{numero(caso.periodo, 4)} s</td><td>{numero(caso.error)} %</td>
                </tr>)}</tbody>
              </table>
            </article>
          </> : <p className="panel message" role="status">{errorResultados ? "No se pudieron cargar las mediciones. Recarga la página para reintentar." : "Calculando los períodos…"}</p>)}
        </section>

        <section className="panel method" id="modelo" role="tabpanel" aria-labelledby="tab-modelo" hidden={vista !== "modelo"} tabIndex={0}>
            <article><h2>Las dos ecuaciones</h2>
              <p>Ambos péndulos parten del mismo θ₀ con velocidad cero, longitud de 1 m y gravedad de 9,81 m/s². El ángulo se calcula en radianes.</p>
              <div className="formula">θ″ + (g/L) θ = 0 <span>Lineal</span></div>
              <div className="formula">θ″ + (g/L) sen θ = 0 <span>No lineal</span></div>
              <p>Para el lineal, θ(t) = θ₀ cos(√(g/L) · t) y T₀ = 2π√(L/g).</p>
            </article>
            <article><h2>Integración y medición</h2>
              <p>RK4 integra los dos sistemas en pasos de 0,005 s. El período no lineal se mide al regresar al extremo inicial, interpolando cuando la velocidad pasa de positiva a negativa.</p>
              <p>El error se calcula como 100 × |T − T₀| / T, con T igual al período no lineal.</p>
            </article>
            <article><h2>Qué pasa con el reloj</h2>
              <p>La expansión sen θ = θ − θ³/6 + … explica por qué el modelo lineal se acerca a la realidad cerca de cero.</p>
              <p>Si aumenta la amplitud, el período aumenta. Un reloj calibrado para ángulos pequeños se atrasa.</p>
            </article>
        </section>

        <section id="aplicaciones" role="tabpanel" aria-labelledby="tab-aplicaciones" hidden={vista !== "aplicaciones"}>
          {vista === "aplicaciones" && <Aplicaciones />}
        </section>
      </main>
  );
}
