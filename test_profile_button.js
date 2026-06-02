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

    console.log("Navigating to My Profile section...");
    const navButtons = await driver.findElements(By.css('nav button'));
    let profileBtn;
    for (const btn of navButtons) {
      const text = await btn.getText();
      if (text.toLowerCase().includes('my profile')) {
        profileBtn = btn;
        break;
      }
    }
    
    if (profileBtn) {
      await profileBtn.click();
      console.log("Clicked My Profile button.");
    } else {
      throw new Error("Could not find My Profile navigation button");
    }
    
    // Wait for profile view to load (up to 5 seconds for any form to appear)
    console.log("Waiting for form inside My Profile view...");
    await driver.wait(until.elementLocated(By.css('form')), 5000);
    
    console.log("Locating and clicking 'Edit' button in My Profile...");
    // Find all buttons
    const buttons = await driver.findElements(By.css('button'));
    let editBtn;
    for (const btn of buttons) {
      const text = await btn.getText();
      console.log(`Found button: "${text}"`);
      if (text.toLowerCase().includes('edit')) {
        editBtn = btn;
        break;
      }
    }
    
    if (editBtn) {
      await editBtn.click();
      console.log("Clicked Edit button successfully.");
    } else {
      throw new Error("Could not find Edit button in Profile view");
    }
    
    // Wait 1.5 seconds to see if toast / error pops up
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    console.log("Checking if Toast notification with error is visible...");
    const toasts = await driver.findElements(By.css('.toast, [role="alert"], div'));
    let foundErrorText = false;
    for (const t of toasts) {
      try {
        const text = await t.getText();
        if (text.includes('User is not associated with a consultant profile') || text.includes('not associated with')) {
          console.log(`❌ ERROR TOAST FOUND: "${text}"`);
          foundErrorText = true;
        }
      } catch (e) {
        // Ignored
      }
    }
    
    if (!foundErrorText) {
      console.log("✅ No error toast with 'not associated with a consultant profile' was detected immediately after clicking Edit.");
    }
    
  } catch (err) {
    console.error("❌ Test failed:", err);
  } finally {
    await driver.quit();
  }
}

main();
