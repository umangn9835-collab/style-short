import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setEntryPoint('src/index.ts');
// WebGL on Windows renders through ANGLE (the GPU); on headless Linux without a GPU, swangle runs ANGLE over SwiftShader.
Config.setChromiumOpenGlRenderer(process.platform === 'linux' ? 'swangle' : 'angle');
Config.setConcurrency(2);
