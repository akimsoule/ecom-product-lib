import { Customer, CustomerPreferences, ShippingAddress } from '../interfaces/customer.interface';
import { IdGenerator } from '../utils/id-generator';

export class CustomerManager {
  private customers: Map<string, Customer>;

  constructor() {
    this.customers = new Map();
  }

  createCustomer(
    email: string,
    firstName: string,
    lastName: string,
    phone?: string,
    preferences?: CustomerPreferences
  ): Customer {
    if (this.getCustomerByEmail(email)) {
      throw new Error(`Un client avec l'email ${email} existe déjà`);
    }

    const id = this.generateId();
    const now = new Date();

    const customer: Customer = {
      id,
      email,
      firstName,
      lastName,
      phone,
      addresses: [],
      preferences: preferences || {
        newsletter: false,
        marketing: false
      },
      status: 'active',
      createdAt: now,
      updatedAt: now
    };

    this.customers.set(id, customer);
    return customer;
  }

  updateCustomer(
    customerId: string,
    updates: Partial<Omit<Customer, 'id' | 'email' | 'createdAt'>>
  ): Customer {
    const customer = this.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Client avec l'ID ${customerId} non trouvé`);
    }

    const updatedCustomer: Customer = {
      ...customer,
      ...updates,
      updatedAt: new Date()
    };

    this.customers.set(customerId, updatedCustomer);
    return updatedCustomer;
  }

  addAddress(customerId: string, address: Omit<ShippingAddress, 'id'>): Customer {
    const customer = this.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Client avec l'ID ${customerId} non trouvé`);
    }

    const addressWithId: ShippingAddress = {
      ...address,
      id: this.generateId()
    };
    
    customer.addresses.push(addressWithId);
    
    if (!customer.defaultAddressId) {
      customer.defaultAddressId = addressWithId.id;
    }

    customer.updatedAt = new Date();
    this.customers.set(customerId, customer);
    return customer;
  }

  setDefaultAddress(customerId: string, addressId: string): Customer {
    const customer = this.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Client avec l'ID ${customerId} non trouvé`);
    }

    const address = customer.addresses.find(addr => addr.id === addressId);
    if (!address) {
      throw new Error(`Adresse avec l'ID ${addressId} non trouvée`);
    }

    customer.defaultAddressId = addressId;
    customer.updatedAt = new Date();
    this.customers.set(customerId, customer);
    return customer;
  }

  updatePreferences(customerId: string, preferences: Partial<CustomerPreferences>): Customer {
    const customer = this.getCustomer(customerId);
    if (!customer) {
      throw new Error(`Client avec l'ID ${customerId} non trouvé`);
    }

    customer.preferences = {
      ...customer.preferences,
      ...preferences
    };
    customer.updatedAt = new Date();
    this.customers.set(customerId, customer);
    return customer;
  }

  getCustomer(customerId: string): Customer | undefined {
    return this.customers.get(customerId);
  }

  getCustomerByEmail(email: string): Customer | undefined {
    for (const customer of this.customers.values()) {
      if (customer.email === email) return customer;
    }
    return undefined;
  }

  listCustomers(status?: Customer['status']): Customer[] {
    const customers = Array.from(this.customers.values());
    if (status) {
      return customers.filter(c => c.status === status);
    }
    return customers;
  }

  private generateId(): string {
    return IdGenerator.generate();
  }
}
