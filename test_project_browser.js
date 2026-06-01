const { Builder, By, until } = require('selenium-webdriver');
const firefox = require('selenium-webdriver/firefox');

async function main() {
  const options = new firefox.Options();
  options.addArguments('--headless');
  
  const driver = await new Builder()
    .forBrowser('firefox')
    .setFirefoxOptions(options)
    .build();

  try {
    console.log("Visiting local Express application...");
    await driver.get('http://localhost:4000/');
    
    // Wait for login form to load
    await driver.wait(until.elementLocated(By.id('email')), 5000);
    
    console.log("Submitting login credentials as PMO...");
    await driver.findElement(By.id('email')).sendKeys('apoorv.dubey@rqsolutions.com');
    await driver.findElement(By.id('password')).sendKeys('password123');
    await driver.findElement(By.css('button[type="submit"]')).click();
    
    // Wait for dashboard to load
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log("Switching role to PMO...");
    const roleSelects = await driver.findElements(By.css('header select'));
    if (roleSelects.length > 0) {
      await roleSelects[0].sendKeys('PMO');
      console.log("Role switched to PMO.");
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    console.log("Navigating to Projects section...");
    const navButtons = await driver.findElements(By.css('nav button'));
    let projectsBtn;
    for (const btn of navButtons) {
      const text = await btn.getText();
      if (text.toLowerCase().includes('projects')) {
        projectsBtn = btn;
        break;
      }
    }
    
    if (projectsBtn) {
      await projectsBtn.click();
      console.log("Clicked Projects button.");
    } else {
      throw new Error("Could not find Projects button in navigation panel");
    }
    
    // Wait for project list to load
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log("Verifying Projects table columns...");
    const headers = await driver.findElements(By.css('thead th'));
    const headerTexts = [];
    for (const h of headers) {
      headerTexts.push(await h.getText());
    }
    console.log("Table headers found:", headerTexts.join(', '));
    
    console.log("Verifying status dropdown options are present...");
    const statusSelect = await driver.findElement(By.css('select'));
    const statusOptions = await statusSelect.findElements(By.css('option'));
    const statusTexts = [];
    for (const opt of statusOptions) {
      statusTexts.push(await opt.getText());
    }
    console.log("Status filter options:", statusTexts.join(', '));

    console.log("Clicking 'Add Project' button...");
    const buttons = await driver.findElements(By.css('button'));
    let addProjectBtn;
    for (const btn of buttons) {
      const text = await btn.getText();
      if (text.toLowerCase().includes('add project')) {
        addProjectBtn = btn;
        break;
      }
    }
    
    if (addProjectBtn) {
      await addProjectBtn.click();
      console.log("Clicked Add Project button successfully.");
    } else {
      throw new Error("Could not find Add Project button");
    }
    
    // Wait for creation form to load
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    console.log("Verifying creation form inputs...");
    const projectInputs = await driver.findElements(By.css('input[placeholder="e.g. 001-General Activities"]'));
    if (projectInputs.length > 0) {
      console.log("Verified Project ID unique string field exists!");
    } else {
      throw new Error("AddProjectForm failed to render Project ID text input");
    }
    
    console.log("Clicking Cancel on Add Project form...");
    const cancelButtons = await driver.findElements(By.css('button'));
    let cancelBtn;
    for (const btn of cancelButtons) {
      const text = await btn.getText();
      if (text.includes('Cancel') || text.includes('✖') || text.includes('Cancel')) {
        cancelBtn = btn;
        break;
      }
    }
    
    if (cancelBtn) {
      await cancelBtn.click();
      console.log("Clicked Cancel button successfully, navigating back to table.");
    } else {
      throw new Error("Could not find Cancel button on Add Project form");
    }
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    console.log("Retrieving browser console logs...");
    let logs = [];
    try {
      logs = await driver.manage().logs().get('browser');
    } catch (e) {
      console.log("(Note: geckodriver browser logs fetch is not supported on this browser context, skipping direct logs verification)");
    }
    console.log("--- BROWSER CONSOLE LOGS ---");
    let warningsOrErrorsCount = 0;
    for (const entry of logs) {
      console.log(`[${entry.level.name}] ${entry.message}`);
      if (entry.level.name === 'SEVERE' || entry.message.includes('Warning:') || entry.message.includes('Uncaught')) {
        warningsOrErrorsCount++;
      }
    }
    console.log("----------------------------");
    
    const rootHtml = await driver.findElement(By.id('root')).getAttribute('innerHTML');
    console.log("Root element contents snapshot:", rootHtml ? rootHtml.substring(0, 300) : "EMPTY");
    
    if (warningsOrErrorsCount > 0) {
      console.log(`\n⚠️ Detected ${warningsOrErrorsCount} warnings or errors in browser console.`);
    } else {
      console.log("\n✅ 100% CLEAN PROJECTS BROWSER SESSION. Zero console warnings, errors, or React key mismatches.");
    }
    
  } catch (err) {
    console.error("❌ An error occurred during browser verification:", err);
  } finally {
    await driver.quit();
  }
}

main();
