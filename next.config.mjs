const config = {
  devIndicators: false,
  async rewrites() {
    return {
      // Vercel serves its Python function at this path. Next.js alone uses the local route.
      fallback: [{ source: "/api/pendulo", destination: "/api/pendulo-local" }],
    };
  },
};

export default config;
