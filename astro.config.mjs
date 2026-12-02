import { defineConfig } from 'astro/config';
import wrapMarkdownTables from './scripts/rehype-table-scroll.mjs';
export default defineConfig({ site: 'https://evanhan-dev.github.io', markdown: { rehypePlugins: [wrapMarkdownTables] } });

