import "./globals.css";
import "./aplicaciones.css";

export const metadata = {
  title: "El péndulo · Laboratorio de EDO",
  description: "Compara el movimiento lineal y no lineal con una simulación de péndulo.",
};

export default function RootLayout({ children }) {
  return <html lang="es"><body>{children}</body></html>;
}
