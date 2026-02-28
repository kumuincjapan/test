import { chromium, Browser, Page } from 'playwright'
import path from 'path'
import fs from 'fs'

export interface ProfileData {
  name: string
  email: string
  company?: string | null
  phone?: string | null
  department?: string | null
  message: string
}

export interface AutomationResult {
  success: boolean
  errorMessage?: string
  screenshotPath?: string
}

// フォームフィールドのセレクタ候補（よくある名前パターン）
const FIELD_PATTERNS = {
  name: [
    'input[name*="name" i]',
    'input[name*="氏名"]',
    'input[name*="お名前"]',
    'input[placeholder*="name" i]',
    'input[placeholder*="氏名"]',
    'input[placeholder*="お名前"]',
    'input[id*="name" i]',
    'input[autocomplete="name"]',
    'input[autocomplete="given-name"]',
  ],
  email: [
    'input[type="email"]',
    'input[name*="email" i]',
    'input[name*="mail" i]',
    'input[placeholder*="email" i]',
    'input[placeholder*="メール"]',
    'input[id*="email" i]',
    'input[autocomplete="email"]',
  ],
  company: [
    'input[name*="company" i]',
    'input[name*="organization" i]',
    'input[name*="corp" i]',
    'input[name*="会社"]',
    'input[name*="企業"]',
    'input[name*="法人"]',
    'input[placeholder*="company" i]',
    'input[placeholder*="会社名"]',
    'input[placeholder*="企業名"]',
    'input[id*="company" i]',
    'input[autocomplete="organization"]',
  ],
  phone: [
    'input[type="tel"]',
    'input[name*="phone" i]',
    'input[name*="tel" i]',
    'input[name*="電話"]',
    'input[placeholder*="phone" i]',
    'input[placeholder*="電話"]',
    'input[placeholder*="tel" i]',
    'input[id*="phone" i]',
    'input[autocomplete="tel"]',
  ],
  department: [
    'input[name*="department" i]',
    'input[name*="division" i]',
    'input[name*="部署"]',
    'input[placeholder*="department" i]',
    'input[placeholder*="部署"]',
    'input[id*="department" i]',
  ],
  message: [
    'textarea[name*="message" i]',
    'textarea[name*="content" i]',
    'textarea[name*="body" i]',
    'textarea[name*="inquiry" i]',
    'textarea[name*="question" i]',
    'textarea[name*="メッセージ"]',
    'textarea[name*="内容"]',
    'textarea[name*="お問い合わせ"]',
    'textarea[placeholder*="message" i]',
    'textarea[placeholder*="メッセージ"]',
    'textarea[placeholder*="お問い合わせ内容"]',
    'textarea[id*="message" i]',
    'textarea',
  ],
}

// 送信ボタンのセレクタ候補
const SUBMIT_BUTTON_PATTERNS = [
  'button[type="submit"]',
  'input[type="submit"]',
  'button:has-text("送信")',
  'button:has-text("確認")',
  'button:has-text("Submit")',
  'button:has-text("Send")',
  '[class*="submit"]',
]

async function findAndFill(
  page: Page,
  patterns: string[],
  value: string
): Promise<boolean> {
  for (const selector of patterns) {
    try {
      const element = page.locator(selector).first()
      const count = await element.count()
      if (count > 0) {
        const isVisible = await element.isVisible()
        const isEnabled = await element.isEnabled()
        if (isVisible && isEnabled) {
          await element.fill(value)
          return true
        }
      }
    } catch {
      // セレクタが見つからない場合は次を試す
    }
  }
  return false
}

export async function submitContactForm(
  url: string,
  profile: ProfileData,
  submissionId: number
): Promise<AutomationResult> {
  let browser: Browser | null = null
  const screenshotsDir = path.join(process.cwd(), 'public', 'screenshots')

  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true })
  }

  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })

    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 },
    })

    const page = await context.newPage()

    // ページ読み込み
    await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: 30000,
    })

    // 各フィールドへの入力を試みる
    await findAndFill(page, FIELD_PATTERNS.name, profile.name)
    await findAndFill(page, FIELD_PATTERNS.email, profile.email)

    if (profile.company) {
      await findAndFill(page, FIELD_PATTERNS.company, profile.company)
    }
    if (profile.phone) {
      await findAndFill(page, FIELD_PATTERNS.phone, profile.phone)
    }
    if (profile.department) {
      await findAndFill(page, FIELD_PATTERNS.department, profile.department)
    }

    await findAndFill(page, FIELD_PATTERNS.message, profile.message)

    // フォーム入力後のスクリーンショット（送信前）
    const screenshotFilename = `submission_${submissionId}_before.png`
    const screenshotPath = path.join(screenshotsDir, screenshotFilename)
    await page.screenshot({ path: screenshotPath, fullPage: true })

    // 送信ボタンをクリック
    let submitted = false
    for (const selector of SUBMIT_BUTTON_PATTERNS) {
      try {
        const button = page.locator(selector).first()
        const count = await button.count()
        if (count > 0) {
          const isVisible = await button.isVisible()
          if (isVisible) {
            await button.click()
            submitted = true
            break
          }
        }
      } catch {
        // 次のセレクタを試す
      }
    }

    if (!submitted) {
      return {
        success: false,
        errorMessage: '送信ボタンが見つかりませんでした',
        screenshotPath: `/screenshots/${screenshotFilename}`,
      }
    }

    // 送信後の待機
    await page.waitForTimeout(3000)

    // 送信後のスクリーンショット
    const afterScreenshotFilename = `submission_${submissionId}_after.png`
    const afterScreenshotPath = path.join(screenshotsDir, afterScreenshotFilename)
    await page.screenshot({ path: afterScreenshotPath, fullPage: true })

    // 成功判定（URLの変化やサンクスページの確認）
    const currentUrl = page.url()
    const pageContent = await page.textContent('body')
    const successKeywords = [
      '送信完了',
      'ありがとう',
      'thank you',
      'Thank You',
      'success',
      'Success',
      'complete',
      '完了',
      'お問い合わせを受け付け',
    ]

    const isSuccess =
      currentUrl !== url ||
      successKeywords.some((keyword) =>
        pageContent?.toLowerCase().includes(keyword.toLowerCase())
      )

    return {
      success: isSuccess,
      screenshotPath: `/screenshots/${afterScreenshotFilename}`,
      errorMessage: isSuccess
        ? undefined
        : '送信は実行されましたが、完了確認ができませんでした',
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : '不明なエラーが発生しました'
    return {
      success: false,
      errorMessage,
    }
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}
