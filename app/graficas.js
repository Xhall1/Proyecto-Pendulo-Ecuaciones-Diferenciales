"use client";

import { memo, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useTransform } from "motion/react";
import { Download, Pause, Play } from "lucide-react";
import { toPng } from "html-to-image";
import {
  CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
  usePlotArea, useXAxisScale, useYAxisScale, ZIndexLayer,
} from "recharts";

const azul = "#315bd8";
const grafito = "#374151";
const gris = "#626b7a";
const rejilla = "#e8ebf0";
const eje = { fill: gris, fontSize: 12 };
const formatoEje = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

export function numero(valor, decimales = 2) {
  return valor.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export function descargar(url, nombre) {
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
}

function PanelGrafica({ titulo, descripcion, nombre, leyenda, acciones, controles, lecturas, children }) {
  const ref = useRef(null);
  const [estado, setEstado] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setEstado("");
    setGuardando(true);
    // html-to-image clona el SVG entero, así que el filtro no alcanza esta capa.
    const capa = ref.current.querySelector("[data-capa-reproduccion]");
    capa?.setAttribute("display", "none");
    try {
      const url = await toPng(ref.current, {
        backgroundColor: "#fff",
        pixelRatio: 2,
        filter: (nodo) => !nodo.hasAttribute?.("data-excluir")
          && !nodo.classList?.contains("recharts-tooltip-wrapper"),
      });
      descargar(url, nombre + ".png");
    } catch {
      setEstado("No se pudo guardar la gráfica. Vuelve a intentarlo.");
    } finally {
      capa?.removeAttribute("display");
      setGuardando(false);
    }
  }

  return (
    <article className="panel chart-panel" ref={ref}>
      <div className="panel-heading">
        <div><h2>{titulo}</h2><p>{descripcion}</p></div>
        <div className="chart-actions" data-excluir>
          {controles}
          <button className="outline-action" type="button" onClick={guardar} disabled={guardando}>
            <Download size={16} /> {guardando ? "Guardando…" : "PNG"}
          </button>
        </div>
      </div>
      {lecturas}
      <div className="chart-key">
        {leyenda.map(({ etiqueta, clase }) => <span key={etiqueta}><i className={clase} />{etiqueta}</span>)}
      </div>
      <div className="chart-viewport">{children}</div>
      {acciones}
      {estado && <p className="message" role="status" data-excluir>{estado}</p>}
    </article>
  );
}

function Lecturas({ reloj, lineal, real }) {
  const tiempo = useTransform(() => numero(reloj.get(), 2) + " s");
  const lecturaLineal = useTransform(() => numero(lineal.get(), 1) + "°");
  const lecturaReal = useTransform(() => numero(real.get(), 1) + "°");
  return (
    <dl className="chart-readings" data-excluir aria-label="Lecturas del instante actual">
      <div><dt>Tiempo</dt><dd><motion.span>{tiempo}</motion.span></dd></div>
      <div><dt><i />Lineal</dt><dd><motion.span>{lecturaLineal}</motion.span></dd></div>
      <div><dt><i />No lineal</dt><dd><motion.span>{lecturaReal}</motion.span></dd></div>
    </dl>
  );
}

function Recorrido({ reloj, lineal, real, duracion, irA }) {
  const area = usePlotArea();
  const escalaX = useXAxisScale();
  const escalaY = useYAxisScale();
  if (!area?.width || !escalaX || !escalaY) return null;
  return <PlanoRecorrido area={area} escalaX={escalaX} escalaY={escalaY}
    reloj={reloj} lineal={lineal} real={real} duracion={duracion} irA={irA} />;
}

function PlanoRecorrido({ area, escalaX, escalaY, reloj, lineal, real, duracion, irA }) {
  const reducirMovimiento = useReducedMotion();
  const { x, y, width, height } = area;
  const posicion = useTransform(() => escalaX(reloj.get()));
  const futuro = useTransform(() => Math.max(0, x + width - posicion.get()));
  const yLineal = useTransform(() => escalaY(lineal.get()));
  const yReal = useTransform(() => escalaY(real.get()));
  const pulso = useTransform(() => 11 + Math.sin(reloj.get() * 2 * Math.PI) * 2);

  function seleccionar(evento) {
    const areaPantalla = evento.currentTarget.getBoundingClientRect();
    const fraccion = (evento.clientX - areaPantalla.left) / areaPantalla.width;
    irA(Math.max(0, Math.min(1, fraccion)) * duracion);
  }

  return (
    <ZIndexLayer zIndex={500}>
      <g data-capa-reproduccion aria-hidden="true" pointerEvents="none">
        <motion.rect className="chart-future" attrX={posicion} y={y} width={futuro} height={height} fill="#fff" opacity={0.68} />
        <motion.line className="chart-playhead" x1={posicion} x2={posicion} y1={y - 3} y2={y + height}
          stroke="#8d9bbb" strokeDasharray="3 4" />
        <motion.circle cx={posicion} cy={y - 4} r={3} fill={azul} />
        <motion.line x1={posicion} x2={posicion} y1={yLineal} y2={yReal} stroke={azul} opacity={0.55} />
        <motion.circle cx={posicion} cy={yLineal} r={8} fill={grafito} opacity={0.12} />
        <motion.circle cx={posicion} cy={yReal} r={reducirMovimiento ? 10 : pulso} fill={azul} opacity={0.13} />
        <motion.circle className="chart-tracer-linear" cx={posicion} cy={yLineal} r={5} fill={grafito} stroke="#fff" strokeWidth={1.8} />
        <motion.circle className="chart-tracer-real" cx={posicion} cy={yReal} r={4.8} fill={azul} stroke="#fff" strokeWidth={1.8} />
        <rect className="chart-seek" x={x} y={y} width={width} height={height}
          fill="transparent" pointerEvents="all" onMouseDown={(evento) => evento.preventDefault()} onClick={seleccionar} />
      </g>
    </ZIndexLayer>
  );
}

export const GraficaAngulo = memo(function GraficaAngulo({
  muestras, angulo, reloj, lineal, real, errorRk4, reproduciendo, alternar, irA,
}) {
  const datos = useMemo(() => muestras.map(([t, lineal, real, exacta]) => ({ t, lineal, real, exacta })), [muestras]);
  const duracion = datos.at(-1).t;
  const limite = Math.ceil(angulo * 1.03 / 5) * 5;
  return (
    <PanelGrafica titulo="Ángulo en el tiempo" descripcion={`Comparación a ${angulo}° · ${duracion} segundos`}
      nombre={`angulo-${angulo}-grados`}
      controles={<button type="button" className="chart-play" onClick={alternar}
        aria-label={reproduciendo ? "Pausar gráfica" : "Reproducir gráfica"}
        title={reproduciendo ? "Pausar gráfica" : "Reproducir gráfica"}>
        {reproduciendo ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        <span>{reproduciendo ? "Pausar" : "Reproducir"}</span>
      </button>}
      lecturas={<Lecturas reloj={reloj} lineal={lineal} real={real} />}
      acciones={<>
        <p className="chart-hint" data-excluir>Selecciona un punto de la gráfica para ir a ese instante.</p>
        <p className="verification">Diferencia máxima entre RK4 y la solución exacta
          <strong>{numero(errorRk4 * 1e6)} × 10⁻⁶ °</strong>
        </p>
      </>}
      leyenda={[
        { etiqueta: "Lineal · RK4", clase: "key-lineal" },
        { etiqueta: "Lineal · exacta", clase: "key-exacta" },
        { etiqueta: "No lineal · RK4", clase: "key-real" },
      ]}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={datos} margin={{ top: 17, right: 14, bottom: 24, left: 7 }}>
          <CartesianGrid stroke={rejilla} vertical={false} />
          <XAxis dataKey="t" type="number" domain={[0, duracion]}
            tick={eje} tickLine={false} label={{ value: "Tiempo (s)", position: "bottom", fill: gris }} />
          <YAxis domain={[-limite, limite]} ticks={[-limite, -limite / 2, 0, limite / 2, limite]}
            tick={eje} tickLine={false} tickFormatter={(valor) => formatoEje.format(valor)} width={50}
            label={{ value: "Ángulo (°)", angle: -90, position: "insideLeft", fill: gris, fontSize: 12 }} />
          <Tooltip active={reproduciendo ? false : undefined} cursor={false} isAnimationActive={false}
            labelFormatter={(t) => numero(t) + " s"} formatter={(v) => numero(v) + "°"} />
          <ReferenceLine y={0} stroke="#bec7d6" />
          <Line type="linear" dataKey="lineal" name="Lineal · RK4" stroke={grafito} strokeWidth={3} dot={false} isAnimationActive={false} />
          <Line type="linear" dataKey="exacta" name="Lineal · exacta" stroke="#c7ced9" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
          <Line type="linear" dataKey="real" name="No lineal · RK4" stroke={azul} strokeWidth={2.2} dot={false} isAnimationActive={false} />
          <Recorrido reloj={reloj} lineal={lineal} real={real} duracion={duracion} irA={irA} />
        </LineChart>
      </ResponsiveContainer>
    </PanelGrafica>
  );
});

export function GraficaError({ resultados, zoom, setZoom }) {
  const datos = zoom ? resultados.curva.filter(({ angulo }) => angulo <= 40) : resultados.curva;
  return (
    <PanelGrafica titulo="Error del período" descripcion={`El error alcanza el 1 % a ${numero(resultados.umbral)}°.`}
      nombre={zoom ? "error-periodo-umbral" : "error-periodo"}
      leyenda={[{ etiqueta: "Error medido", clase: "key-real" }, { etiqueta: "Límite del 1 %", clase: "key-umbral" }]}
      acciones={<label className="zoom" data-excluir><input type="checkbox" checked={zoom} onChange={(e) => setZoom(e.target.checked)} /> Ampliar alrededor del umbral</label>}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={datos} margin={{ top: 13, right: 14, bottom: 24, left: 7 }}>
          <CartesianGrid stroke={rejilla} vertical={false} />
          <XAxis dataKey="angulo" type="number" domain={[0, zoom ? 40 : 170]}
            ticks={zoom ? [0, 10, 20, 30, 40] : [0, 30, 60, 90, 120, 150, 170]} tick={eje} tickLine={false}
            label={{ value: "Ángulo inicial (°)", position: "bottom", fill: gris }} />
          <YAxis domain={[0, zoom ? 4 : 60]} tick={eje} tickLine={false} width={50}
            label={{ value: "Error (%)", angle: -90, position: "insideLeft", fill: gris, fontSize: 12 }} />
          <Tooltip labelFormatter={(a) => a + "°"} formatter={(v) => numero(v) + " %"} />
          <ReferenceLine y={1} stroke={gris} strokeDasharray="5 4" />
          <ReferenceDot x={resultados.umbral} y={1} r={4} fill={azul} stroke="#fff" />
          <Line type="linear" dataKey="error" name="Error del período" stroke={azul} strokeWidth={2.4} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </PanelGrafica>
  );
}
