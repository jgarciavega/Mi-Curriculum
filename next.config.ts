import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/': ['./public/jorge-azul.png'],
    '/api/cv': ['./node_modules/@fontsource/noto-sans/files/noto-sans-latin-{400,700}-normal.woff', './public/jorge-azul.png'],
    '/api/profile-photo': ['./public/jorge-azul.png'],
  },
};

export default nextConfig;
