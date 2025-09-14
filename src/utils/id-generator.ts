export class IdGenerator {
  private static counter = 0;

  static generate(): string {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).slice(2, 8);
    const counter = (this.counter++).toString(36).padStart(2, '0');
    
    return `${timestamp}-${randomPart}-${counter}`;
  }
}
