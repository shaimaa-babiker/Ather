const fs = require('node:fs');
const path = require('node:path');
const {
  withDangerousMod,
  withGradleProperties,
  withXcodeProject,
  IOSConfig,
} = require('expo/config-plugins');

const SRC_DIR_NAME = path.join('assets', 'quran-pages');
const BUNDLE_DIR_NAME = 'pages';

function copyDirContents(src, dest) {
  if (!fs.existsSync(src)) return 0;
  fs.mkdirSync(dest, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDirContents(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
      count++;
    }
  }
  return count;
}

/**
 * Expo config plugin to bundle `assets/quran-pages/*` as native `asset://pages/...`
 * resources for `@quran.ws/qvp-react-native` and ensure minSdk 24 / iOS 15.1.
 */
module.exports = function withQuranPages(config) {
  // 1. Ensure Android minSdkVersion >= 24
  config = withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const upsert = (key, value) => {
      const idx = props.findIndex((p) => p.type === 'property' && p.key === key);
      if (idx >= 0) {
        if (Number(props[idx].value) < Number(value)) props[idx].value = value;
      } else {
        props.push({ type: 'property', key, value });
      }
    };
    upsert('android.minSdkVersion', '24');
    return cfg;
  });

  // 2. Copy pages into Android assets (`android/app/src/main/assets/pages`)
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const root = cfg.modRequest.projectRoot;
      const src = path.join(root, SRC_DIR_NAME);
      const dest = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'assets', BUNDLE_DIR_NAME);
      const copied = copyDirContents(src, dest);
      console.log(`[withQuranPages] Copied ${copied} files to Android assets/pages`);
      return cfg;
    },
  ]);

  // 3. Copy pages into iOS bundle (`ios/<ProjectName>/pages`)
  config = withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const root = cfg.modRequest.projectRoot;
      const appName = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
      const src = path.join(root, SRC_DIR_NAME);
      const dest = path.join(cfg.modRequest.platformProjectRoot, appName, BUNDLE_DIR_NAME);
      const copied = copyDirContents(src, dest);
      console.log(`[withQuranPages] Copied ${copied} files to iOS ${appName}/pages`);
      return cfg;
    },
  ]);

  // 4. Register `pages` folder reference in Xcode resources
  config = withXcodeProject(config, (cfg) => {
    const project = cfg.modResults;
    const appName = IOSConfig.XcodeUtils.getProjectName(cfg.modRequest.projectRoot);
    const pagesPath = `${appName}/${BUNDLE_DIR_NAME}`;
    if (!project.hasFile(pagesPath)) {
      IOSConfig.XcodeUtils.addResourceFileToGroup({
        filepath: pagesPath,
        groupName: appName,
        project,
        isBuildFile: true,
        verbose: false,
      });
    }
    return cfg;
  });

  return config;
};
