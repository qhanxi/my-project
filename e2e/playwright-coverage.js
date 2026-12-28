import { test } from '@playwright/test';
import fs from 'fs/promises';
import path from 'path';
const coverageDir = path.join(process.cwd(), 'coverage/temp');
test.beforeEach(async ({ page, browserName }) => {
    // Collect JavaScript coverage only in Chromium
    if (browserName === 'chromium') {
        //just like the jest counters, now chrome
        //tracks which part of the code ran
        await page.coverage.startJSCoverage();
    }
});
test.afterEach(async ({ page, browserName }, testInfo) => {
    if (browserName === 'chromium') {
        // Stop collecting JavaScript coverage, and get the data
        const coverage = await page.coverage.stopJSCoverage();
        // Ensure the coverage directory exists
        //makes the coverage/temp folder if it does not exists yet
        await fs.mkdir(coverageDir, { recursive: true });
        // Save coverage data for this test
        //builds a file name from the test title. with spaces and symbols
        const fileName = `v8-coverage-${testInfo.title.replace(/[\W_]+/g,
            '-')}.json`;
        //combines the file name togther into one full address
        const filePath = path.join(coverageDir, fileName);
        await fs.writeFile(filePath, JSON.stringify(coverage, null, 2), 'utf-8');
        console.log(`Coverage saved: ${filePath}`);
    }
});
