"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Maximize, Pause, Play, RotateCcw, X } from "lucide-react";
import { numero } from "./graficas";
import { anguloEn, Escena2D, Escena3D } from "./vistas-pendulo";

const minuto = 60;
const aceleracion = 5;

const etiquetas = {
  inicio: "Simular 1 minuto",
  marcha: "Pausar",
  pausa: "Continuar",
  fin: "Repetir",
};

export default function ModoExposicion({ angulo, simulacion, pausarSimulacion }) {
  const [abierta, setAbierta] = useState(false);
  const [estado, setEstado] = useState("inicio");
  const [usar3D, setUsar3D] = useState(true);
  const dialogo = useRef(null);
  const pantalla = useRef(null);
  const disparador = useRef(null);
  const botonReproducir = useRef(null);
  const reproduccion = useRef(null);
  const pantallaCompleta = useRef(false);
  const reloj = useMotionValue(0);
  const periodoLineal = simulacion?.periodo_lineal;
  const periodoReal = simulacion?.periodo_no_lineal;
  const ritmoReal = simulacion ? periodoLineal / periodoReal : 1;
  const atraso = minuto * (1 - ritmoReal);
  const precision = atraso < 0.1 ? 3 : 2;
  const avance = useTransform(reloj, [0, minuto], ["0%", "100%"]);
  const tiempoSimulado = useTransform(() => numero(reloj.get(), 1));
  // Cada modelo repite su propio ciclo de las muestras calculadas en Python.
  const lineal = useTransform(() => anguloEn(simulacion?.muestras, reloj.get() % periodoLineal, 1, angulo));
  const real = useTransform(() => anguloEn(simulacion?.muestras, reloj.get() % periodoReal, 2, angulo));
  const lecturaLineal = useTransform(() => numero(reloj.get(), precision));
  const lecturaReal = useTransform(() => numero(reloj.get() * ritmoReal, precision));
  const volverA2D = useCallback(() => setUsar3D(false), []);

  useEffect(() => {
    function alCambiarPantallaCompleta() {
      if (document.fullscreenElement === pantalla.current) {
        pantallaCompleta.current = true;
      } else if (pantallaCompleta.current) {
        pantallaCompleta.current = false;
        if (dialogo.current?.open) dialogo.current.close();
      }
    }
    document.addEventListener("fullscreenchange", alCambiarPantallaCompleta);
    return () => {
      document.removeEventListener("fullscreenchange", alCambiarPantallaCompleta);
      reproduccion.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (abierta) botonReproducir.current?.focus({ preventScroll: true });
  }, [abierta]);

  function abrir() {
    pausarSimulacion();
    reloj.set(0);
    setEstado("inicio");
    setUsar3D(true);
    setAbierta(true);
    dialogo.current.showModal();
    const elemento = pantalla.current;
    // Si el navegador rechaza pantalla completa, el diálogo sigue llenando la ventana.
    elemento.requestFullscreen?.().catch(() => {});
  }

  function alCerrar() {
    reproduccion.current?.stop();
    pantallaCompleta.current = false;
    if (document.fullscreenElement === pantalla.current) {
      document.exitFullscreen().catch(() => {});
    }
    setAbierta(false);
    disparador.current?.focus({ preventScroll: true });
  }

  function reiniciar() {
    reproduccion.current?.stop();
    reloj.set(0);
    setEstado("inicio");
  }

  function alternar() {
    if (estado === "marcha") {
      reproduccion.current?.stop();
      setEstado("pausa");
      return;
    }
    if (estado === "fin") reloj.set(0);
    setEstado("marcha");
    reproduccion.current = animate(reloj, minuto, {
      duration: (minuto - reloj.get()) / aceleracion,
      ease: "linear",
      onComplete: () => setEstado("fin"),
    });
  }

  return (
    <>
      <button ref={disparador} type="button" className="outline-action expo-trigger" onClick={abrir}
        aria-haspopup="dialog" aria-label="Modo exposición" title="Modo exposición" disabled={!simulacion}>
        <Maximize size={15} /> <span>Exposición</span>
      </button>
      <dialog ref={dialogo} className="expo-dialog" aria-labelledby="expo-titulo" onClose={alCerrar}>
        <div ref={pantalla} className="expo-screen">
          {abierta && <div className="expo-content">
            <header className="expo-heading">
              <div>
                <p>Ángulo inicial · {angulo}°</p>
                <h2 id="expo-titulo">Un minuto, dos relojes</h2>
              </div>
              <button type="button" className="outline-action" aria-label="Cerrar modo exposición" title="Cerrar modo exposición"
                onClick={() => dialogo.current.close()}><X size={20} /></button>
            </header>

            {usar3D ? <Escena3D lineal={lineal} real={real} volver={volverA2D} /> : <Escena2D lineal={lineal} real={real} />}

            <dl className="expo-clocks" aria-label="Lectura de los dos relojes">
              <div><dt><i />Reloj lineal</dt><dd><motion.span>{lecturaLineal}</motion.span> <span>s</span></dd></div>
              <div><dt><i />Reloj no lineal</dt><dd><motion.span>{lecturaReal}</motion.span> <span>s</span></dd></div>
            </dl>

            <div className="expo-progress">
              <p><span>Tiempo simulado · {aceleracion}×</span><span><motion.span>{tiempoSimulado}</motion.span> / {minuto} s</span></p>
              <div className="expo-track" aria-hidden="true"><motion.div style={{ width: avance }} /></div>
            </div>

            <footer className="expo-footer">
              <div className="expo-caption" role="status">
                {estado === "fin"
                  ? <p>El reloj no lineal se atrasó <strong>{numero(atraso, precision)} s</strong> en un minuto.</p>
                  : <p>Los dos relojes están calibrados con el período lineal.</p>}
              </div>
              <div className="expo-actions">
                <button type="button" className="outline-action" aria-label="Reiniciar demostración" title="Reiniciar demostración"
                  onClick={reiniciar} disabled={estado === "inicio"}><RotateCcw size={18} /></button>
                <button ref={botonReproducir} type="button" className="expo-play" onClick={alternar}>
                  {estado === "marcha" ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                  {etiquetas[estado]}
                </button>
              </div>
            </footer>
          </div>}
        </div>
      </dialog>
    </>
  );
}
