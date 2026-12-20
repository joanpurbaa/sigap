// Bundle the offline basemap (Protomaps PMTiles) as an asset.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('pmtiles', 'pbf');

module.exports = config;
