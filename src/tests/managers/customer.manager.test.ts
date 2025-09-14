import { describe, it, expect, beforeEach } from 'vitest';
import { CustomerManager } from '../../managers/customer.manager';

describe('CustomerManager', () => {
  let cm: CustomerManager;

  beforeEach(() => {
    cm = new CustomerManager();
  });

  it('crée un client et empêche les doublons', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    expect(c.id).toBeDefined();
    expect(() => cm.createCustomer('a@b.c', 'X', 'Y')).toThrow('Un client avec l\'email a@b.c existe déjà');
  });

  it('crée un client avec préférences fournies', () => {
    const c = cm.createCustomer('pref@ex.com', 'Pref', 'User', undefined, { newsletter: true, marketing: true });
    expect(c.preferences.newsletter).toBe(true);
    expect(c.preferences.marketing).toBe(true);
  });

  it('met à jour un client', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    const u = cm.updateCustomer(c.id, { firstName: 'C' });
    expect(u.firstName).toBe('C');
  });

  it('ajoute une adresse (ID auto) et définit par défaut', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    const updated = cm.addAddress(c.id, {
      firstName: 'A', lastName: 'B', address1: 'rue', city: 'Paris', state: 'IDF', country: 'FR', postalCode: '75000', phone: '0'
    });
    expect(updated.addresses.length).toBe(1);
    expect(updated.defaultAddressId).toBeDefined();

    const addrId = updated.addresses[0].id;
    const updated2 = cm.setDefaultAddress(c.id, addrId);
    expect(updated2.defaultAddressId).toBe(addrId);
  });

  it('setDefaultAddress lève une erreur si adresse inconnue', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    expect(() => cm.setDefaultAddress(c.id, 'nope')).toThrow('Adresse avec l\'ID nope non trouvée');
  });

  it('met à jour les préférences', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    const u = cm.updatePreferences(c.id, { newsletter: true });
    expect(u.preferences.newsletter).toBe(true);
  });

  it('getByEmail et list', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    expect(cm.getCustomerByEmail('a@b.c')?.id).toBe(c.id);
    expect(cm.listCustomers('active').length).toBe(1);
  });

  it('filtre par statut et couvre le changement de statut', () => {
    const a = cm.createCustomer('a1@b.c', 'A1', 'B1');
    const b = cm.createCustomer('a2@b.c', 'A2', 'B2');
    // Passer B en inactive
    cm.updateCustomer(b.id, { status: 'inactive' } as any);
    const actives = cm.listCustomers('active');
    const inactives = cm.listCustomers('inactive');
    expect(actives.some(c => c.id === a.id)).toBe(true);
    expect(inactives.some(c => c.id === b.id)).toBe(true);
  });

  it('updateCustomer met bien à jour updatedAt', () => {
    const c = cm.createCustomer('x@y.z', 'X', 'Y');
    const before = c.updatedAt;
    const u = cm.updateCustomer(c.id, { lastName: 'Z' });
    expect(u.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('getCustomerByEmail retourne undefined si inconnu', () => {
    expect(cm.getCustomerByEmail('nobody@none.tld')).toBeUndefined();
  });
});

describe('CustomerManager - erreurs', () => {
  let cm: CustomerManager;
  beforeEach(() => { cm = new CustomerManager(); });

  it('updateCustomer - client inconnu', () => {
    expect(() => cm.updateCustomer('nope', { firstName: 'X' })).toThrow('Client avec l\'ID nope non trouvé');
  });

  it('addAddress - client inconnu', () => {
    expect(() => cm.addAddress('nope', {
      firstName: 'A', lastName: 'B', address1: 'rue', city: 'Paris', state: 'IDF', country: 'FR', postalCode: '75000', phone: '0'
    } as any)).toThrow('Client avec l\'ID nope non trouvé');
  });

  it('updatePreferences - client inconnu', () => {
    expect(() => cm.updatePreferences('nope', { newsletter: true })).toThrow('Client avec l\'ID nope non trouvé');
  });

  it('setDefaultAddress - client inconnu', () => {
    expect(() => cm.setDefaultAddress('nope', 'addr')).toThrow('Client avec l\'ID nope non trouvé');
  });
});

describe('CustomerManager - branches supplémentaires', () => {
  let cm: CustomerManager;
  beforeEach(() => { cm = new CustomerManager(); });

  it('listCustomers sans filtre retourne tous', () => {
    cm.createCustomer('a@b.c', 'A', 'B');
    expect(cm.listCustomers().length).toBe(1);
  });

  it('getCustomer inconnu -> undefined', () => {
    expect(cm.getCustomer('nope')).toBeUndefined();
  });

  it('ajout deuxième adresse ne change pas defaultAddressId', () => {
    const c = cm.createCustomer('a@b.c', 'A', 'B');
    const first = cm.addAddress(c.id, { firstName: 'A', lastName: 'B', address1: '1', city: 'P', state: 'S', country: 'FR', postalCode: '0', phone: '0' });
    const def = first.defaultAddressId!;
    const second = cm.addAddress(c.id, { firstName: 'A2', lastName: 'B2', address1: '2', city: 'P', state: 'S', country: 'FR', postalCode: '0', phone: '0' });
    expect(second.defaultAddressId).toBe(def);
  });
});
