const {test,expect}=require('@playwright/test');
async function bypassAuth(page){await page.addInitScript(()=>localStorage.setItem('sb-test-auth-token',JSON.stringify({access_token:'test'})));}
test.beforeEach(async({page})=>{await page.goto('/');await page.evaluate(()=>{document.getElementById('supabaseAuth').style.display='none';});});
test('profile opens and button hides',async({page})=>{await page.click('#profileBtn');await expect(page.locator('#pgModal')).toBeVisible();await expect(page.locator('#profileBtn')).toBeHidden();});
test('fitness hides 10k and target fields',async({page})=>{await page.click('#profileBtn');await page.selectOption('[name=goalType]','fitness');await expect(page.locator('.pg-pr')).toBeHidden();await expect(page.locator('.pg-distance')).toBeHidden();await expect(page.locator('.pg-time')).toBeHidden();});
test('distance plus time shows relevant fields',async({page})=>{await page.click('#profileBtn');await page.selectOption('[name=goalType]','time');await expect(page.locator('.pg-distance')).toBeVisible();await expect(page.locator('.pg-time')).toBeVisible();});
test('two activity icons stay inside week buttons',async({page})=>{await page.click('#profileBtn');await page.selectOption('[name=a0]','kracht');await page.selectOption('[name=b0]','duurloop');await page.click('button[type=submit]');const b=page.locator('.weekDay').first();await expect(b.locator('.weekIcons span')).toHaveCount(2);const box=await b.boundingBox();const icons=await b.locator('.weekIcons').boundingBox();expect(icons.x+icons.width).toBeLessThanOrEqual(box.x+box.width+1);});
test('home training does not contain walking',async({page})=>{await page.click('#profileBtn');await page.selectOption('[name=a0]','thuis');await page.click('button[type=submit]');await page.locator('.weekDay').first().click();await expect(page.locator('#trainingDays')).not.toContainText('Stevig wandelen');});
test('strength cards only appear for strength',async({page})=>{await page.click('#profileBtn');await page.selectOption('[name=a0]','thuis');await page.click('button[type=submit]');await page.locator('.weekDay').first().click();await expect(page.locator('.exerciseType')).toHaveCount(0);});
test('no horizontal overflow',async({page})=>{const result=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1);expect(result).toBeTruthy();});

test('future weeks is the default regeneration mode',async({page})=>{await page.click('#profileBtn');await expect(page.locator('input[name=regenerateMode][value=future]')).toBeChecked();});
test('full regeneration is available',async({page})=>{await page.click('#profileBtn');await expect(page.locator('input[name=regenerateMode][value=all]')).toBeVisible();});
test('branding is RoadToYourGoal',async({page})=>{await expect(page).toHaveTitle(/RoadToYourGoal/i);});
test('tempo alternatives contain ten variants',async({page})=>{const count=await page.evaluate(async()=>{const txt=await (await fetch('src/app-main.js')).text();const m=txt.match(/2:\[(.*?)\],\s*5:\[/s);return m?(m[1].match(/name:/g)||[]).length:0});expect(count).toBe(10);});

test('activity symbols match generated activities, not stale preferences',async({page})=>{
  await page.click('#profileBtn');
  const choices=[['kracht','🏋️'],['duurloop','🏃'],['tempoloop','🏃💨'],['thuis','🏠'],['plyometrisch','🤸'],['wandelen','🚶'],['fietsen','🚴']];
  for(let i=0;i<7;i++)await page.selectOption(`[name=a${i}]`,choices[i][0]);
  await page.click('button[type=submit]');
  const icons=await page.locator('.weekDay .weekIcons span').allTextContents();
  expect(icons.slice(0,7)).toEqual(choices.map(x=>x[1]));
});
test('other sport and rest symbols are correct',async({page})=>{
  await page.click('#profileBtn');await page.selectOption('[name=a0]','rust');await page.selectOption('[name=b0]','anders');await page.click('button[type=submit]');
  await expect(page.locator('.weekDay').first().locator('.weekIcons span')).toHaveText(['🛏️','🏅']);
});

test('week symbols use current profile schedule as single source of truth',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('dayPreferences',JSON.stringify(['kracht','rust','rust','rust','rust','rust','rust']));
    localStorage.setItem('dayPreferences2',JSON.stringify(['','','','','','','']));
  });
  await page.reload();
  await page.evaluate(()=>document.getElementById('supabaseAuth').style.display='none');
  await page.click('#profileBtn');
  await page.selectOption('[name=a0]','kracht');
  await page.selectOption('[name=a1]','duurloop');
  await page.selectOption('[name=a2]','tempoloop');
  await page.selectOption('[name=a3]','thuis');
  await page.selectOption('[name=a4]','plyometrisch');
  await page.selectOption('[name=b4]','anders');
  await page.selectOption('[name=a5]','wandelen');
  await page.selectOption('[name=a6]','fietsen');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  const perDay=await page.locator('.weekDay').evaluateAll(nodes=>nodes.map(n=>[...n.querySelectorAll('.weekIcons span')].map(x=>x.textContent)));
  expect(perDay).toEqual([['🏋️'],['🏃'],['🏃💨'],['🏠'],['🤸','🏅'],['🚶'],['🚴']]);
});

test('week buttons exactly follow Weekplanning selections',async({page})=>{
  await page.click('#profileBtn');
  const schedule=['kracht','duurloop','duurloop','kracht','plyometrisch','duurloop','duurloop'];
  for(let i=0;i<7;i++)await page.selectOption(`[name=a${i}]`,schedule[i]);
  await page.selectOption('[name=b4]','anders');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  const perDay=await page.locator('.weekDay').evaluateAll(nodes=>nodes.map(n=>[...n.querySelectorAll('.weekIcons span')].map(x=>x.textContent)));
  expect(perDay).toEqual([['🏋️'],['🏃'],['🏃'],['🏋️'],['🤸','🏅'],['🏃'],['🏃']]);
});

test('week 1 starts on selected start date and earlier weekdays are empty',async({page})=>{
  await page.click('#profileBtn');
  await page.fill('[name=startDate]','2026-12-02');
  await page.selectOption('[name=a0]','kracht');
  await page.selectOption('[name=a1]','duurloop');
  await page.selectOption('[name=a2]','tempoloop');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  const perDay=await page.locator('.weekDay').evaluateAll(nodes=>nodes.map(n=>[...n.querySelectorAll('.weekIcons span')].map(x=>x.textContent)));
  expect(perDay[0]).toEqual([]);
  expect(perDay[1]).toEqual([]);
  expect(perDay[2]).toEqual(['🏃💨']);
});

test('10 km PR explains why it is requested',async({page})=>{
  await page.click('#profileBtn');
  await page.selectOption('[name=goalType]','time');
  await expect(page.locator('.pg-pr .fieldHelp')).toContainText('tempo’s voor interval- en tempotrainingen');
  await expect(page.locator('.pg-pr .fieldHelp')).toContainText('Laat dit veld leeg');
});

test('pre-start days have no icon, activity, or motivation quote',async({page})=>{
  await page.click('#profileBtn');
  await page.fill('[name=startDate]','2026-12-02');
  await page.selectOption('[name=a0]','kracht');
  await page.selectOption('[name=a1]','duurloop');
  await page.selectOption('[name=a2]','tempoloop');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  await expect(page.locator('.weekDay').nth(0).locator('.weekIcons span')).toHaveCount(0);
  await expect(page.locator('.weekDay').nth(1).locator('.weekIcons span')).toHaveCount(0);
  await page.locator('.weekDay').nth(0).click();
  await expect(page.locator('.dayDetail .motivation')).toHaveCount(0);
  await expect(page.locator('.dayDetail .activity')).toHaveCount(0);
  await expect(page.locator('.dayDetail .noTraining')).toContainText('nog niet gestart');
});

test('strength choices split into leg-core and chest-arm with same symbol',async({page})=>{
  await page.click('#profileBtn');
  await expect(page.locator('[name=a0] option[value=kracht_leg_core]')).toHaveText('Kracht leg-core');
  await expect(page.locator('[name=a0] option[value=kracht_chest_arm]')).toHaveText('Kracht chest-arm');
  await page.selectOption('[name=a0]','kracht_leg_core');
  await page.selectOption('[name=a1]','kracht_chest_arm');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  await expect(page.locator('.weekDay').nth(0).locator('.weekIcons')).toHaveText('🏋️');
  await expect(page.locator('.weekDay').nth(1).locator('.weekIcons')).toHaveText('🏋️');
});

test('strength sessions contain three strength exercises and no plyometrics',async({page})=>{
  await page.click('#profileBtn');await page.selectOption('[name=a0]','kracht_leg_core');await page.check('input[name=regenerateMode][value=all]');await page.click('button[type=submit]');
  await page.locator('.weekDay').nth(0).click();
  await expect(page.locator('.strengthSuggestions .exerciseGuide')).toHaveCount(4);
  await expect(page.locator('.strengthSuggestions')).toContainText('Core');
  await expect(page.locator('.strengthSuggestions')).not.toContainText('Plyometrie');
});

test('chest-arm strength uses chest-arm exercise library',async({page})=>{
  await page.click('#profileBtn');await page.selectOption('[name=a0]','kracht_chest_arm');await page.check('input[name=regenerateMode][value=all]');await page.click('button[type=submit]');
  await page.locator('.weekDay').nth(0).click();
  await expect(page.locator('.strengthSuggestions .exerciseGuide')).toHaveCount(3);
  await expect(page.locator('.strengthSuggestions')).toContainText(/Push-up|Dumbbell chest press|Seated shoulder press|Biceps|Triceps|One-arm/);
});

test('fitness without running hides optional running settings',async({page})=>{
  await page.click('#profileBtn');
  await page.selectOption('[name=goalType]','fitness');
  for(let i=0;i<7;i++){await page.selectOption(`[name=a${i}]`,i%2===0?'wandelen':'rust');await page.selectOption(`[name=b${i}]`,'');}
  await expect(page.locator('.pg-running')).toBeHidden();
  await expect(page.locator('.pg-run-field').first()).toBeHidden();
});

test('adding a run to fitness reveals optional running settings',async({page})=>{
  await page.click('#profileBtn');
  await page.selectOption('[name=goalType]','fitness');
  for(let i=0;i<7;i++){await page.selectOption(`[name=a${i}]`,'wandelen');await page.selectOption(`[name=b${i}]`,'');}
  await page.selectOption('[name=a2]','duurloop');
  await expect(page.locator('.pg-running')).toBeVisible();
  await expect(page.locator('.pg-run-field').first()).toBeVisible();
});

test('home strength option is removed',async({page})=>{
  await page.click('#profileBtn');
  await expect(page.locator('[name=a0] option[value=thuis]')).toHaveCount(0);
  await expect(page.locator('[name=a0] option[value=kracht_leg_core]')).toHaveText('Kracht leg-core');
  await expect(page.locator('[name=a0] option[value=kracht_chest_arm]')).toHaveText('Kracht chest-arm');
});

test('leg-core session varies one core exercise per session',async({page})=>{
  await page.click('#profileBtn');await page.selectOption('[name=a0]','kracht_leg_core');await page.check('input[name=regenerateMode][value=all]');await page.click('button[type=submit]');
  await page.locator('.weekDay').first().click();
  await expect(page.locator('.strengthSuggestions .exerciseGuide')).toHaveCount(4);
  await expect(page.locator('.strengthSuggestions .exerciseType')).toHaveText(['Kracht leg-core','Kracht leg-core','Kracht leg-core','Core']);
});

test('running settings group contains all running baseline fields',async({page})=>{
  await page.click('#profileBtn');
  await page.selectOption('[name=goalType]','time');
  const group=page.locator('.pg-running');
  await expect(group.locator('[name=terrain]')).toBeVisible();
  await expect(group.locator('[name=pr10k]')).toBeVisible();
  await expect(group.locator('[name=currentKm]')).toBeVisible();
  await expect(group.locator('[name=longestKm]')).toBeVisible();
  await expect(group).toContainText('trainingsbelasting');
  await expect(group).toContainText('veilig vertrekpunt');
});

test('profile sections render in logical order',async({page})=>{
  await page.click('#profileBtn');
  const headings=await page.locator('.pg-card h3').allTextContents();
  expect(headings.slice(0,3)).toEqual(['Doelgegevens','Weekplanning','Hardloopinstellingen optioneel']);
});

test('profile fields align as stacked labels, controls and help text',async({page})=>{
  await page.click('#profileBtn');
  await page.selectOption('[name=goalType]','time');
  const time=page.locator('.pg-time');
  const timeLabel=await time.boundingBox();
  const timeInput=await time.locator('input').boundingBox();
  expect(timeInput.x).toBeGreaterThanOrEqual(timeLabel.x-1);
  expect(timeInput.width).toBeLessThanOrEqual(timeLabel.width+1);
  const running=page.locator('.pg-running-grid>.field');
  await expect(running).toHaveCount(4);
  for(let i=0;i<4;i++){
    const field=running.nth(i),control=field.locator('input,select').first();
    const fb=await field.boundingBox(),cb=await control.boundingBox();
    expect(cb.x).toBeGreaterThanOrEqual(fb.x-1);
    expect(cb.width).toBeLessThanOrEqual(fb.width+1);
  }
});

test('start date is required and explains its effect on week 1',async({page})=>{
  await page.click('#profileBtn');
  const start=page.locator('[name=startDate]');
  await expect(start).toHaveAttribute('required','');
  await expect(page.locator('.pg-startdate .requiredBadge')).toHaveText('verplicht');
  await expect(page.locator('.pg-startdate .fieldHelp')).toContainText('Dagen vóór deze datum blijven leeg');
  await start.fill('');
  await page.click('button[type=submit]');
  await expect(page.locator('#pgStatus')).toContainText('Kies eerst een startdatum');
  await expect(page.locator('#pgModal')).toBeVisible();
});

test('duration runs rotate through ten varied suggestions including elevation',async({page})=>{
  await page.click('#profileBtn');
  await page.fill('[name=startDate]','2026-12-07');
  await page.selectOption('[name=goalType]','fitness');
  for(let i=0;i<7;i++){await page.selectOption(`[name=a${i}]`,i===1?'duurloop':'rust');await page.selectOption(`[name=b${i}]`,'');}
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  const suggestions=[];
  for(let week=1;week<=10;week++) suggestions.push(await page.evaluate(w=>RTS40ProfilePlan.plan(w)[1][0],week));
  expect(new Set(suggestions).size).toBe(10);
  expect(suggestions.some(x=>/hoogtemeters/.test(x))).toBeTruthy();
  expect(suggestions.some(x=>/trail|onverhard/.test(x))).toBeTruthy();
  expect(suggestions.some(x=>/progressief/.test(x))).toBeTruthy();
});

test('tempo controls follow tempoloop category on any weekday',async({page})=>{
  await page.click('#profileBtn');
  await page.fill('[name=startDate]','2026-12-07');
  for(let i=0;i<7;i++){await page.selectOption(`[name=a${i}]`,'duurloop');await page.selectOption(`[name=b${i}]`,'');}
  await page.selectOption('[name=a4]','tempoloop');
  await page.check('input[name=regenerateMode][value=all]');
  await page.click('button[type=submit]');
  for(const day of [0,1,2,3,5,6]){await page.locator('.weekDay').nth(day).click();await expect(page.locator('.tempoCoachInfo')).toHaveCount(0);await expect(page.locator('.tempoFeedback')).toHaveCount(0)}
  await page.locator('.weekDay').nth(4).click();
  await expect(page.locator('.tempoCoachInfo')).toContainText('Dit is een tempotraining');
  await expect(page.locator('.alternativeBox')).toBeVisible();
  await expect(page.locator('.tempoFeedback')).toBeVisible();
});

test('tempo feedback is green orange red and controls future difficulty',async({page})=>{
  await page.click('#profileBtn');await page.fill('[name=startDate]','2026-12-07');await page.selectOption('[name=a2]','tempoloop');await page.check('input[name=regenerateMode][value=all]');await page.click('button[type=submit]');
  await page.locator('.weekDay').nth(2).click();
  await expect(page.locator('.tempoRating button')).toHaveText(['✅ Dit was prima te doen','🟠 Hakken over de sloot','🔴 Bij lange na niet gehaald']);
  const base=await page.evaluate(()=>RTS40ProfilePlan.plan(2)[2][0]);
  await page.locator('.tempoRating button[data-status=green]').click();await page.click('text=Resultaat opslaan');
  const harder=await page.evaluate(()=>adjustedTempoLabel(RTS40ProfilePlan.plan(2)[2][0],2));
  expect(harder).not.toBe(base);
});

test('tempo feedback does not directly change progress percentage',async({page})=>{
  await page.click('#profileBtn');await page.fill('[name=startDate]','2026-12-07');await page.selectOption('[name=a2]','tempoloop');await page.check('input[name=regenerateMode][value=all]');await page.click('button[type=submit]');
  await page.locator('.weekDay').nth(2).click();await page.locator('.tempoRating button[data-status=red]').click();await page.click('text=Resultaat opslaan');
  await page.evaluate(()=>localStorage.setItem('act-1-2-0','false'));
  const score=await page.evaluate(()=>weekSuccess(1).rate);
  expect(score).toBe(0);
});
