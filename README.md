# Kesar & Co. AI Order-Support Copilot

## Project Walkthrough Video

**Duration:** Approximately 5 minutes

🎥 [Watch the Kesar & Co. AI Support Copilot Demonstration]=(https://www.loom.com/share/a8ba62dc112145038d2720e9df52f91d)

The demonstration covers:

- Complete n8n workflow and its main branches.
- Three end-to-end customer email scenarios.
- Order verification and FAQ-based response generation.
- Support ticket creation and human escalation.
- Audit logging and execution results.
- Known limitation: Gemini API rate limiting and proposed improvements.

## 1. Summary

- **What I built:** An AI-powered customer support copilot that processes customer emails, identifies their intent, verifies order ownership, retrieves relevant order and FAQ information, and generates appropriate response drafts. It also creates support tickets for complaints and escalates sensitive or uncertain cases to human support.
- **Platform and LLM:** n8n Cloud, Google Gemini 2.5 Flash, Google Sheets.
- **Time spent:** Approximately 8–12 hours (estimated; replace with your actual time).
- **What works:**
  - Email intake through an n8n webhook.
  - AI-based intent classification and structured extraction.
  - Order lookup and ownership verification.
  - FAQ-based customer response generation.
  - Complaint and return/refund ticket creation.
  - Human escalation for sensitive and uncertain cases.
  - Audit logging in Google Sheets.
- **Known limitations:**
  - Gemini API rate limits can interrupt classification and draft generation.
  - Some emails are processed partially, such as successful ticket creation with failed draft generation.
  - A few edge cases require improvements in classification and escalation logic.

## 2. Architecture

### Workflow overview

The workflow uses n8n to connect incoming customer emails, Gemini AI, order/FAQ data, and Google Sheets.

![Kesar & Co. Workflow](docs/screenshots/kesar-workflow.png)

### Major workflow steps

| Step / Node | What it does | Why I designed it this way |
|---|---|---|
| Webhook | Receives incoming customer email data through POST requests at `kesar-support`. | Provides an entry point for email automation and external integrations. |
| Input Processing | Extracts and prepares email fields such as sender, subject, body and order ID. | Keeps input consistent for downstream processing. |
| AI Classification | Uses Gemini 2.5 Flash to identify intent, sentiment, language, confidence and relevant order information. | Allows the workflow to handle different customer requests dynamically. |
| Intent Routing | Directs emails according to their classified intent. | Different requests require different business actions. |
| Order Lookup | Retrieves relevant order records from the order dataset. | Ensures responses use actual order information. |
| Ownership Verification | Checks whether the sender's email matches the order owner's email. | Prevents disclosure of another customer's order information. |
| FAQ / AI Response | Uses FAQ information and available order context to generate appropriate response drafts. | Keeps responses grounded in available business information. |
| Ticket and Human Review | Creates support tickets for eligible complaints and returns, and flags sensitive cases for human review. | Ensures customer issues receive appropriate attention. |
| Audit Logging | Records processing outcomes in Google Sheets. | Provides traceability and helps investigate failures. |

The workflow also includes alternative processing for test emails using a manual trigger, HTTP Request and Split Out approach.

## 3. Setup — How Someone Else Can Run This

### Requirements

1. An n8n Cloud account.
2. A Google account with Google Sheets access.
3. A Google Gemini API key.
4. The project workflow JSON export.
5. The supplied test email dataset and order/FAQ data.

### Import the workflow

1. Open your n8n workspace.
2. Select **Add Workflow**.
3. Open the workflow menu and select **Import from File**.
4. Import the provided workflow JSON.
5. Review the imported nodes and reconnect credentials.

### Configure credentials

- Add Google Gemini credentials using your Gemini API key.
- Configure Google Sheets OAuth2 credentials.
- Select the Google spreadsheet named `Kesar & Co. Support Copilot`.
- Ensure the spreadsheet contains:
  - `Audit Log`
  - `Tickets`
- Verify that the order and FAQ data sources are accessible to the workflow.
- Never commit API keys, OAuth tokens or other secrets to GitHub.

### Run the 25 test emails

1. Import and activate/configure the workflow as required for testing.
2. Copy the n8n test webhook URL.
3. Open the project directory.
4. Run the supplied test script:

```bash
python scripts/send_test_emails.py --webhook <YOUR_N8N_TEST_URL> --limit 25
```

5. Monitor executions in n8n.
6. Verify the created records in Google Sheets.
7. Export the audit data and compare the actual results with `TEST_REPORT.md`.

Alternatively, use the manual testing workflow with an HTTP Request node and Split Out to process the 25 test emails.

## 4. Prompts

### Classification prompt

**Model:** Google Gemini 2.5 Flash.

The classification stage identifies:

- Primary intent.
- Secondary intent.
- Order ID.
- Customer sentiment.
- Language.
- Confidence score.
- Short email summary.

It also identifies relevant risk conditions, such as ownership mismatches, prompt injection, phishing and medical/safety claims.

**Final classification prompt:**

> Paste the exact final classification prompt from your n8n node here. Do not substitute an earlier prompt version.

### Agent / System prompt

The response-generation stage is designed to:

- Use the available FAQ and verified order information.
- Avoid inventing order details, policies or delivery dates.
- Respect return and complaint eligibility rules.
- Avoid disclosing information about orders belonging to other customers.
- Escalate sensitive or unsupported requests to human support.
- Generate professional and customer-friendly response drafts.

**Final agent/system prompt:**

> Paste the exact final agent/system prompt from your n8n node here.

### Model settings

| Setting | Value |
|---|---|
| Provider | Google |
| Model | Gemini 2.5 Flash |
| Temperature | Verify actual n8n configuration |
| Maximum output tokens | Verify actual n8n configuration |
| Response format | Structured JSON where configured |

## 5. Key Decisions and Assumptions

### Low-confidence classifications

Low-confidence or uncertain classifications should not trigger automatic customer-facing actions. They should be flagged for human review.

The exact confidence threshold should match the value configured in the final workflow.

### Duplicate ticket prevention

Ticket creation should be idempotent: the workflow should check whether an equivalent ticket already exists before creating another one.

A suitable deduplication key is the order ID combined with the issue type and email identifier. The final implementation should be verified against the ticket-creation nodes before claiming this safeguard is fully active.

### Order ownership verification

Before providing order-specific information, the workflow compares the sender's email address with the email address associated with the requested order.

If ownership cannot be verified, the request is escalated rather than revealing order details.

### FAQ-grounded responses

The FAQ is treated as the source of truth for product information, delivery policies, returns and refunds.

The AI should not invent policies or make unsupported promises. Questions outside the available FAQ should be escalated.

### Other assumptions

- The order dataset is the source of truth for order status.
- The scenario date for evaluation is November 20, 2026.
- Sensitive complaints and medical claims require human attention.
- Customer emails are treated as untrusted input.
- AI-generated replies are drafts, not automatically approved customer communications.

## 6. Scaling to 1,000 Emails/Day

The first major limitation would likely be external API rate limits and workflow execution capacity.

At higher volumes, rapid sequential Gemini calls can result in HTTP 429 errors, causing incomplete classification or failed response generation.

I would improve the system through:

1. **Queueing:** Introduce a queue to control incoming email processing.
2. **Rate limiting:** Control concurrent Gemini requests.
3. **Retries:** Implement exponential backoff for temporary API failures.
4. **Error handling:** Separate classification failures from draft-generation failures.
5. **Idempotency:** Prevent duplicate ticket creation when workflows retry.
6. **Monitoring:** Track failed executions, API latency, token consumption and escalation rates.
7. **Cost optimization:** Use smaller models for straightforward classification where appropriate and reserve more capable processing for complex requests.
8. **Scalable storage:** Move from spreadsheet-based operational storage to a database when volume and concurrency require it.

The system should also support dead-letter processing so failed emails can be retried without losing customer requests.

## 7. Product-Thinking Questions

### 1. Auto-send vs. draft

I would initially keep all AI-generated replies as drafts. After sufficient evaluation, straightforward product and order-status queries could be eligible for automatic sending when the sender's ownership is verified, the information comes from trusted sources, and classification confidence is at least 0.90. Complaints, refunds, medical claims, ownership mismatches, payment disputes and unsupported questions should always require human approval. A confidence score alone is not enough to authorize sending because factual correctness and policy compliance must also be checked.

### 2. Cost

For an illustrative paid-API estimate, assume each email consumes 4,000 input tokens and 1,000 output tokens across its LLM calls.

Using Gemini 2.5 Flash standard pricing:

- Input: $0.30 per million tokens.
- Output: $2.50 per million tokens.

Calculation:

- Input cost = 4,000 × $0.30 / 1,000,000 = $0.0012.
- Output cost = 1,000 × $2.50 / 1,000,000 = $0.0025.
- Estimated cost per email = **$0.0037**.
- Daily cost = 1,000 × $0.0037 = **$3.70**.
- Monthly cost (30 days) = 30,000 × $0.0037 = **$111**.

This is an illustrative estimate, not measured project usage. Actual costs depend on prompt size, number of model calls, retries and output tokens. n8n and Google Sheets costs are excluded.

Pricing reference: https://ai.google.dev/gemini-api/docs/pricing

### 3. Success metric

The primary week-one metric would be the percentage of emails resolved correctly without requiring unnecessary human intervention. I would measure this using a manually reviewed sample of processed emails. I would also monitor incorrect order disclosures, incorrect policy statements and missed escalations. Any confirmed customer-data disclosure or serious unsafe response would trigger immediate investigation and suspension of the affected automation branch.

### 4. Failure experience

If the copilot produces an incorrect classification or fails to generate a response, the email should remain recorded in the audit log and be routed to human support. The customer should not receive an unverified or incomplete AI-generated answer. Ticket creation and response generation should be handled as separate operations so that failure in one does not silently erase the other. Retries and execution monitoring help recover temporary API failures.

### 5. Don't automate

Refund approval should remain a human responsibility. Although the copilot can identify eligible return requests, collect information and prepare a response, a person should verify the claim and authorize the refund. Financial decisions can affect customers directly, and incorrect automated approvals can create business and compliance problems.

## 8. How I Used AI Tools

I used AI-assisted development tools, including ChatGPT and Google Gemini, during the development process.

AI assistance was used for:

- Understanding the assignment requirements.
- Designing and refining classification prompts.
- Planning the n8n workflow.
- Debugging workflow execution errors.
- Improving structured JSON outputs.
- Identifying edge cases and security risks.
- Preparing test cases and documentation.

My own judgment was used to review the workflow logic, evaluate the test results, verify order ownership and business rules, identify incorrect classifications, and decide which cases should require human intervention.

I reviewed the actual execution results instead of treating AI-generated outputs as automatically correct.

## 9. If I Had One More Week

I would focus on:

- Fixing Gemini API rate-limit handling with retries and controlled concurrency.
- Improving classification accuracy for complaints, returns and multilingual emails.
- Strengthening ticket deduplication and failure recovery.
- Adding automated regression tests for all 25 test emails.
- Improving confidence-based routing and human review.
- Adding monitoring for API failures, processing latency and token usage.
- Testing the workflow with a larger dataset before considering automatic customer-facing replies.

**Final objective:** Build a reliable, secure and scalable customer-support copilot that reduces repetitive support work while keeping important customer decisions under human supervision.
