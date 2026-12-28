module.exports = {
    // Specify the environment in which tests will run
    testEnvironment: 'node',
    // Define the pattern for test files
    // Jest will look for files ending with .test.js inside any 'tests' folder
    // looks inside the folder test with file names ending in test.js
    testMatch: ['**/tests/**/*.test.js'],
    // Enable code coverage collection
    collectCoverage: true,
    // Specify which files to include in the coverage report, only my backend file
    collectCoverageFrom: [
        'utils/QuekHanXiUtil.js',
    ],
    // Directory where coverage reports will be saved
    //creates a new folder backend inside coverage folder
    coverageDirectory: 'coverage/backend',
    // Define the format(s) for coverage reports
    // 'text' outputs to console, 'html' creates a browsable HTML report
    coverageReporters: ['text', 'html'],
    // Set minimum coverage thresholds to enforce test quality
    // Tests will fail if coverage falls below these percentages
    coverageThreshold: {
        global: {
            branches: 90,
            functions: 90,
            lines: 90,
            statements: 90
        },
    },
};

//