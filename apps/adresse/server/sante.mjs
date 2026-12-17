export class Sante {
  constructor(base) {
    this.base = base;
  }

  async verifier() {
    try {
      await this.base.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  routes() {
    return async (_req, res) => {
      const joignable = await this.verifier();
      res.status(joignable ? 200 : 503).json({ base: joignable });
    };
  }
}
