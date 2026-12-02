// High-quality real mosque and Quran photographs (fetched from Stitch project)
export const MOSQUE_IMAGES = {
  night: require('./night.jpg'),              // Sheikh Zayed Grand Mosque at night with crescent moon
  splash: require('./quran.jpg'),             // Full vertical splash screen mosque image from Stitch
  heroQuran: require('./quran.jpg'),       // Sheikh Zayed Grand Mosque with open Holy Quran on wooden stand
  dawn: require('./splash1.jpg'),                 // Sultan Ahmed Mosque (Blue Mosque) at sunrise/dawn
  dusk: require('./mosque-dusk.jpg'),                 // Sultan Ahmed Mosque at dusk
  quran: require('./home.jpg'),          // Open Holy Quran
  stitchScreenshot: require('./stitch-splash-screenshot.jpg'),
  stitchHomeScreenshot: require('./stitch-home-screenshot.jpg'),
  stitchCounterScreenshot: require('./stitch-counter-screenshot.jpg'),
  stitchCounterMosque: require('./stitch-counter-mosque.jpg'),
  reflection: require('./mosque-reflection.jpg'), // Sheikh Zayed Grand Mosque sunset reflection
  stitchSurahListScreenshot: require('./stitch-surah-list-screen.jpg'),
  eveningAzkar: require('./mosque-dusk.jpg'), // Faisal Mosque at night (uploaded by user)
  test1: require('./test1.jpg'),
  test2: require('./test2.jpg'),
};

export const SPLASH_IMAGES = [
  MOSQUE_IMAGES.splash,
  MOSQUE_IMAGES.dawn,
  MOSQUE_IMAGES.dusk,
  MOSQUE_IMAGES.reflection,
  MOSQUE_IMAGES.night,
  require('./mosque-splash.jpg'),
];
