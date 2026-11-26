import { defineConfig } from 'vite';

// Inline each HTML entry independently; the main page and the architectural
// study must never receive one another's JavaScript entry bundle.
function inlinePageAssets() {
  return {
    name: 'inline-page-assets',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const pages = Object.entries(bundle).filter(([name, item]) => name.endsWith('.html') && item.type === 'asset');
      const consumed = new Set();
      for (const [, page] of pages) {
        let html = String(page.source);
        for (const [fileName, output] of Object.entries(bundle)) {
          if (output.type === 'chunk' && fileName.endsWith('.js')) {
            html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/g, tag => {
              if (!tag.includes(fileName)) return tag;
              consumed.add(fileName);
              return '<script type="module">' + output.code + '</script>';
            });
          } else if (output.type === 'asset' && fileName.endsWith('.css')) {
            html = html.replace(/<link rel="stylesheet"[^>]*href="[^"]*"[^>]*>/g, tag => {
              if (!tag.includes(fileName)) return tag;
              const css = typeof output.source === 'string' ? output.source : new TextDecoder().decode(output.source);
              consumed.add(fileName);
              return '<style>' + css + '</style>';
            });
          }
        }
        page.source = html;
      }
      for (const name of consumed) delete bundle[name];
    },
  };
}

export default defineConfig({
  base: '/3d_colosseum/',
  plugins: [inlinePageAssets()],
  build: {
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: { input: { main: 'index.html', architecturalStudy: 'architectural-study.html' } },
  },
});
