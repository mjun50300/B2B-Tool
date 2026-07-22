import os
import sys
import time
import subprocess
from playwright.sync_api import sync_playwright, expect

def main():
    print("Starting background Node.js Express server...")
    # Clean port 3000 if in use
    subprocess.run("kill $(lsof -t -i :3000) 2>/dev/null || true", shell=True)

    # Start server
    server_process = subprocess.Popen(
        ["node", "server.js"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )

    # Wait for server to start
    time.sleep(3)

    print("Initializing Playwright and running E2E visual checks...")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Set large viewport for desktop dashboard look
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        try:
            # 1. Navigate to the platform
            print("Navigating to PulseFlow B2B platform...")
            page.goto("http://localhost:3000")

            # Check Title
            expect(page).to_have_title(
                "PulseFlow | B2B Corporate Wellness CRM & Sales Enablement Platform"
            )

            # 2. Add a manual B2B Corporate Lead
            print("Creating a new B2B Lead manually...")
            page.fill("#form-company", "Initech Corporation")
            page.select_option("#form-industry", "Tech")
            page.fill("#form-size", "1500")
            page.fill("#form-location", "Dallas, TX")
            page.fill("#form-contactName", "Bill Lumbergh")
            page.fill("#form-contactTitle", "VP of HR & Benefits")
            page.fill("#form-email", "b.lumbergh@initech.com")
            page.fill("#form-phone", "214-555-8291")
            page.fill("#form-notes", "Needs massive employee engagement support and ergonomics audits.")
            page.select_option("#form-status", "Lead Detected")
            page.select_option("#form-fit", "High")

            # Submit form
            page.click("button[type='submit']")
            time.sleep(1)

            # 3. Search and Import using Mock AI Prospect Finder
            print("Switching to Mock AI Prospect Finder...")
            page.click("#nav-prospector")
            time.sleep(0.5)

            # Fill search criteria and search for Tech/Large/SF which has Vektor CyberSec
            page.select_option("#search-industry", "Tech")
            page.select_option("#search-size", "Large")
            page.fill("#search-location", "San Francisco")
            page.click("button:has-text('Scrape HR Decision Makers')")
            time.sleep(1)

            # Import a matched lead
            print("Importing a matched prospect from Mock AI results...")
            page.click("button:has-text('Import Lead to CRM')")
            time.sleep(1)

            # 4. Use B2B Email Sequencer
            print("Switching to B2B Email Sequencer...")
            page.click("#nav-emails")
            time.sleep(0.5)

            # Select first template
            page.click("input[value='roi']")
            time.sleep(0.5)

            # Simulate Send & Log
            print("Simulating pitch email send...")
            page.on("dialog", lambda dialog: dialog.accept()) # accept alert popups automatically
            page.click("button:has-text('Simulate Send & Log')")
            time.sleep(1)

            # 5. Review Cold Call Scripts
            print("Navigating to Cold Call Scripts...")
            page.click("#nav-scripts")
            time.sleep(0.5)

            # Open interactive objection handling
            page.click("button:has-text('\"We already have an Employee Assistance Program (EAP) in place.\"')")
            time.sleep(0.5)

            # 6. Open Wellness ROI Calculator
            print("Navigating to ROI Calculator...")
            page.click("#nav-calculator")
            time.sleep(0.5)

            # Check calculator output
            page.fill("#calc-emp-count", "2500")
            page.fill("#calc-avg-salary", "95000")
            time.sleep(0.5)

            # Take a high resolution screenshot of the stunning ROI Calculator results
            print("Capturing platform screenshot...")
            os.makedirs("/home/jules/verification", exist_ok=True)
            page.screenshot(path="/home/jules/verification/verification.png", full_page=False)
            print("Screenshot saved to /home/jules/verification/verification.png")

        finally:
            browser.close()
            # Stop Node background server
            print("Stopping Node.js background server...")
            server_process.terminate()
            server_process.wait()
            print("E2E Verification script finished.")

if __name__ == "__main__":
    main()
