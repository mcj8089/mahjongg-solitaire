/* =========================================================================
   Social share — nickname, message template, native Web Share API, platform
   deep links, and a canvas-generated share card for platforms without a
   web intent (TikTok / Instagram / YouTube).
   ========================================================================= */
import { GAME_CONFIG } from "../../config/game.config.js";
import { i18n } from "../core/i18n.js";
import { store } from "../core/storage.js";
import { getTileSprite, TILE } from "../art/tiles.js";
import { audio } from "../core/audio.js";

export const PLATFORMS = [
  { id: "facebook", name: "Facebook", url: (u, t) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(t)}` },
  { id: "x", name: "X", url: (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { id: "reddit", name: "Reddit", url: (u, t) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(t)}` },
  { id: "whatsapp", name: "WhatsApp", url: (u, t) => `https://api.whatsapp.com/send?text=${encodeURIComponent(`${t} ${u}`)}` },
  { id: "telegram", name: "Telegram", url: (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { id: "linkedin", name: "LinkedIn", url: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: "youtube", name: "YouTube", card: true },
  { id: "tiktok", name: "TikTok", card: true },
  { id: "instagram", name: "Instagram", card: true },
];

const ICONS = {
  facebook: '<path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/>',
  x: '<path d="M17.8 4h2.7l-6 6.8L21.5 20h-5.5l-4.3-5.6L6.7 20H4l6.4-7.3L3.6 4h5.6l3.9 5.1L17.8 4zm-1 14.4h1.5L8.4 5.5H6.8l10 12.9z"/>',
  reddit: '<path d="M14.5 15.4c.3.3.3.7 0 1-.7.6-1.6.9-2.5.9s-1.8-.3-2.5-.9c-.3-.3-.3-.7 0-1 .3-.3.7-.3 1 0 .4.4 1 .6 1.5.6s1.1-.2 1.5-.6c.3-.3.7-.3 1 0zm-3.9-2.6c0-.7-.6-1.3-1.3-1.3s-1.3.6-1.3 1.3.6 1.3 1.3 1.3 1.3-.6 1.3-1.3zm5.5-1.3c-.7 0-1.3.6-1.3 1.3s.6 1.3 1.3 1.3 1.3-.6 1.3-1.3-.6-1.3-1.3-1.3zM21 12c0 1.2-.7 2.3-1.7 3 .1.4.2.9.2 1.3 0 3-3.4 5.2-7.5 5.2S4.5 19.3 4.5 16.3c0-.4.1-.9.2-1.3-1-.7-1.7-1.8-1.7-3 0-1.4.9-2.6 2.2-3-.3-.6-.4-1.2-.4-1.9C4.8 4.3 6.9 2.5 9.5 2.5c1.9 0 3.6 1 4.4 2.5.5-.1 1-.2 1.6-.2 2.5 0 4.5 1.9 4.5 4.2 0 .5-.1.9-.2 1.4.7.4 1.2 1 1.2 1.6zm-2.7 4.3c0-2.3-2.8-4.1-6.3-4.1S5.7 14 5.7 16.3s2.8 4.1 6.3 4.1 6.3-1.8 6.3-4.1zM18.9 12c0-.6-.5-1.1-1.1-1.1-.4 0-.8.2-1 .6-.9-.5-2-.8-3.2-.9l1-3.2 2.3.5c0 .6.5 1 1.1 1s1.1-.5 1.1-1.1-.5-1.1-1.1-1.1c-.4 0-.8.2-1 .6l-2.7-.6c-.3-.1-.5.1-.6.4l-1.2 3.6c-1.3 0-2.5.3-3.5.9-.2-.3-.6-.6-1-.6-.6 0-1.1.5-1.1 1.1 0 .4.2.8.6 1-.1.3-.1.5-.1.8 0 1.7 1.6 3.1 3.5 3.1h4.3c1.9 0 3.5-1.4 3.5-3.1v-.8c.4-.2.2-.5.2-.6z"/>',
  whatsapp: '<path d="M12 3.5c-4.7 0-8.5 3.8-8.5 8.5 0 1.6.5 3.1 1.3 4.4L3.5 20.5l4.3-1.3c1.2.7 2.7 1.1 4.2 1.1 4.7 0 8.5-3.8 8.5-8.5S16.7 3.5 12 3.5zm0 15.5c-1.4 0-2.7-.4-3.8-1.1l-.3-.2-2.5.8.8-2.4-.2-.3c-.8-1.1-1.2-2.5-1.2-3.8 0-3.9 3.2-7.1 7.1-7.1s7.1 3.2 7.1 7.1-3.1 7-7 7zm3.9-5.3c-.2-.1-1.3-.6-1.5-.7-.2-.1-.4-.1-.5.1-.2.2-.5.7-.7.8-.1.2-.3.2-.5.1-.2-.1-1-.4-1.8-1.1-.7-.6-1.1-1.3-1.3-1.5-.1-.2 0-.4.1-.5l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.3 0-.5-.1-.1-.5-1.3-.7-1.7-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 .6.3 1.1.4 1.5.5.6.2 1.2.2 1.7.1.5-.1 1.3-.6 1.5-1.1.2-.5.2-1 .1-1.1-.1-.2-.2-.2-.4-.2z"/>',
  telegram: '<path d="M20.7 4.6 3.6 11.2c-.8.3-.8 1.1 0 1.4l4.2 1.4 1.6 5c.2.7.8.8 1.3.3l2.3-2.2 4.4 3.3c.6.4 1.3.1 1.5-.6l2.7-14c.2-.9-.4-1.4-.9-1.2zM9.4 13.5l8.5-5.4c.3-.2.6.2.4.4l-7 6.5-.3 3-1.6-4.5z"/>',
  linkedin: '<path d="M6.9 8.6H4V20h2.9V8.6zM5.4 7.3c1 0 1.7-.7 1.7-1.6 0-.9-.7-1.6-1.6-1.6s-1.7.7-1.7 1.6c0 .9.7 1.6 1.6 1.6zM20 13.1c0-2.8-1.5-4.7-4-4.7-1.3 0-2.2.6-2.7 1.4V8.6H10.5V20h2.9v-5.7c0-1.4.7-2.3 1.9-2.3s1.8.8 1.8 2.3V20H20v-6.9z"/>',
  youtube: '<path d="M21.6 8.2c-.2-1.3-1-2.2-2.3-2.4C17.2 5.5 12 5.5 12 5.5s-5.2 0-7.3.3c-1.3.2-2.1 1.1-2.3 2.4C2.2 9.6 2.2 12 2.2 12s0 2.4.2 3.8c.2 1.3 1 2.2 2.3 2.4 2.1.3 7.3.3 7.3.3s5.2 0 7.3-.3c1.3-.2 2.1-1.1 2.3-2.4.2-1.4.2-3.8.2-3.8s0-2.4-.2-3.8zM10 15V9l5.2 3L10 15z"/>',
  tiktok: '<path d="M16.8 5.6c-.9-1-1.4-2.3-1.4-3.6h-3.1v12.4c0 1.5-1.2 2.7-2.7 2.7s-2.7-1.2-2.7-2.7 1.2-2.7 2.7-2.7c.3 0 .6 0 .8.1V8.6c-.3 0-.5-.1-.8-.1-3.2 0-5.8 2.6-5.8 5.8s2.6 5.8 5.8 5.8 5.8-2.6 5.8-5.8V9.4c1.2.9 2.7 1.4 4.3 1.4V7.7c-1.1 0-2.1-.8-2.9-2.1z"/>',
  instagram: '<path d="M12 4.6c2.4 0 2.7 0 3.7.1.9 0 1.4.2 1.7.3.4.2.7.4 1 .7.3.3.5.6.7 1 .1.3.3.8.3 1.7.1 1 .1 1.3.1 3.7s0 2.7-.1 3.7c0 .9-.2 1.4-.3 1.7-.2.4-.4.7-.7 1-.3.3-.6.5-1 .7-.3.1-.8.3-1.7.3-1 .1-1.3.1-3.7.1s-2.7 0-3.7-.1c-.9 0-1.4-.2-1.7-.3-.4-.2-.7-.4-1-.7-.3-.3-.5-.6-.7-1-.1-.3-.3-.8-.3-1.7-.1-1-.1-1.3-.1-3.7s0-2.7.1-3.7c0-.9.2-1.4.3-1.7.2-.4.4-.7.7-1 .3-.3.6-.5 1-.7.3-.1.8-.3 1.7-.3 1-.1 1.3-.1 3.7-.1zM12 3c-2.4 0-2.7 0-3.7.1-1 0-1.6.2-2.2.4-.6.2-1.1.6-1.6 1.1-.5.5-.8 1-1.1 1.6-.2.6-.4 1.2-.4 2.2C3 9.3 3 9.6 3 12s0 2.7.1 3.7c0 1 .2 1.6.4 2.2.2.6.6 1.1 1.1 1.6.5.5 1 .8 1.6 1.1.6.2 1.2.4 2.2.4 1 .1 1.3.1 3.7.1s2.7 0 3.7-.1c1 0 1.6-.2 2.2-.4.6-.2 1.1-.6 1.6-1.1.5-.5.8-1 1.1-1.6.2-.6.4-1.2.4-2.2.1-1 .1-1.3.1-3.7s0-2.7-.1-3.7c0-1-.2-1.6-.4-2.2-.2-.6-.6-1.1-1.1-1.6-.5-.5-1-.8-1.6-1.1-.6-.2-1.2-.4-2.2-.4C14.7 3 14.4 3 12 3zm0 4.4c-2.5 0-4.6 2-4.6 4.6s2 4.6 4.6 4.6 4.6-2 4.6-4.6-2.1-4.6-4.6-4.6zm0 7.6c-1.7 0-3-1.3-3-3s1.3-3 3-3 3 1.3 3 3-1.3 3-3 3zm5.9-7.8c0 .6-.5 1-1 1s-1-.5-1-1 .5-1 1-1 1 .4 1 1z"/>',
};

export function platformIcon(id, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M0 0h24v24H0z" fill="none"/>${ICONS[id] || ""}</svg>`;
}

export class ShareSystem {
  constructor(ui) {
    this.ui = ui;
    this.card = null;
  }

  message() {
    const nick = store.data.nickname || i18n.t("share.nicknamePlaceholder");
    return i18n.t("share.template", { name: nick, url: GAME_CONFIG.shareUrl });
  }

  open(context = "menu") {
    this.context = context;
    const modal = this.ui.openModal("share");
    const nick = modal.querySelector("#share-nickname");
    const caption = modal.querySelector("#share-caption");
    nick.value = store.data.nickname || "";
    caption.value = this.message();
    nick.oninput = () => { store.set({ nickname: nick.value.trim() }); caption.value = this.message(); };
    this.renderChannels(modal);
    this.drawCard(modal.querySelector("#share-canvas"));
    this.ui.analytics.track("share_open", { context });
  }

  renderChannels(modal) {
    const grid = modal.querySelector("#share-channels");
    grid.innerHTML = "";
    for (const p of PLATFORMS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `share__chan share__chan--${p.id}`;
      btn.innerHTML = `${platformIcon(p.id)}<span>${p.name}</span>`;
      btn.addEventListener("click", () => this.shareTo(p));
      grid.appendChild(btn);
    }
  }

  async shareTo(p) {
    const text = this.message();
    const url = GAME_CONFIG.shareUrl;
    this.ui.analytics.track("share", { platform: p.id });
    audio.play("click");
    if (p.card) { this.downloadCard(); return; }
    window.open(p.url(url, text), "_blank", "noopener,width=680,height=560");
  }

  async nativeShare() {
    const text = this.message();
    this.ui.analytics.track("share", { platform: "native" });
    audio.play("click");
    if (navigator.share) {
      try { await navigator.share({ title: GAME_CONFIG.title, text, url: GAME_CONFIG.shareUrl }); } catch { /* dismissed */ }
    } else {
      await this.copy(text);
    }
  }

  async copy(text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    this.ui.toast(i18n.t("share.copied"));
  }

  /** Compose the branded share card (1080x1350). */
  drawCard(canvas) {
    this.card = canvas;
    const W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#0d3a2a"); bg.addColorStop(0.55, "#0f4a33"); bg.addColorStop(1, "#07281c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    /* golden frame */
    ctx.strokeStyle = "rgba(214,178,94,.85)"; ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "rgba(214,178,94,.4)"; ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    /* decorative tile cascade */
    const faces = ["d1", "b9", "c5", "dr", "dg", "wE", "f1", "s2", "b1", "d9"];
    faces.forEach((f, i) => {
      const spr = getTileSprite(f, 2);
      const s = 0.85 + (i % 3) * 0.25;
      const w = (TILE.W + TILE.SIDE) * s * 1.35, h = (TILE.H + TILE.SIDE) * s * 1.35;
      const x = 90 + (i % 5) * 195 + (i % 2) * 40;
      const y = 130 + Math.floor(i / 5) * 130 + (i % 2) * 26;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.translate(x, y);
      ctx.rotate((i % 2 ? 1 : -1) * 0.06);
      ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
      ctx.drawImage(spr, 0, 0, w, h);
      ctx.restore();
    });

    /* title */
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6e7bd";
    ctx.font = "700 84px Georgia, 'Noto Serif SC', serif";
    ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 12;
    ctx.fillText(GAME_CONFIG.title, W / 2, 700);
    ctx.font = "400 40px Georgia, 'Noto Serif SC', serif";
    ctx.fillStyle = "#cfe6cf";
    ctx.fillText(i18n.t("app.subtitle"), W / 2, 766);
    ctx.shadowBlur = 0;

    /* nickname plaque */
    const nick = store.data.nickname || i18n.t("share.nicknamePlaceholder");
    ctx.fillStyle = "rgba(214,178,94,.16)";
    const pw = 640, ph = 120, px = (W - pw) / 2, py = 850;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 22); ctx.fill();
    ctx.strokeStyle = "rgba(214,178,94,.6)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#f6e7bd";
    ctx.font = "600 52px Georgia, 'Noto Serif SC', serif";
    ctx.fillText(`@${nick}`, W / 2, py + 74);

    /* url pill */
    ctx.fillStyle = "#e8d9a8";
    ctx.font = "600 46px Georgia, serif";
    ctx.fillText("pipygames.com", W / 2, H - 120);
  }

  downloadCard() {
    if (!this.card) return;
    this.card.toBlob((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mahjongg-solitaire-share.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      this.ui.toast(i18n.t("share.preview"));
      this.ui.analytics.track("share_card_download", {});
    }, "image/png");
  }
}
