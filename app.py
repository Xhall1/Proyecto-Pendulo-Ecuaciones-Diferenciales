"""Interfaz JSON entre Next.js y el modelo numérico."""

import argparse
import json

from pendulo import resultados, simular


def main():
    parser = argparse.ArgumentParser(description="Cálculos del laboratorio del péndulo.")
    parser.add_argument("operacion", choices=("resultados", "simulacion"))
    parser.add_argument("angulo", nargs="?", type=float, default=90)
    args = parser.parse_args()
    if args.operacion == "simulacion" and not 1 <= args.angulo <= 170:
        parser.error("El ángulo debe estar entre 1 y 170 grados.")
    datos = resultados() if args.operacion == "resultados" else simular(args.angulo)
    print(json.dumps(datos, allow_nan=False))


if __name__ == "__main__":
    main()
