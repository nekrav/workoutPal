/**
 * Metro configuration for React Native
 * https://github.com/facebook/react-native
 *
 * @format
 */

const path = require('path');
const exclusionList = require('metro-config/src/defaults/exclusionList');

module.exports = {
  // The `server/` folder is a standalone NestJS backend (its own project and
  // node_modules). Keep Metro out of it so it never crawls or bundles it.
  resolver: {
    blockList: exclusionList([
      new RegExp(
        `${path
          .resolve(__dirname, 'server')
          .replace(/[/\\]/g, '[/\\\\]')}[/\\\\].*`,
      ),
    ]),
  },
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};
