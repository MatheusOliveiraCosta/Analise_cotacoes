const cor = (nome) => `rgb(var(--${nome}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Os valores de cada modo (claro e escuro) ficam em src/index.css
      colors: Object.fromEntries(
        ["fundo", "painel", "campo", "realce", "linha", "texto", "texto-2", "texto-3", "destaque", "sobre-destaque", "alta", "queda"]
          .map((n) => [n, cor(n)]),
      ),
      fontFamily: {
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        logo: ["Roboto", "sans-serif"],
        // Só para números em destaque: preço e variação
        numero: ["JetBrains Mono Variable", "JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
