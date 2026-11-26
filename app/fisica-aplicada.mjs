export const gravedad = 9.81;
export const duracionGrua = 10;
export const duracionColumpios = 12;
export const amplitudColumpio = 20;

const gradosPorRadian = 180 / Math.PI;
const aceleracionGrua = 1.35;
const mitadManiobra = 0.72;
const fasesGrua = [1, -2, 1];
export const recorridoGrua = aceleracionGrua * mitadManiobra ** 2;

export function periodoLineal(longitud) {
  return 2 * Math.PI * Math.sqrt(longitud / gravedad);
}

export function anguloColumpio(tiempo, longitud) {
  return amplitudColumpio * Math.cos(2 * Math.PI * tiempo / periodoLineal(longitud));
}

function traslado(tiempo, frecuencia) {
  let avance = 0;
  let angulo = 0;
  for (const [fase, factor] of fasesGrua.entries()) {
    const desdeCambio = Math.max(0, tiempo - fase * mitadManiobra);
    avance += factor * desdeCambio ** 2 / 2;
    angulo += factor * (1 - Math.cos(frecuencia * desdeCambio));
  }
  return {
    desplazamiento: aceleracionGrua * avance,
    angulo: -aceleracionGrua / gravedad * gradosPorRadian * angulo,
  };
}

export function estadoGrua(tiempo, longitud, compensada) {
  // θ″ + (g/L)θ = −x″/L. Dos traslados de media distancia separados por T₀/2 cancelan el balanceo ideal.
  const frecuencia = Math.sqrt(gravedad / longitud);
  const primero = traslado(tiempo, frecuencia);
  if (!compensada) return primero;
  const segundo = traslado(tiempo - Math.PI / frecuencia, frecuencia);
  return {
    desplazamiento: (primero.desplazamiento + segundo.desplazamiento) / 2,
    angulo: (primero.angulo + segundo.angulo) / 2,
  };
}

export function balanceoGrua(longitud, compensada) {
  const periodo = periodoLineal(longitud);
  const parada = finalTrasladoGrua(longitud, compensada);
  const angulo = estadoGrua(parada, longitud, compensada).angulo;
  const unCuartoDespues = estadoGrua(parada + periodo / 4, longitud, compensada).angulo;
  return Math.hypot(angulo, unCuartoDespues);
}

export function finalTrasladoGrua(longitud, compensada) {
  return 2 * mitadManiobra + (compensada ? periodoLineal(longitud) / 2 : 0);
}
