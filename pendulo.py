"""Modelos del péndulo, integración RK4 y medición del período."""

from functools import lru_cache
from math import cos, degrees, pi, radians, sin, sqrt

L = 1.0
G = 9.81
FRECUENCIA = sqrt(G / L)
T0 = 2 * pi / FRECUENCIA
CASOS = (10, 45, 90, 150)


def paso_rk4(theta, velocidad, h, aceleracion):
    """Avanza el estado (ángulo, velocidad) un paso de tiempo."""
    k1_theta, k1_v = velocidad, aceleracion(theta)
    k2_theta = velocidad + h * k1_v / 2
    k2_v = aceleracion(theta + h * k1_theta / 2)
    k3_theta = velocidad + h * k2_v / 2
    k3_v = aceleracion(theta + h * k2_theta / 2)
    k4_theta = velocidad + h * k3_v
    k4_v = aceleracion(theta + h * k3_theta)
    return (
        theta + h * (k1_theta + 2 * k2_theta + 2 * k3_theta + k4_theta) / 6,
        velocidad + h * (k1_v + 2 * k2_v + 2 * k3_v + k4_v) / 6,
    )


def aceleracion_lineal(theta):
    return -(G / L) * theta


def aceleracion_no_lineal(theta):
    return -(G / L) * sin(theta)


@lru_cache(maxsize=512)
def medir_periodo(angulo, h=0.005):
    """Detecta el regreso al extremo positivo mediante un cruce de velocidad."""
    theta, velocidad = radians(angulo), 0.0
    for indice in range(1, round(12 / h) + 1):
        theta, siguiente_v = paso_rk4(theta, velocidad, h, aceleracion_no_lineal)
        if velocidad > 0 >= siguiente_v:
            # Interpolación entre las dos muestras que rodean el cero.
            fraccion = velocidad / (velocidad - siguiente_v)
            return (indice - 1 + fraccion) * h
        velocidad = siguiente_v
    raise RuntimeError("No se encontró un ciclo completo en el intervalo.")


def error_periodo(periodo):
    return 100 * abs(periodo - T0) / periodo


def medicion(angulo):
    periodo = medir_periodo(angulo)
    return {"angulo": angulo, "periodo": periodo, "error": error_periodo(periodo)}


@lru_cache(maxsize=1)
def resultados():
    curva = [medicion(angulo) for angulo in range(1, 171)]
    alto = next(punto["angulo"] for punto in curva if punto["error"] > 1)
    bajo = alto - 1
    for _ in range(20):
        medio = (bajo + alto) / 2
        if medicion(medio)["error"] > 1:
            alto = medio
        else:
            bajo = medio
    return {
        "periodo_lineal": T0,
        "umbral": (bajo + alto) / 2,
        "casos": [medicion(angulo) for angulo in CASOS],
        "curva": curva,
    }


@lru_cache(maxsize=32)
def simular(angulo):
    """Integra los dos modelos y devuelve muestras para graficar y animar."""
    h, duracion = 0.005, 10
    pasos = round(duracion / h)
    theta0 = radians(angulo)
    lineal = no_lineal = (theta0, 0.0)
    muestras = []
    error_max = 0.0
    for indice in range(pasos + 1):
        t = indice * h
        exacta = theta0 * cos(FRECUENCIA * t)
        error_max = max(error_max, degrees(abs(lineal[0] - exacta)))
        if indice % 4 == 0:
            muestras.append([t, degrees(lineal[0]), degrees(no_lineal[0]), degrees(exacta)])
        if indice < pasos:
            lineal = paso_rk4(*lineal, h, aceleracion_lineal)
            no_lineal = paso_rk4(*no_lineal, h, aceleracion_no_lineal)
    periodo = medir_periodo(angulo, h)
    return {
        "muestras": muestras,
        "paso": h,
        "periodo_lineal": T0,
        "periodo_no_lineal": periodo,
        "error_periodo": error_periodo(periodo),
        "error_rk4": error_max,
    }
