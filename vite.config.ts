import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createPreferenceScript } from '@hyeonse/design-system/preferences';

const firstPaintPreferences = createPreferenceScript();

export default defineConfig({
  plugins: [
    react(),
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
