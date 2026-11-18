"use client";

import { Component, memo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMotionValueEvent } from "motion/react";
import { DoubleSide, MathUtils } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Box, RotateCcw } from "lucide-react";

const pivote = 1.57;
const largo = 1.02;
const grafito = "#374151";
const azul = "#315bd8";
const camaraInicial = { position: [2.6, 2.65, 5.1], fov: 32, near: 0.1, far: 45 };

function Camara({ vista }) {
  const { camera, gl, invalidate, size } = useThree();
  const controles = useRef(null);

  useEffect(() => {
    const orbitas = new OrbitControls(camera, gl.domElement);
    orbitas.enableDamping = true;
    orbitas.enablePan = false;
    orbitas.minDistance = 3.5;
    orbitas.maxDistance = 9;
    orbitas.minPolarAngle = Math.PI / 4;
    orbitas.maxPolarAngle = Math.PI / 2 - 0.03;
    orbitas.minAzimuthAngle = -Math.PI / 2.7;
    orbitas.maxAzimuthAngle = Math.PI / 2.7;
    const solicitarCuadro = () => invalidate();
    orbitas.addEventListener("change", solicitarCuadro);
    controles.current = orbitas;
    return () => {
      orbitas.removeEventListener("change", solicitarCuadro);
      orbitas.dispose();
      controles.current = null;
    };
  }, [camera, gl, invalidate]);

  useEffect(() => {
    camera.fov = size.width / size.height < 1.4 ? 38 : 32;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);

  useEffect(() => {
    const orbitas = controles.current;
    camera.position.set(...(vista.frontal ? [0, 1.64, 5.6] : camaraInicial.position));
    orbitas.target.set(0, 1.12, 0);
    orbitas.update();
    invalidate();
  }, [camera, invalidate, vista]);

  useFrame(() => controles.current?.update());
  return null;
}

function Pieza({ posicion, medida, color = "#bdc7d5" }) {
  return (
    <mesh position={posicion} castShadow receiveShadow>
      <boxGeometry args={medida} />
      <meshStandardMaterial color={color} metalness={0.17} roughness={0.48} />
    </mesh>
  );
}

function Soporte() {
  return (
    <group>
      <Pieza posicion={[0, 0.045, 0]} medida={[2.92, 0.09, 1.76]} color="#dfe5ed" />
      {[-1.32, 1.32].map((x) => <group key={x}>
        <Pieza posicion={[x, 0.115, -0.64]} medida={[0.22, 0.05, 0.22]} color="#98a6b8" />
        <Pieza posicion={[x, 0.94, -0.64]} medida={[0.075, 1.71, 0.075]} />
      </group>)}
      <Pieza posicion={[0, 1.78, -0.64]} medida={[2.72, 0.085, 0.085]} />
      <Pieza posicion={[0, 1.78, -0.04]} medida={[0.085, 0.085, 1.21]} />
    </group>
  );
}

function PenduloEspacial({ angulo, color, profundidad }) {
  const brazo = useRef(null);
  const invalidate = useThree((state) => state.invalidate);
  useMotionValueEvent(angulo, "change", () => invalidate());
  useFrame(() => { brazo.current.rotation.z = MathUtils.degToRad(angulo.get()); });

  return (
    <group position={[0, pivote, profundidad]}>
      <mesh>
        <ringGeometry args={[largo, largo + 0.007, 72, 1, Math.PI, Math.PI]} />
        <meshBasicMaterial color={color} transparent opacity={0.27} side={DoubleSide} depthWrite={false} />
      </mesh>
      <Pieza posicion={[0, 0.105, 0]} medida={[0.075, 0.21, 0.075]} />
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.068, 0.11, 28]} />
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.44} />
      </mesh>
      <group ref={brazo} rotation={[0, 0, MathUtils.degToRad(angulo.get())]}>
        <mesh position={[0, -largo / 2, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.018, largo, 12]} />
          <meshStandardMaterial color={color} metalness={0.22} roughness={0.42} />
        </mesh>
        <mesh position={[0, -largo, 0]} castShadow>
          <sphereGeometry args={[0.13, 32, 24]} />
          <meshStandardMaterial color={color} metalness={0.16} roughness={0.26} />
        </mesh>
      </group>
    </group>
  );
}

function NoDisponible({ volver }) {
  return <div className="three-placeholder">
    <p>La vista 3D requiere WebGL. Puedes seguir la simulación en 2D.</p>
    <button type="button" className="outline-action" onClick={volver}>Volver a 2D</button>
  </div>;
}

class LimiteWebGL extends Component {
  state = { error: false };

  static getDerivedStateFromError() {
    return { error: true };
  }

  render() {
    return this.state.error ? <NoDisponible volver={this.props.volver} /> : this.props.children;
  }
}

export default memo(function Escena3D({ lineal, real, volver }) {
  const [vista, setVista] = useState({ frontal: false });

  return (
    <div className="three-stage" role="group" aria-label="Comparación tridimensional">
      <LimiteWebGL volver={volver}>
        <div className="three-viewport">
          <Canvas frameloop="demand" shadows dpr={[1, 1.65]} flat
            camera={camaraInicial}
            fallback={<NoDisponible volver={volver} />}
            aria-label="Dos péndulos en planos paralelos">
            <color attach="background" args={["#f4f6fa"]} />
            <hemisphereLight args={["#fff", "#a5b0c1", 1.45]} />
            <directionalLight position={[-3, 6, 4]} intensity={2.15} castShadow
              shadow-mapSize={[768, 768]} shadow-camera-left={-3.5} shadow-camera-right={3.5}
              shadow-camera-top={3.5} shadow-camera-bottom={-3.5} shadow-normalBias={0.025} />
            <directionalLight position={[4, 3, -4]} intensity={0.65} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[60, 60]} />
              <meshStandardMaterial color="#f1f4f9" roughness={1} />
            </mesh>
            <gridHelper args={[8, 32, "#d2dae7", "#dde4ee"]} position={[0, 0.009, 0]} />
            <Soporte />
            <PenduloEspacial angulo={lineal} color={grafito} profundidad={-0.36} />
            <PenduloEspacial angulo={real} color={azul} profundidad={0.36} />
            <Camara vista={vista} />
          </Canvas>
        </div>
        <div className="three-toolbar">
          <div className="three-key">
            <span><i />Lineal</span><span><i />No lineal</span>
          </div>
          <div className="three-actions">
            <button type="button" className="outline-action" onClick={() => setVista({ frontal: true })}><Box size={14} /> De frente</button>
            <button type="button" className="outline-action" aria-label="Restablecer cámara" title="Restablecer cámara"
              onClick={() => setVista({ frontal: false })}><RotateCcw size={15} /></button>
          </div>
        </div>
        <p className="three-hint">Arrastra para girar. Usa la rueda o pellizca para acercar.</p>
      </LimiteWebGL>
    </div>
  );
});
