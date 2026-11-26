# Proyecto 5 · Laboratorio del péndulo

El simulador compara la ecuación no lineal de un péndulo simple con su aproximación lineal. Python resuelve las ecuaciones y Next.js presenta los resultados. Motion anima los péndulos y Recharts dibuja las gráficas.

## Ejecutar

Se necesita Node.js 20.9 o posterior y Python 3.10 o posterior. Python usa la biblioteca estándar. La primera instalación de los paquetes de Node necesita Internet.

En Windows, abre **Iniciar.cmd** con doble clic. Cuando aparezca la dirección **Local** en la consola, ábrela en el navegador. Mantén la consola abierta durante la demostración y pulsa `Ctrl+C` al terminar.

También puedes usar una terminal en la carpeta del proyecto.

```sh
npm ci
npm run dev
```

La dirección habitual es <http://127.0.0.1:3000>. Para usar otro puerto, ejecuta `npm run dev -- --port 3001`. Puedes indicar la ruta del intérprete con la variable de entorno `PENDULO_PYTHON`.

Para generar una versión optimizada, ejecuta `npm run build` y luego `npm start`.

En Vercel, importa la raíz del repositorio con el preset **Next.js**. La función de Python en `api/pendulo.py` atiende `/api/pendulo` en el despliegue.

## Usar durante la exposición

1. En **Simulación**, elige 10° para ver que los movimientos casi coinciden. Cambia a 90° y pulsa reproducir para observar el desfase. El control de tiempo permite detenerse en un instante concreto.
2. En **Ángulo en el tiempo**, pulsa **Reproducir** para ver cómo se iluminan las curvas junto con los péndulos. Los marcadores y las lecturas muestran el ángulo de cada modelo en el instante actual. Puedes seleccionar un punto de la gráfica para saltar a ese instante. La línea discontinua sobre la gris muestra la coincidencia entre RK4 y la solución exacta, y debajo de la gráfica figura su diferencia máxima.
3. En **Resultados**, activa la ampliación para ver el cruce del 1 % cerca de 22,93°. El CSV incluye las mediciones de 1° a 170° y cada gráfica tiene un botón **PNG**.
4. En **Modelo**, consulta las ecuaciones y el método de medición.
5. En **Aplicaciones**, compara las dos maniobras de grúa y los columpios con cuerdas de distinta longitud. Cambia la longitud para ver cómo afecta al período. Gira la cámara, usa **De frente** o amplía la escena para proyectarla. La vista 2D es una alternativa cuando el navegador no dispone de WebGL. Puedes abrir esta pestaña directamente agregando `#aplicaciones` a la dirección del simulador.

## Cómo funciona

- `pendulo.py` integra con RK4 los sistemas de primer orden en radianes. Los parámetros son L = 1 m, g = 9,81 m/s² y velocidad inicial cero. La simulación dura 10 s, con un paso de 0,005 s. La interfaz recibe una muestra cada 0,02 s e interpola entre muestras para animar.
- La solución analítica lineal es θ(t) = θ₀ cos(√(g/L) · t). Su período T₀ es aproximadamente 2,0061 s para cualquier amplitud distinta de cero.
- El período no lineal se estima interpolando el instante en que la velocidad cruza de positiva a no positiva después de volver al extremo inicial. El error porcentual es 100 × |T − T₀| / T, con T igual al período no lineal. Esta convención reproduce los porcentajes de referencia de la guía.
- El umbral se estima por bisección en el intervalo entre dos grados enteros consecutivos que encierran el 1 % de error.
- En local, Next.js envía `/api/pendulo` a `app/api/pendulo-local/route.js`, que ejecuta `app.py`. La función de Vercel y `app.py` usan el mismo modelo de `pendulo.py`. La interfaz está en `app/laboratorio.js` y las gráficas en `app/graficas.js`.

## Uso de IA

Se utilizó ChatGPT (Codex) con el modelo GPT-6.2 Sol en Extra High para poder ayudarnos a implementar la integración con la interfaz (Frontend), documentar la ejecución y verificar los resultados frente a los valores de la guía.
