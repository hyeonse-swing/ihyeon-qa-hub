import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createPreferenceScript } from '@hyeonse/design-system/preferences';

const firstPaintPreferences = createPreferenceScript();

export default defineConfig({
  build: {
    // Keep small font subsets on the same origin under font-src 'self'.
    assetsInlineLimit: (file) => /\.woff2?$/i.test(file) ? false : undefined,
  },
  plugins: [
    react(),
    {
      // Match the typeface names in the shared design tokens without changing the tokens.
      name: 'local-font-families',
      enforce: 'pre',
      transform(source, id) {
        if (!/\/@fontsource-variable\/(?:dm-sans|noto-sans-kr)\/index\.css(?:\?|$)/.test(id)) return;
        return source.replace(/'(DM Sans|Noto Sans KR) Variable'/g, "'$1'");
      },
    },
    {
      name: 'hds-first-paint-preferences',
      // Keep the blocking theme bootstrap ahead of the module graph on first paint.
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'preferences.js', source: firstPaintPreferences });
      },
      transformIndexHtml(_html, context) {
        return [
          {
            tag: 'script',
            ...(context.server
              ? { children: firstPaintPreferences }
              : { attrs: { src: '/preferences.js' } }),
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  ],
});
