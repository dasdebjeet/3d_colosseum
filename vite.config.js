import { defineConfig } from 'vite';

// Preserve the original self-contained main page while leaving the separate
// architectural study's own entry bundle and CSS assets intact. Keeping the
// generated chunks also avoids dangling module-preload references.
function inlineMainPageAssets() {
  return {
    name: 'inline-main-page-assets',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const page = bundle['index.html'];
      if (!page || page.type !== 'asset') return;
      let html = String(page.source);
      for (const [fileName, output] of Object.entries(bundle)) {
        if (output.type === 'chunk' && fileName.endsWith('.js')) {
          html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, tag => {
            if (!tag.includes(fileName)) return tag;
            return '<script type="module">' + output.code + '</script>';
          });
        } else if (output.type === 'asset' && fileName.endsWith('.css')) {
          html = html.replace(/<link rel="stylesheet"[^>]*href="[^"]*"[^>]*>/, tag => {
            if (!tag.includes(fileName)) return tag;
            const css = typeof output.source === 'string' ? output.source : new TextDecoder().decode(output.source);
            return '<style>' + css + '</style>';
          });
        }
      }
      page.source = html;
    },
  };
}

export default defineConfig({
  base: '/3d_colosseum/',
  plugins: [inlineMainPageAssets()],
  build: {
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: { input: { main: 'index.html', architecturalStudy: 'architectural-study.html' } },
  },
});
