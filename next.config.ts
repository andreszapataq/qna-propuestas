import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La API de propuestas lee el logo y la firma desde /public con fs; sin esto
  // esos archivos no viajan dentro de la función serverless en Vercel.
  outputFileTracingIncludes: {
    "/api/proposals": ["./public/qna_logo.png", "./public/victor_signature.png"],
  },
};

export default nextConfig;
