export type EmailAddress = string;

export interface MailMessage {
  to: EmailAddress[];
  subject: string;
  text?: string;
  html?: string;
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  replyTo?: EmailAddress;
  headers?: Record<string, string>;
}

export interface MailTemplate {
  id: string;
  subject: string;
  text?: string;
  html?: string;
}

export interface RenderContext {
  [key: string]: unknown;
}

export interface MailTransportResult {
  id: string;
  accepted: EmailAddress[];
  rejected: EmailAddress[];
  message?: MailMessage;
}

export interface MailTransport {
  send(message: MailMessage): Promise<MailTransportResult>;
}

export interface MailRenderOptions {
  strict?: boolean; // si true, toutes les variables manquantes font échouer le rendu
}
