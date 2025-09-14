import { IdGenerator } from '../utils/id-generator';
import {
  MailMessage,
  MailTemplate,
  RenderContext,
  MailTransport,
  MailTransportResult,
  MailRenderOptions,
  EmailAddress,
} from '../interfaces/mail.interface';

function isEmail(value: string): boolean {
  // Simple validation suffit pour une lib générique (RFC exhaustive non nécessaire)
  return /.+@.+\..+/.test(value);
}

export class InMemoryMailTransport implements MailTransport {
  public sent: MailMessage[] = [];
  async send(message: MailMessage): Promise<MailTransportResult> {
    this.sent.push(message);
    return {
      id: IdGenerator.generate(),
      accepted: message.to,
      rejected: [],
      message,
    };
  }
}

export class ConsoleMailTransport implements MailTransport {
  async send(message: MailMessage): Promise<MailTransportResult> {
    // eslint-disable-next-line no-console
    console.log('[MAIL]', JSON.stringify(message, null, 2));
    return {
      id: IdGenerator.generate(),
      accepted: message.to,
      rejected: [],
      message,
    };
  }
}

export class MailManager {
  private transport: MailTransport;
  private templates: Map<string, MailTemplate> = new Map();

  constructor(transport: MailTransport = new InMemoryMailTransport()) {
    this.transport = transport;
  }

  setTransport(transport: MailTransport) {
    this.transport = transport;
  }

  registerTemplate(tpl: MailTemplate) {
    if (!tpl.id) throw new Error('Template id requis');
    if (!tpl.subject) throw new Error('Template subject requis');
    if (!tpl.text && !tpl.html) throw new Error('Template text ou html requis');
    this.templates.set(tpl.id, tpl);
  }

  getTemplate(id: string): MailTemplate | undefined {
    return this.templates.get(id);
  }

  async send(message: MailMessage): Promise<MailTransportResult> {
    this.validateMessage(message);
    return this.transport.send(message);
  }

  async sendTemplate(id: string, ctx: RenderContext, opts: MailRenderOptions & { to: EmailAddress[]; cc?: EmailAddress[]; bcc?: EmailAddress[]; replyTo?: EmailAddress; headers?: Record<string, string> } ): Promise<MailTransportResult> {
    const tpl = this.templates.get(id);
    if (!tpl) throw new Error(`Template ${id} introuvable`);
    const subject = this.renderText(tpl.subject, ctx, opts.strict);
    const text = tpl.text ? this.renderText(tpl.text, ctx, opts.strict) : undefined;
    const html = tpl.html ? this.renderText(tpl.html, ctx, opts.strict) : undefined;

    return this.send({
      to: opts.to,
      cc: opts.cc,
      bcc: opts.bcc,
      replyTo: opts.replyTo,
      headers: opts.headers,
      subject,
      text,
      html,
    });
  }

  private renderText(template: string, ctx: RenderContext, strict = false): string {
    // Remplacement naïf {{key}} -> valeur
    return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_m, key) => {
      const value = this.lookup(ctx, key);
      if (value === undefined || value === null) {
        if (strict) throw new Error(`Variable de template manquante: ${key}`);
        return '';
      }
      return String(value);
    });
  }

  private lookup(obj: any, path: string): unknown {
    return path.split('.').reduce((acc, k) => (acc && typeof acc === 'object' ? acc[k] : undefined), obj);
  }

  private validateMessage(msg: MailMessage) {
    if (!msg.to || msg.to.length === 0) throw new Error('Destinataires (to) requis');
    if (!msg.subject) throw new Error('Sujet (subject) requis');
    if (!msg.text && !msg.html) throw new Error('Corps requis: text ou html');

    const all = [
      ...msg.to,
      ...(msg.cc || []),
      ...(msg.bcc || []),
      msg.replyTo ? [msg.replyTo] : [],
    ].flat() as string[];
    for (const addr of all) {
      if (addr && !isEmail(addr)) throw new Error(`Adresse email invalide: ${addr}`);
    }
  }
}
