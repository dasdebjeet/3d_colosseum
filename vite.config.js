import { defineConfig } from 'vite';

// Keep the production deliverable portable: inline the generated JS and CSS
// directly into index.html and remove the separate bundle files.
function inlinePageAssets() {
  return {
    name: 'inline-page-assets',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['index.html'];
      if (!page || page.type !== 'asset') return;
      let html = String(page.source);
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type !== 'chunk' && output.type !== 'asset') continue;
        const path = `/${fileName}`;
        if (fileName.endsWith('.js') && output.type === 'chunk') {
          html = html.replace(new RegExp(`<script type="module" crossorigin src="${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"></script>`), `<script type="module">${output.code}</script>`);
          delete bundle[fileName];
        } else if (fileName.endsWith('.css') && output.type === 'asset') {
          const css = typeof output.source === 'string' ? output.source : new TextDecoder().decode(output.source);
          html = html.replace(new RegExp(`<link rel="stylesheet" crossorigin href="${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">?`), `<style>${css}</style>`);
          delete bundle[fileName];
        }
      }
      page.source = html;
    },
  };
}

export default defineConfig({
  plugins: [inlinePageAssets()],
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false },
});
