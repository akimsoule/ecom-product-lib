import { describe, it, expect, beforeEach } from 'vitest';
import { MailManager, InMemoryMailTransport, ConsoleMailTransport } from '../../src/managers/mail.manager';

describe('MailManager', () => {
  let manager: MailManager;
  let transport: InMemoryMailTransport;

  beforeEach(() => {
    transport = new InMemoryMailTransport();
    manager = new MailManager(transport);
  });

  it('envoie un email texte simple', async () => {
    const res = await manager.send({ to: ['a@b.com'], subject: 'Hello', text: 'World' });
    expect(res.accepted).toEqual(['a@b.com']);
    expect(transport.sent).toHaveLength(1);
    expect(transport.sent[0].text).toBe('World');
  });

  it('valide les adresses et champs requis', async () => {
    await expect(manager.send({ to: [], subject: 's', text: 't' })).rejects.toThrow('Destinataires (to) requis');
    await expect(manager.send({ to: ['a@b.com'], subject: '', text: 't' } as any)).rejects.toThrow('Sujet (subject) requis');
    await expect(manager.send({ to: ['a@b.com'], subject: 's' } as any)).rejects.toThrow('Corps requis: text ou html');
    await expect(manager.send({ to: ['bad'], subject: 's', text: 't' })).rejects.toThrow('Adresse email invalide: bad');
    await expect(manager.send({ to: ['a@b.com'], cc: ['bad'], subject: 's', text: 't' })).rejects.toThrow('Adresse email invalide: bad');
    await expect(manager.send({ to: ['a@b.com'], bcc: ['bad'], subject: 's', text: 't' })).rejects.toThrow('Adresse email invalide: bad');
    await expect(manager.send({ to: ['a@b.com'], replyTo: 'bad', subject: 's', text: 't' })).rejects.toThrow('Adresse email invalide: bad');
  });

  it('templates: envoi avec rendu non strict (variables manquantes -> vide)', async () => {
    manager.registerTemplate({ id: 'welcome', subject: 'Hi {{user.firstName}}', text: 'Hello {{user.lastName}}' });
    const res = await manager.sendTemplate('welcome', { user: { firstName: 'Jean' } }, { to: ['a@b.com'], strict: false });
    expect(res.accepted).toEqual(['a@b.com']);
    expect(transport.sent[0].subject).toBe('Hi Jean');
    expect(transport.sent[0].text).toBe('Hello '); // lastName manquant => vide
  });

  it('templates: envoi avec rendu strict (variables manquantes -> erreur)', async () => {
    manager.registerTemplate({ id: 'reset', subject: 'Reset {{code}}', text: 'Use code {{code}}' });
    await expect(manager.sendTemplate('reset', {}, { to: ['a@b.com'], strict: true })).rejects.toThrow('Variable de template manquante: code');
  });

  it('templates: html + text et headers/cc/bcc', async () => {
    manager.registerTemplate({ id: 'digest', subject: 'Digest', text: 'Hi {{name}}', html: '<p>Hi {{name}}</p>' });
    const res = await manager.sendTemplate('digest', { name: 'Jane' }, {
      to: ['a@b.com'], cc: ['c@d.com'], bcc: ['e@f.com'], replyTo: 'r@r.com', headers: { 'X-Test': '1' }, strict: false,
    });
    expect(res.accepted).toEqual(['a@b.com']);
    const msg = transport.sent[0];
    expect(msg.cc).toEqual(['c@d.com']);
    expect(msg.bcc).toEqual(['e@f.com']);
    expect(msg.replyTo).toBe('r@r.com');
    expect(msg.headers).toEqual({ 'X-Test': '1' });
    expect(msg.text).toBe('Hi Jane');
    expect(msg.html).toBe('<p>Hi Jane</p>');
  });

  it('sendTemplate gère text absent (utilise seulement html)', async () => {
    manager.registerTemplate({ id: 'onlyHtml', subject: 'S', html: '<b>{{v}}</b>' });
    const res = await manager.sendTemplate('onlyHtml', { v: 'X' }, { to: ['a@b.com'], strict: false });
    expect(res.accepted).toEqual(['a@b.com']);
    expect(transport.sent[0].text).toBeUndefined();
    expect(transport.sent[0].html).toBe('<b>X</b>');
  });

  it('sendTemplate gère html absent (utilise seulement text)', async () => {
    manager.registerTemplate({ id: 'onlyText', subject: 'S', text: 'Hi {{v}}' });
    const res = await manager.sendTemplate('onlyText', { v: 'Y' }, { to: ['a@b.com'], strict: false });
    expect(res.accepted).toEqual(['a@b.com']);
    expect(transport.sent[0].text).toBe('Hi Y');
    expect(transport.sent[0].html).toBeUndefined();
  });

  it('lookup: chemin inexistant -> strict lève, non-strict vide', async () => {
    manager.registerTemplate({ id: 'lk', subject: 'S', text: 'A {{a.b.c}} B' });
    // non-strict: remplace par vide
    const res = await manager.sendTemplate('lk', {}, { to: ['a@b.com'], strict: false });
    expect(transport.sent[0].text).toBe('A  B');
    // strict: lève
    await expect(manager.sendTemplate('lk', {}, { to: ['a@b.com'], strict: true })).rejects.toThrow('Variable de template manquante: a.b.c');
  });

  it('getTemplate retourne le template enregistré', () => {
    expect(manager.getTemplate('x')).toBeUndefined();
    manager.registerTemplate({ id: 'x', subject: 'S', text: 'T' });
    const tpl = manager.getTemplate('x');
    expect(tpl).toBeDefined();
    expect(tpl!.subject).toBe('S');
  });

  it('templates: erreurs de registre', () => {
    expect(() => manager.registerTemplate({ id: '', subject: 's', text: 't' } as any)).toThrow('Template id requis');
    expect(() => manager.registerTemplate({ id: 'x', subject: '', text: 't' } as any)).toThrow('Template subject requis');
    expect(() => manager.registerTemplate({ id: 'y', subject: 's' } as any)).toThrow('Template text ou html requis');
  });

  it('sendTemplate: template absent', async () => {
    await expect(manager.sendTemplate('unknown', {}, { to: ['a@b.com'], strict: false })).rejects.toThrow('Template unknown introuvable');
  });

  it('peut changer de transport (Console)', async () => {
    const consoleTransport = new ConsoleMailTransport();
    manager.setTransport(consoleTransport);
    const res = await manager.send({ to: ['a@b.com'], subject: 'S', html: '<b>T</b>' });
    expect(res.accepted).toEqual(['a@b.com']);
  });
});
