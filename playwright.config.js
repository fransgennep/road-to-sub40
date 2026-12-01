const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'./tests',webServer:{command:'npx http-server . -p 4173 -c-1',url:'http://127.0.0.1:4173',reuseExistingServer:true},use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure',screenshot:'only-on-failure'},projects:[
{name:'desktop',use:{viewport:{width:1280,height:800}}},
{name:'mobile-360',use:{viewport:{width:360,height:800},isMobile:true,hasTouch:true}},
{name:'pixel-393',use:{viewport:{width:393,height:851},isMobile:true,hasTouch:true}},
{name:'mobile-412',use:{viewport:{width:412,height:915},isMobile:true,hasTouch:true}},
{name:'iphone-390',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}
]});
