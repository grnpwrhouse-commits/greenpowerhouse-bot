// services/session.js
const TTL = 60 * 60 * 1000; // 1 hour

class SessionManager {
  constructor() {
    this.sessions = new Map();
    setInterval(() => this.cleanup(), 30 * 60 * 1000);
  }
  get(phone) {
    const s = this.sessions.get(phone);
    if (s && Date.now() - s.lastActive < TTL) { s.lastActive = Date.now(); return s; }
    const fresh = { history: [], lastActive: Date.now(), orderItems: [] };
    this.sessions.set(phone, fresh);
    console.log(`🆕 Nueva sesión [${phone}]`);
    return fresh;
  }
  set(phone, session) { session.lastActive = Date.now(); this.sessions.set(phone, session); }
  reset(phone) { this.sessions.delete(phone); }
  cleanup() {
    const now = Date.now(); let n=0;
    for (const [k,s] of this.sessions) { if(now-s.lastActive>TTL){this.sessions.delete(k);n++;} }
    if(n) console.log(`🧹 ${n} sesiones expiradas eliminadas`);
  }
}
export const sessionManager = new SessionManager();
