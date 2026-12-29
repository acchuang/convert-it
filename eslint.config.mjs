import nextConfig from 'eslint-config-next';
import prettier from 'eslint-config-prettier';

const config = [{ ignores: ['public/ffmpeg/**'] }, ...nextConfig, prettier];

export default config;
