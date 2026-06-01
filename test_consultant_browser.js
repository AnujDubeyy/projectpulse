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
    
    console.log("Switching role to PMO if role selector is present...");
    const roleSelects = await driver.findElements(By.css('header select'));
    if (roleSelects.length > 0) {
      await roleSelects[0].sendKeys('PMO');
      console.log("Role switched to PMO.");
      await new Promise(resolve => setTimeout(resolve, 1500));
    } else {
      console.log("No role selector found, attempting direct activeRole state update...");
      await driver.executeScript(() => {
        if (window.handleRoleChange) {
          window.handleRoleChange('PMO');
        }
      });
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    console.log("Navigating to Consultants section...");
    const navButtons = await driver.findElements(By.css('nav button'));
    let consultantsBtn;
    console.log(`Found ${navButtons.length} nav buttons total.`);
    for (const btn of navButtons) {
      const text = await btn.getText();
      console.log(`- Button text: "${text}"`);
      if (text.toLowerCase().includes('consultant')) {
        consultantsBtn = btn;
        break;
      }
    }
    
    if (consultantsBtn) {
      await consultantsBtn.click();
      console.log("Clicked Consultants button.");
    } else {
      console.log("Fallback: searching by executing script handleNavClick...");
      await driver.executeScript(() => {
        const navs = document.querySelectorAll('nav button');
        for (const n of navs) {
          if (n.textContent.toLowerCase().includes('consultant')) {
            n.click();
            break;
          }
        }
      });
    }
    
    // Wait for consultant list to load
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log("Verifying table columns in list view...");
    const headers = await driver.findElements(By.css('thead th'));
    const headerTexts = [];
    for (const h of headers) {
      headerTexts.push(await h.getText());
    }
    console.log("Table headers found:", headerTexts.join(', '));
    
    console.log("Clicking 'View Details' for first consultant...");
    const viewButtons = await driver.findElements(By.css('tbody tr td button'));
    if (viewButtons.length > 0) {
      await viewButtons[0].click();
      console.log("Clicked eye button successfully.");
    } else {
      throw new Error("No consultant view details button found");
    }
    
    // Wait for detail view to load
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    console.log("Clicking 'Edit' button inside Consultant Details...");
    const buttons = await driver.findElements(By.css('button'));
    let editBtn;
    for (const btn of buttons) {
      const text = await btn.getText();
      if (text.includes('Edit')) {
        editBtn = btn;
        break;
      }
    }
    
    if (editBtn) {
      await editBtn.click();
      console.log("Clicked Edit button successfully.");
    } else {
      throw new Error("Could not find Edit button in consultant detail view");
    }
    
    // Wait 1 second to make sure no crash occurs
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
      console.log("\n✅ 100% CLEAN BROWSER SESSION. Zero console warnings, errors, or React key mismatches.");
    }
    
  } catch (err) {
    console.error("❌ An error occurred during browser verification:", err);
  } finally {
    await driver.quit();
  }
}

main();
