import {defineConfig,devices} from '@playwright/test';
const baseURL='http://127.0.0.1:4173';
export default defineConfig({
 testDir:'./tests/e2e',
 fullyParallel:false,
 workers:1,
 timeout:60000,
 expect:{timeout:15000},
 retries:0,
 forbidOnly:!!process.env.CI,
 reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL,acceptDownloads:true,trace:'retain-on-failure',screenshot:'only-on-failure'},
 projects:[
  {name:'chromium',testIgnore:/fallback\.spec\.ts/,use:{...devices['Desktop Chrome'],launchOptions:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}}},
  {name:'chromium-no-webgl',testMatch:/fallback\.spec\.ts/,use:{...devices['Desktop Chrome'],launchOptions:{args:['--disable-webgl']}}}
 ],
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:baseURL,reuseExistingServer:false,timeout:30000}
});
