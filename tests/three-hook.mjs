// Lets plain Node load the browser's 'three' imports from vendor/, for tests of the world's layout.
import { register } from 'node:module';
register('./three-resolve.mjs', import.meta.url);
