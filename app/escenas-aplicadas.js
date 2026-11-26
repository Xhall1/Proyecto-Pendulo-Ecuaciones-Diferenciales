"use client";

import { memo, useCallback, useEffect, useRef } from "react";
import { useMotionValueEvent } from "motion/react";
import { amplitudColumpio, anguloColumpio, estadoGrua, recorridoGrua } from "./fisica-aplicada.mjs";

const ancho = 960;
const alto = 485;
const tinta = "#354258";
const acero = "#8c9bb0";
const piso = "#dce4ef";
const radian = Math.PI / 180;

function linea(ctx, puntos, color, grosor) {
  ctx.beginPath();
  ctx.moveTo(...puntos[0]);
  for (const punto of puntos.slice(1)) ctx.lineTo(...punto);
  ctx.strokeStyle = color;
  ctx.lineWidth = grosor;
  ctx.stroke();
}

function rectangulo(ctx, x, y, ancho, alto, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, ancho, alto);
}

function circulo(ctx, x, y, radio, color) {
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function rotar(ctx, x, y, angulo, dibujar) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angulo * radian);
  dibujar();
  ctx.restore();
}

function trayectoria(ctx, x, y, largo, amplitud, color) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.setLineDash([5, 6]);
  linea(ctx, [[x, y], [x, y + largo]], color, 1.6);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, largo, (90 - amplitud) * radian, (90 + amplitud) * radian);
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

function grua(ctx, centro, t, longitud, maniobra, guias) {
  const { angulo, desplazamiento } = estadoGrua(t, longitud, maniobra.compensada);
  const x = centro - 126 + 252 * desplazamiento / recorridoGrua;
  const cable = longitud * 32;
  rectangulo(ctx, centro - 194, 420, 388, 9, piso);
  for (const poste of [-176, 176]) {
    rectangulo(ctx, centro + poste - 7, 94, 14, 326, acero);
    rectangulo(ctx, centro + poste - 19, 416, 38, 6, tinta);
  }
  rectangulo(ctx, centro - 190, 67, 380, 27, acero);
  rectangulo(ctx, centro - 192, 67, 384, 4, tinta);
  rectangulo(ctx, centro - 192, 91, 384, 4, tinta);
  for (let d = -181; d < 174; d += 25) linea(ctx, [[centro + d, 88], [centro + d + 17, 72]], piso, 1.6);
  rectangulo(ctx, x - 22, 94, 44, 19, maniobra.color);
  if (guias) trayectoria(ctx, x, 113, cable, 20, maniobra.color);
  rotar(ctx, x, 113, angulo, () => {
    linea(ctx, [[0, 0], [0, cable], [-26, cable + 18], [26, cable + 18], [0, cable]], tinta, 2.6);
    rectangulo(ctx, -35, cable + 18, 70, 26, maniobra.color);
    for (let i = -24; i <= 24; i += 8) linea(ctx, [[i, cable + 22], [i, cable + 39]], piso, 1);
  });
}

function columpio(ctx, centro, t, longitud, color, guias) {
  const cuerda = 74 * longitud;
  const eje = 367 - cuerda;
  const angulo = anguloColumpio(t, longitud);
  rectangulo(ctx, centro - 162, 420, 324, 9, piso);
  linea(ctx, [[centro - 138, 420], [centro - 93, eje], [centro + 93, eje], [centro + 138, 420]], acero, 6);
  linea(ctx, [[centro - 105, eje], [centro + 105, eje]], tinta, 7);
  if (guias) trayectoria(ctx, centro, eje, cuerda, amplitudColumpio, color);
  rotar(ctx, centro, eje, angulo, () => {
    linea(ctx, [[-12, 0], [-12, cuerda], [12, cuerda], [12, 0]], color, 2.4);
    rectangulo(ctx, -26, cuerda - 1, 52, 9, color);
    linea(ctx, [[-3, cuerda - 25], [-3, cuerda], [14, cuerda], [20, cuerda + 14]], color, 6);
    linea(ctx, [[-3, cuerda - 22], [12, cuerda - 15]], color, 4);
    circulo(ctx, -4, cuerda - 35, 8, color);
  });
}

export default memo(function EscenaAplicada2D({ reloj, longitud, maniobras, columpios, guias }) {
  const canvas = useRef(null);
  const pintar = useCallback((t) => {
    const lienzo = canvas.current;
    const ctx = lienzo?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    const escala = Math.min(lienzo.width / ancho, lienzo.height / alto);
    ctx.setTransform(escala, 0, 0, escala, (lienzo.width - ancho * escala) / 2, (lienzo.height - alto * escala) / 2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    linea(ctx, [[28, 429], [932, 429]], piso, 2);
    if (columpios) {
      columpio(ctx, 240, t, 1, tinta, guias);
      columpio(ctx, 720, t, longitud, "#315bd8", guias);
    } else {
      maniobras.forEach((maniobra, i) => grua(ctx, maniobras.length === 1 ? 480 : 240 + i * 480, t, longitud, maniobra, guias));
    }
  }, [columpios, guias, longitud, maniobras]);

  useMotionValueEvent(reloj, "change", pintar);

  useEffect(() => {
    const lienzo = canvas.current;
    function ajustar() {
      const escala = Math.min(window.devicePixelRatio || 1, 2);
      lienzo.width = Math.max(1, Math.round(lienzo.clientWidth * escala));
      lienzo.height = Math.max(1, Math.round(lienzo.clientHeight * escala));
      pintar(reloj.get());
    }
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(lienzo);
    return () => observador.disconnect();
  }, [pintar, reloj]);

  return <canvas ref={canvas} className="app-canvas-2d" role="img" aria-label={columpios ? "Columpios en movimiento" : "Grúas y carga en movimiento"} />;
});
