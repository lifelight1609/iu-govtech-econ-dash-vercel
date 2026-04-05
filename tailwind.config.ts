import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 10px 30px rgba(15, 23, 42, 0.18)"
      },
      backgroundImage: {
        "radial-fade": "radial-gradient(circle at top, rgba(56,189,248,0.14), transparent 50%)"
      }
    }
  },
  plugins: []
};

export default config;
