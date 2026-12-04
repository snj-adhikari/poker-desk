import type { NextConfig } from "next"

const designExport = process.env.DESIGN_EXPORT === "1"

const nextConfig: NextConfig = designExport
  ? {
      output: "export",
      distDir: "out-design",
      pageExtensions: ["design.tsx"],
      reactCompiler: true,
      typescript: { ignoreBuildErrors: true },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      reactCompiler: true,
      typedRoutes: true,
    }

export default nextConfig
