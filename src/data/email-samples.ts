export type EmailSeverity = "low" | "medium" | "high" | "critical";
export type EmailStatus = "open" | "investigating" | "quarantined" | "closed";

export interface EmailInsight {
  id: string;
  subject: string;
  sender: string;
  senderDomain: string;
  receivedAt: string;
  severity: EmailSeverity;
  riskScore: number;
  status: EmailStatus;
  classification: "phishing" | "spam" | "malware" | "exfiltration" | "unknown";
  attachments: string[];
  tags: string[];
  actionTaken: string;
  flaggedBy: string;
  summary: string;
  matchingRules: string[];
  anomalies: string[];
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  type: "alert" | "investigation" | "mitigation" | "intel";
  title: string;
  description: string;
  relatedEmails: string[];
  owner: string;
  status: "queued" | "in_progress" | "completed";
}

export interface DetectionRule {
  id: string;
  name: string;
  description: string;
  lastTriggered: string;
  severity: EmailSeverity;
  matchCount7d: number;
  precision: number;
  owner: string;
}

export const EMAILS: EmailInsight[] = [
  {
    id: "eml-001",
    subject: "Action Required: Payroll Update",
    sender: "Payroll Support <support@payroll-hr.systems>",
    senderDomain: "payroll-hr.systems",
    receivedAt: "2024-06-21T09:14:00Z",
    severity: "critical",
    riskScore: 96,
    status: "quarantined",
    classification: "phishing",
    attachments: ["Payroll_Update.xlsm"],
    tags: ["credential-harvest", "m365"],
    actionTaken: "Quarantined and reported to SOC",
    flaggedBy: "ML Phishing Model v4.8",
    summary:
      "Spoofed payroll portal requesting credential verification. Link resolves to newly registered domain that hosts a phishing kit mimicking Microsoft Entra login.",
    matchingRules: [
      "Domain Newly Registered < 24h",
      "Lookalike Domain: payroll-hr.systems",
      "Attachment Contains Obfuscated Macros",
    ],
    anomalies: [
      "Mismatch between display name and sender MX records",
      "GeoIP shows origin from high-risk ASN in Eastern Europe",
    ],
  },
  {
    id: "eml-002",
    subject: "Invoice #18721",
    sender: "AP Team <billing@contososhipping.co>",
    senderDomain: "contososhipping.co",
    receivedAt: "2024-06-21T07:52:00Z",
    severity: "high",
    riskScore: 88,
    status: "investigating",
    classification: "malware",
    attachments: ["Invoice18721.pdf"],
    tags: ["vendor-spoof", "payload"],
    actionTaken: "User notified, attachments blocked pending analysis",
    flaggedBy: "Attachment Sandboxing Layer",
    summary:
      "Suspicious vendor invoice with macro-enabled PDF. Hash matches known IcedID loader observed in recent malspam campaign.",
    matchingRules: [
      "Attachment Hash hit on Threat Intel Feed",
      "Sender Domain Levenshtein distance 1 from legitimate vendor",
    ],
    anomalies: [
      "Outbound beacon detected during sandbox analysis",
      "Email originated from TOR exit node",
    ],
  },
  {
    id: "eml-003",
    subject: "Security Alert: MFA Push Flood",
    sender: "Security Operations <alerts@securemail.microsoft.com>",
    senderDomain: "securemail.microsoft.com",
    receivedAt: "2024-06-21T06:15:00Z",
    severity: "medium",
    riskScore: 64,
    status: "open",
    classification: "exfiltration",
    attachments: [],
    tags: ["mfa-fatigue", "vip-user"],
    actionTaken: "Escalated to IAM team for follow-up",
    flaggedBy: "User reported via Outlook add-in",
    summary:
      "VIP executive reported receiving 20 MFA push notifications within 3 minutes. Potential adversary-in-the-middle phishing attempt against corporate SSO.",
    matchingRules: [
      "User Report Tag: VIP",
      "Authentication anomalies detected in Entra ID logs",
    ],
    anomalies: [
      "Spike in failed logins from Lagos, Nigeria",
      "Simultaneous logins from impossible travel locations",
    ],
  },
  {
    id: "eml-004",
    subject: "Password Expiration Notice",
    sender: "IT Helpdesk <helpdesk@corp-it.support>",
    senderDomain: "corp-it.support",
    receivedAt: "2024-06-20T19:40:00Z",
    severity: "high",
    riskScore: 83,
    status: "quarantined",
    classification: "phishing",
    attachments: [],
    tags: ["credential-harvest", "lookalike-domain"],
    actionTaken: "Quarantined, link takedown requested",
    flaggedBy: "Brand Monitoring Integration",
    summary:
      "Campaign imitating internal helpdesk. Embedded link points to fake Single Sign-On portal hosted on compromised WordPress instance.",
    matchingRules: [
      "Brand Spoofing Keyword Match",
      "Link hosts suspicious JavaScript obfuscation layers",
    ],
    anomalies: [
      "Observed in multiple inboxes in last 2 hours",
      "DKIM signature missing, SPF hard fail",
    ],
  },
  {
    id: "eml-005",
    subject: "Wire Transfer Confirmation Needed",
    sender: "CFO Office <finance@global-holdings.group>",
    senderDomain: "global-holdings.group",
    receivedAt: "2024-06-20T17:05:00Z",
    severity: "critical",
    riskScore: 92,
    status: "investigating",
    classification: "phishing",
    attachments: [],
    tags: ["bec", "executive-impersonation"],
    actionTaken: "Finance controllers alerted, email quarantined",
    flaggedBy: "BEC Behavioral Model",
    summary:
      "Business Email Compromise attempt instructing urgent transfer to offshore account. Writing style deviates from known CFO communications.",
    matchingRules: [
      "Impersonation of internal executive detected",
      "Payment instructions to unrecognized beneficiary",
    ],
    anomalies: [
      "Reply-to domain differs from from domain",
      "Email sent outside executive's typical working hours",
    ],
  },
  {
    id: "eml-006",
    subject: "Quarterly Compliance Training Reminder",
    sender: "Compliance <training@corp-secure.com>",
    senderDomain: "corp-secure.com",
    receivedAt: "2024-06-19T14:20:00Z",
    severity: "low",
    riskScore: 22,
    status: "closed",
    classification: "spam",
    attachments: [],
    tags: ["bulk"],
    actionTaken: "Marked as marketing; user auto-allow listed",
    flaggedBy: "Heuristic Spam Filter",
    summary:
      "Bulk marketing-style email that matched spam heuristics. Verified as legitimate after user confirmation.",
    matchingRules: ["High ratio of links to text", "Generic marketing copy"],
    anomalies: ["Pattern matched historical benign campaign"],
  },
  {
    id: "eml-007",
    subject: "Encrypted Fax Delivery",
    sender: "SecureFax <noreply@secure-faxmail.net>",
    senderDomain: "secure-faxmail.net",
    receivedAt: "2024-06-19T08:45:00Z",
    severity: "medium",
    riskScore: 58,
    status: "open",
    classification: "malware",
    attachments: ["fax_document.img"],
    tags: ["payload", "sandbox-pending"],
    actionTaken: "Sandbox analysis pending completion",
    flaggedBy: "Attachment Heuristics Engine",
    summary:
      "Binary IMG attachment disguised as secure fax. Similar payloads delivered infostealer in prior incidents.",
    matchingRules: [
      "Attachment extension mismatch with MIME type",
      "URL reputation score below acceptable threshold",
    ],
    anomalies: [
      "SMTP relay from residential IP space",
      "Attachment entropy above normal threshold",
    ],
  },
  {
    id: "eml-008",
    subject: "Project Phoenix Document Share",
    sender: "SharePoint <sharepoint@corp-portal.net>",
    senderDomain: "corp-portal.net",
    receivedAt: "2024-06-18T21:10:00Z",
    severity: "high",
    riskScore: 79,
    status: "quarantined",
    classification: "phishing",
    attachments: [],
    tags: ["oauth-consent", "vip-user"],
    actionTaken: "OAuth consent revoked; user passwords reset",
    flaggedBy: "OAuth Risk Engine",
    summary:
      "Consent phishing attempt requesting full mailbox access. App ID matches known malicious application ID flagged by Microsoft Defender.",
    matchingRules: [
      "Malicious OAuth app ID intelligence hit",
      "Scopes exceed typical SharePoint needs",
    ],
    anomalies: [
      "Phishing link hosted on compromised academic domain",
      "Multiple attempts targeting same project team",
    ],
  },
];

export const TIMELINE: TimelineEvent[] = [
  {
    id: "evt-001",
    timestamp: "2024-06-21T10:05:00Z",
    type: "mitigation",
    title: "Payroll credential phishing containment",
    description:
      "Blocked outbound connections to phishing kit infrastructure. Initiated password reset workflow for affected accounts.",
    relatedEmails: ["eml-001"],
    owner: "SOC Tier 2",
    status: "completed",
  },
  {
    id: "evt-002",
    timestamp: "2024-06-21T08:12:00Z",
    type: "investigation",
    title: "Vendor invoice malware triage",
    description:
      "Malware reversing in progress to confirm payload lineage and identify command and control infrastructure.",
    relatedEmails: ["eml-002", "eml-007"],
    owner: "Malware Analysis",
    status: "in_progress",
  },
  {
    id: "evt-003",
    timestamp: "2024-06-20T20:15:00Z",
    type: "alert",
    title: "Helpdesk spoofing campaign surge",
    description:
      "Volume of spoofed helpdesk messages increased 240% in last 6 hours. Automated takedown requests dispatched.",
    relatedEmails: ["eml-004"],
    owner: "Threat Intel",
    status: "in_progress",
  },
  {
    id: "evt-004",
    timestamp: "2024-06-20T18:45:00Z",
    type: "intel",
    title: "BEC cluster linked to FIN7",
    description:
      "Threat intel correlated BEC attempt to FIN7 infrastructure. Shared observables with industry ISAC.",
    relatedEmails: ["eml-005"],
    owner: "Threat Intelligence",
    status: "completed",
  },
  {
    id: "evt-005",
    timestamp: "2024-06-19T09:20:00Z",
    type: "alert",
    title: "Secure fax payload wave detected",
    description:
      "Pattern match found 11 organizations reporting similar IMG payloads delivering Vidar stealer.",
    relatedEmails: ["eml-007"],
    owner: "Threat Intel",
    status: "queued",
  },
];

export const DETECTION_RULES: DetectionRule[] = [
  {
    id: "rule-001",
    name: "New Domain + Urgent Wire Transfer",
    description:
      "Flags emails requesting immediate payment changes when the sender domain is less than 7 days old.",
    lastTriggered: "2024-06-21T17:05:00Z",
    severity: "critical",
    matchCount7d: 8,
    precision: 0.91,
    owner: "BEC Squad",
  },
  {
    id: "rule-002",
    name: "OAuth Consent with Mailbox Scope",
    description:
      "Surface OAuth consent requests granting mailbox access from non-approved app IDs.",
    lastTriggered: "2024-06-20T21:55:00Z",
    severity: "high",
    matchCount7d: 5,
    precision: 0.87,
    owner: "IAM Engineering",
  },
  {
    id: "rule-003",
    name: "Attachment Sandbox High Entropy",
    description:
      "Quarantine attachments where sandbox detonation shows entropy > 6.5 and unusual API calls.",
    lastTriggered: "2024-06-21T08:12:00Z",
    severity: "high",
    matchCount7d: 14,
    precision: 0.78,
    owner: "Malware Lab",
  },
  {
    id: "rule-004",
    name: "VIP MFA Fatigue",
    description:
      "Escalate rapid multi-factor push notifications to SOC for VIP accounts.",
    lastTriggered: "2024-06-21T06:16:00Z",
    severity: "medium",
    matchCount7d: 3,
    precision: 0.95,
    owner: "SOC Tier 1",
  },
];
