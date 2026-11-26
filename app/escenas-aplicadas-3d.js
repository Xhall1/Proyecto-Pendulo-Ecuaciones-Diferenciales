"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMotionValueEvent } from "motion/react";
import { DoubleSide, MathUtils, Quaternion, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import LimiteWebGL from "./limite-webgl";
import { amplitudColumpio, anguloColumpio, estadoGrua, recorridoGrua } from "./fisica-aplicada.mjs";

const grafito = "#354258";
const acero = "#8c9bb0";
const claro = "#d7dfe9";
const suelo = "#f3f5f8";
const arriba = new Vector3(0, 1, 0);
const alturaGrua = 4.24;
const medidasCamara = {
  comparacion: { ancho: 13.95, alto: 6.5, centro: 2.05 },
  grua: { ancho: 7.5, alto: 6.3, centro: 2.05 },
  columpios: { ancho: 10.15, alto: 6.15, centro: 2.15 },
};

function Camara({ vista, encuadre, alPerderContexto }) {
  const { camera, gl, invalidate, size } = useThree();
  const control = useRef(null);
  const zoomBase = useRef(0);

  useEffect(() => {
    const orbitas = new OrbitControls(camera, gl.domElement);
    orbitas.enableDamping = true;
    orbitas.enablePan = false;
    orbitas.minPolarAngle = Math.PI / 5;
    orbitas.maxPolarAngle = Math.PI / 2 - 0.015;
    orbitas.minAzimuthAngle = -Math.PI / 1.8;
    orbitas.maxAzimuthAngle = Math.PI / 1.8;
    const solicitar = () => invalidate();
    const recuperar = (evento) => {
      evento.preventDefault();
      alPerderContexto();
    };
    orbitas.addEventListener("change", solicitar);
    gl.domElement.addEventListener("webglcontextlost", recuperar);
    control.current = orbitas;
    return () => {
      orbitas.removeEventListener("change", solicitar);
      gl.domElement.removeEventListener("webglcontextlost", recuperar);
      orbitas.dispose();
      control.current = null;
    };
  }, [alPerderContexto, camera, gl, invalidate]);

  useEffect(() => {
    const siguiente = Math.min(size.width / encuadre.ancho, size.height / encuadre.alto);
    if (siguiente <= 0) return;
    camera.zoom = zoomBase.current ? camera.zoom / zoomBase.current * siguiente : siguiente;
    zoomBase.current = siguiente;
    control.current.minZoom = siguiente * 0.78;
    control.current.maxZoom = siguiente * 2.1;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, encuadre, invalidate, size.width, size.height]);

  useEffect(() => {
    const orbitas = control.current;
    camera.position.set(...(vista.frontal ? [0, encuadre.centro + 1.05, 15] : [7, encuadre.centro + 6.8, 15]));
    camera.zoom = zoomBase.current || 1;
    camera.updateProjectionMatrix();
    orbitas.target.set(0, encuadre.centro, 0);
    orbitas.update();
    invalidate();
  }, [camera, encuadre, invalidate, vista]);

  useFrame(() => control.current?.update());
  return null;
}

function Pieza({ posicion, medida, color = acero, rotacion, sombra = true }) {
  return <mesh position={posicion} rotation={rotacion} castShadow={sombra} receiveShadow>
    <boxGeometry args={medida} />
    <meshStandardMaterial color={color} roughness={0.58} metalness={0.1} />
  </mesh>;
}

function Barra({ desde, hasta, grosor, color = acero }) {
  const { centro, largo, giro } = useMemo(() => {
    const inicio = new Vector3(...desde);
    const final = new Vector3(...hasta);
    const eje = final.clone().sub(inicio);
    return {
      centro: inicio.lerp(final, 0.5),
      largo: eje.length(),
      giro: new Quaternion().setFromUnitVectors(arriba, eje.normalize()),
    };
  }, [desde, hasta]);
  return <mesh position={centro} quaternion={giro} castShadow>
    <cylinderGeometry args={[grosor, grosor, largo, 10]} />
    <meshStandardMaterial color={color} roughness={0.55} />
  </mesh>;
}

function Esfera({ posicion, radio, color = grafito }) {
  return <mesh position={posicion} castShadow>
    <sphereGeometry args={[radio, 20, 14]} />
    <meshStandardMaterial color={color} roughness={0.45} />
  </mesh>;
}

function Guias({ largo, amplitud, color }) {
  const limite = MathUtils.degToRad(amplitud);
  return <>
    <mesh>
      <ringGeometry args={[largo - 0.014, largo, 48, 1, -Math.PI / 2 - limite, 2 * limite]} />
      <meshBasicMaterial color={color} transparent opacity={0.38} depthWrite={false} side={DoubleSide} />
    </mesh>
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[0, -(i + 0.5) * largo / 6, 0]}>
        <boxGeometry args={[0.019, largo / 11, 0.019]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </mesh>
    ))}
  </>;
}

const Puente = memo(function Puente() {
  return <>
    <Pieza posicion={[0, 0.075, 0]} medida={[5.72, 0.15, 2.24]} color="#dce4ef" />
    {[-2.52, 2.52].map(x => (
      <group key={x} position={[x, 0, 0]}>
        <Pieza posicion={[0, 0.193, 0]} medida={[0.42, 0.09, 1.85]} color={grafito} />
        <Pieza posicion={[0, 2.26, 0]} medida={[0.22, 4.12, 0.36]} />
        <Pieza posicion={[0, 2.26, 0]} medida={[0.29, 4.12, 0.125]} color={claro} />
        {[-1, 1].map(lado => <Barra key={lado} desde={[0, 0.25, lado * 0.75]} hasta={[0, 1.65, lado * 0.13]} grosor={0.048} />)}
      </group>
    ))}
    <Pieza posicion={[0, 4.48, 0]} medida={[5.48, 0.38, 0.41]} color={acero} />
    <Pieza posicion={[0, 4.69, 0]} medida={[5.53, 0.066, 0.53]} color={grafito} />
    <Pieza posicion={[0, 4.27, 0]} medida={[5.53, 0.072, 0.56]} color={grafito} />
    {Array.from({ length: 9 }, (_, i) => (
      <Pieza key={i} posicion={[-2.38 + i * 0.595, 4.48, 0.209]} medida={[0.041, 0.33, 0.036]} color={claro} />
    ))}
    <Pieza posicion={[0, 0.157, 0]} medida={[4.19, 0.016, 0.05]} color={acero} sombra={false} />
    {[-1.86, 1.86].map(x => <Pieza key={x} posicion={[x, 0.167, 0]} medida={[0.065, 0.026, 1.48]} color={grafito} sombra={false} />)}
  </>;
});

function Carga({ largo, color }) {
  return <>
    <Barra desde={[0, 0, 0]} hasta={[0, -largo, 0]} grosor={0.018} color={grafito} />
    <Esfera posicion={[0, -largo, 0]} radio={0.062} color={grafito} />
    <group position={[0, -largo, 0]}>
      {[-1, 1].flatMap(x => [-1, 1].map(z => (
        <Barra key={x + ":" + z} desde={[0, 0, 0]} hasta={[x * 0.4, -0.21, z * 0.23]} grosor={0.014} color={grafito} />
      )))}
      <Pieza posicion={[0, -0.415, 0]} medida={[0.86, 0.41, 0.52]} color={color} />
      {[-0.32, -0.16, 0, 0.16, 0.32].map(x => (
        <Pieza key={x} posicion={[x, -0.415, 0.268]} medida={[0.028, 0.35, 0.034]} color={claro} sombra={false} />
      ))}
      <Pieza posicion={[0, -0.627, 0]} medida={[0.91, 0.045, 0.55]} color={grafito} />
    </group>
  </>;
}

function Grua({ reloj, longitud, maniobra, x, guias }) {
  const carro = useRef(null);
  const pendulo = useRef(null);
  const largo = longitud * 0.392;
  const actualizar = () => {
    const { desplazamiento, angulo } = estadoGrua(reloj.get(), longitud, maniobra.compensada);
    carro.current.position.x = -1.86 + 3.72 * desplazamiento / recorridoGrua;
    pendulo.current.rotation.z = MathUtils.degToRad(angulo);
  };
  useFrame(actualizar);

  return <group position={[x, 0, 0]}>
    <Puente />
    <group ref={carro} position={[-1.86, alturaGrua, 0]}>
      <Pieza posicion={[0, -0.064, 0]} medida={[0.55, 0.18, 0.64]} color={maniobra.color} />
      <Pieza posicion={[0, -0.175, 0]} medida={[0.23, 0.11, 0.27]} color={grafito} />
      <group position={[0, -0.24, 0]}>
        {guias && <Guias largo={largo} amplitud={20} color={maniobra.color} />}
        <group ref={pendulo}>
          <Carga largo={largo} color={maniobra.color} />
        </group>
      </group>
    </group>
  </group>;
}

function Asiento({ color, largo }) {
  return <group position={[0, -largo, 0]}>
    <Pieza posicion={[0, -0.038, 0]} medida={[0.32, 0.085, 0.69]} color={color} />
    <group position={[-0.015, 0, 0]}>
      <Pieza posicion={[0, 0.198, 0]} medida={[0.16, 0.36, 0.24]} color={color} rotacion={[0, 0, -0.08]} />
      <Esfera posicion={[-0.02, 0.48, 0]} radio={0.106} color={color} />
      {[-1, 1].map(lado => <group key={lado}>
        <Barra desde={[0.03, 0.32, lado * 0.1]} hasta={[0.11, 0.22, lado * 0.245]} grosor={0.041} color={color} />
        <Barra desde={[0.025, 0.085, lado * 0.069]} hasta={[0.235, 0.068, lado * 0.088]} grosor={0.049} color={color} />
        <Barra desde={[0.225, 0.075, lado * 0.088]} hasta={[0.31, -0.115, lado * 0.096]} grosor={0.043} color={color} />
      </group>)}
    </group>
  </group>;
}

function Columpio({ reloj, longitud, x, color, guias }) {
  const cuerdas = useRef(null);
  const largo = longitud * 0.92;
  const eje = 0.79 + largo;
  useFrame(() => { cuerdas.current.rotation.z = MathUtils.degToRad(anguloColumpio(reloj.get(), longitud)); });

  return <group position={[x, 0, 0]}>
    <Pieza posicion={[0, 0.053, 0]} medida={[3.52, 0.105, 2.16]} color="#dce4ef" />
    {[-0.79, 0.79].map(z => <group key={z}>
      {[-1.45, 1.45].map(pie => <group key={pie}>
        <Pieza posicion={[pie, 0.135, z]} medida={[0.29, 0.064, 0.25]} color={grafito} />
        <Barra desde={[pie, 0.16, z]} hasta={[0, eje + 0.105, z]} grosor={0.063} />
      </group>)}
      <Esfera posicion={[0, eje + 0.105, z]} radio={0.101} color={grafito} />
    </group>)}
    <Barra desde={[0, eje + 0.105, -0.92]} hasta={[0, eje + 0.105, 0.92]} grosor={0.065} color={grafito} />
    <group position={[0, eje, 0]}>
      {guias && <Guias largo={largo} amplitud={amplitudColumpio} color={color} />}
      <group ref={cuerdas} rotation={[0, 0, MathUtils.degToRad(amplitudColumpio)]}>
        {[-0.255, 0.255].map(z => <Barra key={z} desde={[0, 0, z]} hasta={[0, -largo, z]} grosor={0.016} color={color} />)}
        <Asiento color={color} largo={largo} />
      </group>
    </group>
  </group>;
}

function Mundo({ reloj, longitud, maniobras, columpios, guias }) {
  const invalidate = useThree(state => state.invalidate);
  useMotionValueEvent(reloj, "change", () => invalidate());
  useEffect(() => { invalidate(); }, [invalidate, longitud, maniobras, guias]);

  return <>
    <color attach="background" args={[suelo]} />
    <hemisphereLight args={["#ffffff", "#9ca8bb", 1.35]} />
    <directionalLight position={[-5, 9, 6]} intensity={2.1} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8}
      shadow-camera-top={7} shadow-camera-bottom={-7} shadow-normalBias={0.027} />
    <directionalLight position={[5, 4, -5]} intensity={0.65} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[120, 120]} />
      <meshStandardMaterial color={suelo} roughness={1} />
    </mesh>
    <gridHelper args={[26, 52, "#c8d2e1", "#dbe2ec"]} position={[0, 0.009, 0]} />
    {columpios ? <>
      <Columpio reloj={reloj} longitud={1} x={-2.15} color={grafito} guias={guias} />
      <Columpio reloj={reloj} longitud={longitud} x={2.15} color="#315bd8" guias={guias} />
    </> : maniobras.map((maniobra, i) => (
      <Grua key={maniobra.id} reloj={reloj} longitud={longitud} maniobra={maniobra}
        x={maniobras.length === 1 ? 0 : (i * 2 - 1) * 3.04} guias={guias} />
    ))}
  </>;
}

export default memo(function EscenasAplicadas3D({ reloj, longitud, maniobras, columpios, guias, vista, alternativa, volver }) {
  const encuadre = medidasCamara[columpios ? "columpios" : maniobras.length === 1 ? "grua" : "comparacion"];
  return <LimiteWebGL alternativa={alternativa}>
    <Canvas orthographic frameloop="demand" shadows="percentage" dpr={[1, 1.65]} flat
      camera={{ position: [7, 9, 15], near: 0.1, far: 80 }}
      aria-label={columpios ? "Columpios tridimensionales" : "Grúas tridimensionales"}>
      <Camara vista={vista} encuadre={encuadre} alPerderContexto={volver} />
      <Mundo reloj={reloj} longitud={longitud} maniobras={maniobras} columpios={columpios} guias={guias} />
    </Canvas>
  </LimiteWebGL>;
});
