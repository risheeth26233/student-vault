import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getDefaultConfig } from 'expo/metro-config';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(projectRoot, '..');
const config = getDefaultConfig(projectRoot);
config.watchFolders = [repoRoot];

export default config;
