// Serverless P2P multiplayer layer (WebRTC via Trystero + public Nostr relays).
// No server of our own is needed: GitHub Pages only serves static files.
import { joinRoom } from './vendor/trystero.js';

const APP_ID = 'bouncelord-web-p2p-v1';
// Same well-known relays that work for Paintwo
const RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://relay.nostr.band', 'wss://nostr.mom', 'wss://relay.snort.social', 'wss://offchain.pub'];

export class Net {
  constructor() {
    this.room = null;
    this.selfId = null;
    this.peers = new Map(); // peerId -> {name, skin, color, x, y, rot, phase, dist, tx, ty, lastSeen, finished, emo, emoT, score}
    this.handlers = {};
    this.code = null;
    this.connected = false;
  }
  on(evt, fn) { (this.handlers[evt] ||= []).push(fn); }
  emit(evt, ...a) { (this.handlers[evt] || []).forEach(f => { try { f(...a); } catch (e) { console.error(e); } }); }

  async join(code, me) {
    await this.leave();
    this.code = code;
    this.me = me;
    this.room = joinRoom({ appId: APP_ID, relayUrls: RELAYS, relayRedundancy: RELAYS.length }, 'room-' + code.toUpperCase());
    this.aState = this.room.makeAction('st');
    this.aEvent = this.room.makeAction('ev');
    this.aHello = this.room.makeAction('hi');

    this.aState.onMessage((d, { peerId }) => {
      const p = this.peers.get(peerId) || this._newPeer(peerId);
      p.tx = d.x; p.ty = d.y; p.rot = d.r; p.phase = d.p; p.dist = d.d; p.lastSeen = performance.now();
      if (p.x == null) { p.x = d.x; p.y = d.y; }
    });
    this.aHello.onMessage((d, { peerId }) => {
      const p = this.peers.get(peerId) || this._newPeer(peerId);
      Object.assign(p, { name: d.name, skin: d.skin, color: d.color, score: d.score || 0 });
      if (d.reply !== false) this.aHello.send({ ...this._hello(), reply: false }, { target: peerId }).catch(() => {});
      this.emit('peers');
    });
    this.aEvent.onMessage((d, { peerId }) => this.emit('event', d, peerId));

    this.room.onPeerJoin(({ peerId }) => {
      this._newPeer(peerId);
      this.aHello.send(this._hello(), { target: peerId }).catch(() => {});
      this.emit('peers');
      this.emit('join', peerId);
    });
    this.room.onPeerLeave(({ peerId }) => {
      const p = this.peers.get(peerId);
      this.peers.delete(peerId);
      this.emit('peers');
      this.emit('leave', peerId, p);
    });
    try { this.room.onError?.(e => this.emit('error', e)); } catch (e) {}
    try {
      const self = await this.room.getSelf();
      this.selfId = self.peerId;
    } catch (e) { this.selfId = 'me-' + Math.random().toString(36).slice(2); }
    this.connected = true;
    this.emit('peers');
  }
  _newPeer(id) {
    if (!this.peers.has(id)) this.peers.set(id, { id, name: '...', skin: 0, color: '#fff', x: null, y: 0, tx: 0, ty: 0, rot: 0, phase: 'lobby', dist: 0, lastSeen: performance.now(), score: 0 });
    return this.peers.get(id);
  }
  _hello() { return { name: this.me.name, skin: this.me.skin, color: this.me.color, score: this.me.score || 0 }; }
  updateMe(me) { this.me = { ...this.me, ...me }; if (this.room) this.aHello.send({ ...this._hello(), reply: false }).catch(() => {}); }
  sendState(s) { if (this.room && this.peers.size) this.aState.send(s).catch(() => {}); }
  sendEvent(e) { if (this.room) this.aEvent.send(e).catch(() => {}); }
  isHost() {
    if (!this.selfId) return false;
    const ids = [this.selfId, ...this.peers.keys()].sort();
    return ids[0] === this.selfId;
  }
  async leave() {
    if (this.room) { try { await this.room.leave(); } catch (e) {} }
    this.room = null; this.peers.clear(); this.connected = false; this.code = null;
  }
}
