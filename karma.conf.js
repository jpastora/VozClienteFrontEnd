// Karma + Jasmine para las pruebas unitarias del front (T-13).
// Genera: cobertura (HTML, lcov, resumen) en coverage/ y el reporte JUnit en reports/.
module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
      require('karma-junit-reporter'),
    ],
    client: { jasmine: { random: true }, clearContext: false },
    jasmineHtmlReporter: { suppressAll: true },
    coverageReporter: {
      dir: require('path').join(__dirname, 'coverage/voz-cliente-frontend'),
      subdir: '.',
      reporters: [{ type: 'html' }, { type: 'lcovonly' }, { type: 'text-summary' }, { type: 'json-summary' }],
    },
    junitReporter: { outputDir: require('path').join(__dirname, 'reports'), outputFile: 'karma-junit.xml', useBrowserName: false },
    reporters: ['progress', 'kjhtml', 'coverage', 'junit'],
    browsers: ['Chrome'],
    customLaunchers: {
      // Chrome sin ventana; --no-sandbox es necesario dentro de Docker/CI.
      ChromeHeadlessCI: { base: 'ChromeHeadless', flags: ['--no-sandbox', '--disable-gpu'] },
    },
    restartOnFileChange: true,
  });
};
