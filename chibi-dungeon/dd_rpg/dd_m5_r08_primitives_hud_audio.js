/* ============================================================================
 * M5_R08 — Battlefield Primitives Live HUD, Tooltip Bridge, Stance Skill Wire & Missing M5 Audio Cues
 * Fixes 3 real production gaps caught by live penetration audit:
 *   1. All 4 DDBattlefieldPrimitives UI badge renderers (renderTileZoneBadgeHtml,
 *      renderUnitStanceBadgeHtml, renderDelayedBombsBadgeHtml, renderUnitLinksBadgeHtml)
 *      had 0 production callers -> players could not see active zones/stances/bombs/links in HUD.
 *   2. transformSkillForStance had 0 production callers.
 *   3. combat:boss_unique_mech and combat:stage2_awaken had 0 audio listeners (silent in battle).
 * Pure-GPU / zero-drift (absolute overlay tray inside unit card, pointer-events:none).
 * ============================================================================ */
(function (global) {
  'use strict';

  const STYLE_ID = 'dd-m5-r08-primitives-hud-style';
  let wired = false;
  let lastAudioAt = { boss_unique_mech: 0, stage2_awaken: 0 };
  const AUDIO_COOLDOWN_MS = 90;

  function ensureHudStyles(doc) {
    if (!doc || !doc.head || doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.dd-prim-hud-tray{position:absolute;left:0;right:0;top:calc(100% + 3px);bottom:auto;display:flex;flex-wrap:nowrap;gap:2px;justify-content:center;align-items:center;overflow:hidden;pointer-events:none;z-index:12;height:16px;}',
      '.dd-prim-hud-tray .dd-stance-badge,.dd-prim-hud-tray .dd-bomb-badge,.dd-prim-hud-tray .dd-link-badge,.dd-prim-hud-tray .dd-tile-zone-badge{font-size:10px;line-height:1.15;padding:1px 4px;border-radius:4px;border:1px solid rgba(255,255,255,0.28);background:rgba(12,10,18,0.82);color:#f3ead8;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.dd-tile-zones-strip{position:absolute;left:8px;right:8px;bottom:4px;display:flex;flex-wrap:wrap;gap:4px;justify-content:center;pointer-events:none;z-index:11;}',
      '.dd-prim-tt-block{margin-top:6px;padding-top:5px;border-top:1px dashed rgba(212,175,55,0.35);font-size:11px;line-height:1.45;color:#e8dfc8;}',
      '.dd-prim-tt-row{display:flex;align-items:center;gap:4px;margin:2px 0;}'
    ].join('\n');
    doc.head.appendChild(style);
  }

  function getBp() {
    return (global && global.DDBattlefieldPrimitives) || null;
  }

  function renderUnitPrimitivesHtml(state, unit) {
    const bp = getBp();
    if (!bp || !unit) return '';
    const parts = [];
    if (typeof bp.renderUnitStanceBadgeHtml === 'function') {
      const s = bp.renderUnitStanceBadgeHtml(unit);
      if (s) parts.push(s);
    }
    if (typeof bp.renderDelayedBombsBadgeHtml === 'function') {
      const b = bp.renderDelayedBombsBadgeHtml(unit);
      if (b) parts.push(b);
    }
    if (state && typeof bp.renderUnitLinksBadgeHtml === 'function') {
      const l = bp.renderUnitLinksBadgeHtml(state, unit);
      if (l) parts.push(l);
    }
    if (state && unit.side && unit.rank && typeof bp.renderTileZoneBadgeHtml === 'function') {
      const z = bp.renderTileZoneBadgeHtml(state, unit.side, unit.rank);
      if (z) parts.push(z);
    }
    if (parts.length > 2) return parts.slice(0, 2).join('') + '<span class="dd-prim-more">+' + (parts.length - 2) + '</span>';
    return parts.join('');
  }

  function renderUnitPrimitivesTooltipHtml(state, unit) {
    const bp = getBp();
    if (!bp || !unit) return '';
    const parts = [];
    if (typeof bp.renderUnitStanceBadgeHtml === 'function') {
      const s = bp.renderUnitStanceBadgeHtml(unit);
      if (s) parts.push('<div class="dd-prim-tt-row">' + s + '</div>');
    }
    if (typeof bp.renderDelayedBombsBadgeHtml === 'function') {
      const b = bp.renderDelayedBombsBadgeHtml(unit);
      if (b) parts.push('<div class="dd-prim-tt-row">' + b + '</div>');
    }
    if (state && typeof bp.renderUnitLinksBadgeHtml === 'function') {
      const l = bp.renderUnitLinksBadgeHtml(state, unit);
      if (l) parts.push('<div class="dd-prim-tt-row">' + l + '</div>');
    }
    if (state && unit.side && unit.rank && typeof bp.renderTileZoneBadgeHtml === 'function') {
      const z = bp.renderTileZoneBadgeHtml(state, unit.side, unit.rank);
      if (z) parts.push('<div class="dd-prim-tt-row">' + z + '</div>');
    }
    if (!parts.length) return '';
    return '<div class="dd-prim-tt-block" data-m5-r08-tooltip="1">' + parts.join('') + '</div>';
  }

  function renderAllTileZonesStripHtml(state) {
    const bp = getBp();
    if (!bp || !state || !state.tileZones || typeof bp.renderTileZoneBadgeHtml !== 'function') return '';
    const chunks = [];
    const sides = ['hero', 'enemy'];
    for (let si = 0; si < sides.length; si++) {
      const side = sides[si];
      const map = state.tileZones[side];
      if (!map) continue;
      for (let rank = 1; rank <= 4; rank++) {
        const html = bp.renderTileZoneBadgeHtml(state, side, rank);
        if (html) chunks.push(html);
      }
    }
    return chunks.join('');
  }

  function syncPrimitivesHudToDom(state, rootEl) {
    const doc = (rootEl && rootEl.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !state) return { updatedUnits: 0, tileZonesRendered: 0 };
    ensureHudStyles(doc);
    const scope = rootEl || doc;
    let updatedUnits = 0;
    const allUnits = []
      .concat(Array.isArray(state.heroes) ? state.heroes : [])
      .concat(Array.isArray(state.enemies) ? state.enemies : []);

    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (!u || !u.uid) continue;
      const card = scope.querySelector ? scope.querySelector('[data-unit-uid="' + String(u.uid).replace(/"/g, '') + '"]') : null;
      if (!card) continue;
      const inlineRow = card.querySelector('.u-bf-prim-row');
      let tray = card.querySelector('.dd-prim-hud-tray');
      const html = renderUnitPrimitivesHtml(state, u);
      if (inlineRow) {
        inlineRow.innerHTML = html || '';
        if (tray) tray.innerHTML = '';
        if (html) updatedUnits++;
        continue;
      }
      if (!html) {
        if (tray) tray.innerHTML = '';
        continue;
      }
      if (!tray) {
        tray = doc.createElement('div');
        tray.className = 'dd-prim-hud-tray';
        tray.setAttribute('data-m5-r08-hud', '1');
        card.appendChild(tray);
      }
      tray.innerHTML = html;
      updatedUnits++;
    }

    let tileZonesRendered = 0;
    const stage = (scope.querySelector && (scope.querySelector('#dungeonView .battle-stage, .battle-stage, #combatStage'))) || (rootEl && rootEl.nodeType === 1 ? rootEl : null);
    if (stage) {
      const stripHtml = renderAllTileZonesStripHtml(state);
      let strip = stage.querySelector('.dd-tile-zones-strip');
      if (stripHtml) {
        if (!strip) {
          strip = doc.createElement('div');
          strip.className = 'dd-tile-zones-strip';
          strip.setAttribute('data-m5-r08-zones', '1');
          stage.appendChild(strip);
        }
        strip.innerHTML = stripHtml;
        tileZonesRendered = (stripHtml.match(/dd-tile-zone-badge/g) || []).length;
      } else if (strip) {
        strip.innerHTML = '';
      }
    }
    return { updatedUnits, tileZonesRendered };
  }

  function applyActiveStanceToSkill(unit, skill) {
    const bp = getBp();
    if (!bp || typeof bp.transformSkillForStance !== 'function' || !unit || !skill) return skill;
    return bp.transformSkillForStance(unit, skill) || skill;
  }

  function playM5AudioCue(kind) {
    const now = Date.now();
    if (lastAudioAt[kind] && (now - lastAudioAt[kind]) < AUDIO_COOLDOWN_MS) return false;
    lastAudioAt[kind] = now;
    const sfx = global && global.DDAudioSfx;
    if (!sfx || typeof sfx.playSfx !== 'function') return false;
    const CUE_MAP = {
      boss_unique_mech: ['boss_unique_mech', 'boss_phase2'],
      stage2_awaken: ['stage2_awaken', 'virtue_chime'],
      tile_zone_deploy: ['tile_zone_deploy', 'equip'],
      tile_zone_trigger: ['tile_zone_trigger', 'reaction'],
      bomb_detonate: ['bomb_detonate', 'crit'],
      unit_link_bind: ['unit_link_bind', 'shield_block'],
      stance_shift: ['stance_shift', 'dodge'],
    };
    const pair = Object.prototype.hasOwnProperty.call(CUE_MAP, kind) ? CUE_MAP[kind] : null;
    if (!pair) return false;
    const key = (Array.isArray(sfx.SFX_KEYS) && sfx.SFX_KEYS.indexOf(pair[0]) !== -1) ? pair[0] : pair[1];
    sfx.playSfx(key);
    return true;
  }

  function wirePrimitivesHudAndAudio() {
    if (wired) return true;
    const ev = global && global.DDEvents;
    if (!ev || typeof ev.on !== 'function') return false;
    wired = true;

    const syncFromPayload = function (payload) {
      const st = (payload && payload.state) || (global && global.DDAppState && global.DDAppState.combat) || null;
      if (st) syncPrimitivesHudToDom(st);
    };

    ev.on('combat:tile_zone_deployed', function (payload) { playM5AudioCue('tile_zone_deploy'); syncFromPayload(payload); });
    ev.on('combat:tile_zone_triggered', function (payload) { playM5AudioCue('tile_zone_trigger'); syncFromPayload(payload); });
    ev.on('combat:stance_changed', function (payload) { playM5AudioCue('stance_shift'); syncFromPayload(payload); });
    ev.on('combat:bomb_detonated', function (payload) { playM5AudioCue('bomb_detonate'); syncFromPayload(payload); });
    ev.on('combat:unit_link_created', function (payload) { playM5AudioCue('unit_link_bind'); syncFromPayload(payload); });
    ev.on('combat:boss_unique_mech', function (payload) {
      playM5AudioCue('boss_unique_mech');
      syncFromPayload(payload);
    });
    ev.on('combat:stage2_awaken', function (payload) {
      playM5AudioCue('stage2_awaken');
      syncFromPayload(payload);
    });

    return true;
  }


  const ZONE_KIND_ZH_MAP = {
    magma_tile: '熔岩格', scorch_tile: '灼烧格', flame_tile: '烈焰格',
    frost_ice_tile: '永冻脆甲格', frost_avalanche_tile: '雪崩滑落格', frost_rot_tile: '冻腐尸沼格',
    rlyeh_ooze_tile: '非欧暗潮格', rlyeh_mist_tile: '星蚀迷雾格', rlyeh_dark_tile: '熄火深暗格',
    hades_ash_tile: '灼血冥灰格', hades_styx_tile: '斯提克斯泥格', hades_lament_tile: '亡灵哀歌格',
    cradle_furnace_tile: '丹火炉格', cradle_halberd_tile: '玄甲戟阵格', cradle_jade_tile: '玉篆镇煞格',
    celtic_thorn_tile: '荆棘缠绕格', celtic_mist_tile: '妖雾迷林格', celtic_bog_tile: '古灵泥沼格',
    yomi_onibi_tile: '黄泉鬼火格', yomi_miasma_tile: '百鬼瘴气格', yomi_blade_tile: '妖刀血阵格',
    meso_obsidian_tile: '黑曜割裂格', meso_eclipse_tile: '日蚀炙烤格', meso_altar_tile: '血祭祭坛格',
    blood_pool: '血池格', crimson_pool: '血池格', neural_mesh: '神经毒网格', neuro_toxin_web: '神经毒网格',
    shadow_veil: '暗影帷幕格', ember_mine: '余烬雷区', sanctum_ward: '圣域庇护格', void_rift: '虚空裂隙格',
    tide_wall: '潮墙格', magma_strip: '熔岩格', molten_shell: '熔壳格', solar_flare_tile: '日冕格',
    superconduct_tile: '超导格', resonance_stage: '音域格', iron_bear_trap: '捕兽夹', bear_trap: '捕兽夹',
    porcelain_caltrops: '碎瓷刺', charm_perfume_tile: '香雾格', crescent_killzone: '月轮区',
    dragon_roar_magma: '灼热龙威格', duelist_parry_tile: '剑域格', fox_mist_tile: '迷雾格', shock_hive_tile: '感电蜂巢',
  };

  const LINK_KIND_ZH_MAP = {
    blood_siphon_transfer: '血契链接',
    guard_share: '固守护阵链',
    enemy_echo_damage: '双子回响链',
    reaction_conductor: '过载导电链',
    debuff_transfer_chain: '宿命转嫁链',
    enemy_friendly_fire: '魅惑牵丝链',
    buff_siphon_link: '窃魂夺益链',
  };

  function resolveZoneLabelZh(kind) {
    const k = String(kind || '');
    if (!k) return '';
    const bp = global && global.DDBattlefieldPrimitives;
    if (bp) {
      const cat = bp.TILE_ZONE_CATALOG || bp.TILE_ZONE_DEFS || bp.ZONE_DEFS;
      if (cat && cat[k] && cat[k].label) return cat[k].label;
    }
    if (Object.prototype.hasOwnProperty.call(ZONE_KIND_ZH_MAP, k)) return ZONE_KIND_ZH_MAP[k];
    return '';
  }

  function resolvePrimitiveDetailZh(cueKey, payload) {
    const p = (payload && typeof payload === 'object') ? payload : {};
    const direct = p.label || p.zoneLabel || p.nameZh
      || (p.zone && (p.zone.label || p.zone.nameZh))
      || (p.link && (p.link.label || p.link.nameZh))
      || (p.bomb && (p.bomb.label || p.bomb.nameZh))
      || '';
    if (direct && !/^[a-z0-9_]+$/i.test(String(direct).trim())) return String(direct);
    const zKind = p.zoneKind || (p.zone && p.zone.kind) || p.kind || '';
    if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger' || zKind) {
      const zZh = resolveZoneLabelZh(zKind);
      if (zZh) return zZh;
    }
    const stKey = p.stance || p.newStance || p.to || p.kind || '';
    if (stKey && global && global.DDBattlefieldPrimitives && global.DDBattlefieldPrimitives.STANCE_CATALOG) {
      const stMeta = global.DDBattlefieldPrimitives.STANCE_CATALOG[stKey];
      if (stMeta && stMeta.label) return stMeta.label;
    }
    const lKind = (p.link && p.link.kind) || p.linkKind || p.kind || '';
    if (lKind && Object.prototype.hasOwnProperty.call(LINK_KIND_ZH_MAP, lKind)) {
      return LINK_KIND_ZH_MAP[lKind];
    }
    if (cueKey === 'bomb_plant' || cueKey === 'bomb_detonate') return '定时爆裂物';
    if (cueKey === 'link_forge') return '战术连线';
    if (cueKey === 'stance_morph') return '战斗形态';
    if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger') return '战术格区';
    return '';
  }

  function formatTileZoneCalloutZh(ev) {
    if (!ev || typeof ev !== 'object') return '⚡ 格区触发';
    const kind = String(ev.zoneKind || ev.kind || '');
    let label = ev.label || ev.zoneLabel || '';
    if (!label) label = resolveZoneLabelZh(kind);
    if (!label) label = '战术格区';
    return '⚡ 格区触发：' + label;
  }

  function formatStage2AwakenCalloutZh(ev) {
    if (!ev || typeof ev !== 'object') return '✨ 二阶觉醒';
    const s2Id = String(ev.stage2Id || ev.id || '');
    let title = ev.nameZh || ev.zh || '';
    if (!title && global && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function') {
      const tryHeroes = ev.heroId
        ? [ev.heroId]
        : (Array.isArray(global.DD_HEROES) ? global.DD_HEROES.map(function (h) { return h && h.id; }).filter(Boolean) : []);
      for (let i = 0; i < tryHeroes.length && !title; i++) {
        const list = global.DDSkillEvolution.getHeroStage2List(tryHeroes[i]) || [];
        for (let j = 0; j < list.length; j++) {
          if (list[j] && list[j].id === s2Id && list[j].zh) { title = list[j].zh; break; }
        }
      }
    }
    if (!title) title = '终极觉醒';
    return '✨ 二阶觉醒：' + title;
  }

  const api = {
    renderUnitPrimitivesHtml,
    renderUnitPrimitivesTooltipHtml,
    renderAllTileZonesStripHtml,
    syncPrimitivesHudToDom,
    applyActiveStanceToSkill,
    playM5AudioCue,
    wirePrimitivesHudAndAudio,
    formatTileZoneCalloutZh,
    formatStage2AwakenCalloutZh,
    resolvePrimitiveDetailZh,
  };

  if (global) {
    global.DDM5PrimitivesHudAudio = api;
    wirePrimitivesHudAndAudio();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
