def complete_setup(page, reception=False):
    page.get_by_label("Doctor or clinic name").fill("Sunrise Family Clinic")
    page.get_by_text("Continue",exact=True).click()
    page.locator(".roleChoice").nth(1 if reception else 0).click()
    page.get_by_label("Doctor or clinic email").fill("test@example.com")
    page.locator('.setupButtons .primary').click()
    page.locator(".identity").wait_for()
