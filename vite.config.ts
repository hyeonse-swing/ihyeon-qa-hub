import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createPreferenceScript } from '@hyeonse/design-system/preferences';

const firstPaintPreferences = createPreferenceScript();

export default defineConfig({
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
      transformIndexHtml() {
        return [
          {
            tag: 'script',
            children: firstPaintPreferences,
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  ],
});
