"use client";

import dynamic from "next/dynamic";
import { motion, useTransform } from "motion/react";

export const Escena3D = dynamic(() => import("./escena-3d"), {
  ssr: false,
  loading: () => <p className="three-placeholder" role="status">Cargando la vista 3D…</p>,
});

export function anguloEn(muestras, tiempo, columna, inicial) {
  if (!muestras?.length) return inicial;
  const posicion = tiempo / muestras[1][0];
  const indice = Math.min(Math.floor(posicion), muestras.length - 2);
  const actual = muestras[indice][columna];
  const siguiente = muestras[indice + 1][columna];
  return actual + (siguiente - actual) * (posicion - indice);
}

function Pendulo({ tipo, angulo, titulo }) {
  const rotacion = useTransform(() => -angulo.get());
  return (
    <div className={`pendulum ${tipo}`}>
      <h3><i />{titulo}</h3>
      <div className="pendulum-scene" aria-hidden="true">
        <div className="pendulum-orbit" />
        <div className="pendulum-guide" />
        <span className="mark mark-left">−90°</span>
        <span className="mark mark-right">90°</span>
        <span className="mark mark-bottom">0°</span>
        <motion.div className="rod" style={{ rotate: rotacion }}><span className="bob" /></motion.div>
        <div className="hinge" />
      </div>
    </div>
  );
}

export function Escena2D({ lineal, real }) {
  return (
    <div className="stage-scenes" role="group" aria-label="Comparación animada">
      <Pendulo tipo="is-lineal" titulo="Lineal" angulo={lineal} />
      <Pendulo tipo="is-real" titulo="No lineal" angulo={real} />
    </div>
  );
}
