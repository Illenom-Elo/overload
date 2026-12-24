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
    const sfx = global && (global.DDAudioSfx || global.DDAudio);
    if (!sfx || typeof sfx.playSfx !== 'function') return false;
    const CUE_MAP = {
      boss_unique_mech: ['boss_unique_mech', 'boss_phase2', 1.05],
      stage2_awaken: ['stage2_awaken', 'virtue_chime', 0.96],
      tile_zone_deploy: ['tile_zone_deploy', 'equip', 0.78],
      tile_zone_trigger: ['tile_zone_trigger', 'reaction', 0.88],
      bomb_detonate: ['bomb_detonate', 'crit', 1.00],
      unit_link_bind: ['unit_link_bind', 'shield_block', 0.84],
      stance_shift: ['stance_shift', 'dodge', 0.82],
    };
    const pair = Object.prototype.hasOwnProperty.call(CUE_MAP, kind) ? CUE_MAP[kind] : null;
    if (!pair) return false;
    const key = (Array.isArray(sfx.SFX_KEYS) && sfx.SFX_KEYS.indexOf(pair[0]) !== -1) ? pair[0] : pair[1];
    sfx.playSfx(key, { gainScale: pair[2] });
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

  const ZONE_KIND_EN_MAP = {
    magma_tile: 'Magma Tile', scorch_tile: 'Scorch Tile', flame_tile: 'Flame Tile',
    frost_ice_tile: 'Permafrost Tile', frost_avalanche_tile: 'Avalanche Tile', frost_rot_tile: 'Frostrot Bog',
    rlyeh_ooze_tile: 'Eldritch Tide', rlyeh_mist_tile: 'Eclipse Mist', rlyeh_dark_tile: 'Abyssal Gloom',
    hades_ash_tile: 'Ashen Blood Tile', hades_styx_tile: 'Styx Mire', hades_lament_tile: 'Wailing Dirge',
    cradle_furnace_tile: 'Alchemy Furnace', cradle_halberd_tile: 'Halberd Ward', cradle_jade_tile: 'Jade Seal',
    celtic_thorn_tile: 'Bramble Snare', celtic_mist_tile: 'Fae Mist', celtic_bog_tile: 'Ancient Bog',
    yomi_onibi_tile: 'Yomi Will-o-Wisp', yomi_miasma_tile: 'Hyakki Miasma', yomi_blade_tile: 'Cursed Blade Array',
    meso_obsidian_tile: 'Obsidian Edge', meso_eclipse_tile: 'Solar Scorch', meso_altar_tile: 'Blood Altar',
    blood_pool: 'Blood Pool', crimson_pool: 'Crimson Pool', neural_mesh: 'Neuro-Toxin Web', neuro_toxin_web: 'Neuro-Toxin Web',
    shadow_veil: 'Shadow Veil', ember_mine: 'Ember Minefield', sanctum_ward: 'Sanctum Ward', void_rift: 'Void Rift',
    tide_wall: 'Tide Wall', tidal_wall: 'Tide Wall', sand_quicksand: 'Quicksand Tile', mist_shroud: 'Mist Shroud', obsidian_altar: 'Obsidian Altar', magma_strip: 'Magma Strip', molten_shell: 'Molten Shell', solar_flare_tile: 'Solar Flare',
    superconduct_tile: 'Superconduct Tile', resonance_stage: 'Resonance Stage', iron_bear_trap: 'Bear Trap', bear_trap: 'Bear Trap',
    porcelain_caltrops: 'Caltrops', charm_perfume_tile: 'Perfume Mist', crescent_killzone: 'Lunar Killzone',
    dragon_roar_magma: 'Dragon Roar Magma', duelist_parry_tile: 'Duelist Field', fox_mist_tile: 'Fox Mist', shock_hive_tile: 'Shock Hive',
  };

  const LINK_KIND_EN_MAP = {
    blood_siphon_transfer: 'Blood Siphon Link',
    guard_share: 'Aegis Guard Link',
    enemy_echo_damage: 'Twin Echo Link',
    reaction_conductor: 'Overload Conduit',
    debuff_transfer_chain: 'Fate Transfer Link',
    enemy_friendly_fire: 'Charm Puppet Link',
    buff_siphon_link: 'Soul Siphon Link',
  };

  function isEnMode(forceEn) {
    if (typeof forceEn === 'boolean') return forceEn;
    try {
      if (global && global.G && typeof global.G.lang === 'string' && global.G.lang) return /^en/i.test(global.G.lang);
      if (global && global.DDAppState && typeof global.DDAppState.lang === 'string' && global.DDAppState.lang) return /^en/i.test(global.DDAppState.lang);
      if (global && typeof global.__DD_LANG__ === 'string' && global.__DD_LANG__) return /^en/i.test(global.__DD_LANG__);
      if (global && typeof global.DD_LANG === 'string' && global.DD_LANG) return /^en/i.test(global.DD_LANG);
      if (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) return /^en/i.test(document.documentElement.lang);
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('overload_dd_lang_v1') || localStorage.getItem('dd_lang');
        if (stored) return /^en/i.test(stored);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  function resolveZoneLabelZh(kind, forceEn) {
    const k = String(kind || '');
    if (!k) return '';
    const en = isEnMode(forceEn);
    if (en) {
      const bpEn = global && global.DDBattlefieldPrimitives;
      if (bpEn) {
        const catEn = bpEn.TILE_ZONE_CATALOG || bpEn.TILE_ZONE_DEFS || bpEn.ZONE_DEFS;
        if (catEn && catEn[k] && catEn[k].labelEn && !/[\u4e00-\u9fff]/.test(String(catEn[k].labelEn))) {
          return String(catEn[k].labelEn);
        }
      }
      if (Object.prototype.hasOwnProperty.call(ZONE_KIND_EN_MAP, k)) return ZONE_KIND_EN_MAP[k];
      return k.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    }
    const bp = global && global.DDBattlefieldPrimitives;
    if (bp) {
      const cat = bp.TILE_ZONE_CATALOG || bp.TILE_ZONE_DEFS || bp.ZONE_DEFS;
      if (cat && cat[k] && cat[k].label) return cat[k].label;
    }
    if (Object.prototype.hasOwnProperty.call(ZONE_KIND_ZH_MAP, k)) return ZONE_KIND_ZH_MAP[k];
    return '';
  }

  function resolvePrimitiveDetailZh(cueKey, payload, forceEn) {
    const p = (payload && typeof payload === 'object') ? payload : {};
    const en = isEnMode(forceEn);
    if (en) {
      const directEn = p.labelEn || p.zoneLabelEn || p.nameEn
        || (p.zone && (p.zone.labelEn || p.zone.nameEn))
        || (p.link && (p.link.labelEn || p.link.nameEn))
        || (p.bomb && (p.bomb.labelEn || p.bomb.nameEn))
        || '';
      if (directEn && !/[\u4e00-\u9fff]/.test(String(directEn))) return String(directEn);
      const zKindEn = p.zoneKind || (p.zone && p.zone.kind) || p.kind || '';
      if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger' || zKindEn) {
        const bpD = global && global.DDBattlefieldPrimitives;
        const catD = bpD && (bpD.TILE_ZONE_CATALOG || bpD.TILE_ZONE_DEFS || bpD.ZONE_DEFS);
        if (catD && catD[zKindEn] && catD[zKindEn].labelEn && !/[\u4e00-\u9fff]/.test(String(catD[zKindEn].labelEn))) {
          return String(catD[zKindEn].labelEn);
        }
        if (Object.prototype.hasOwnProperty.call(ZONE_KIND_EN_MAP, zKindEn)) {
          return ZONE_KIND_EN_MAP[zKindEn];
        }
      }
      const stKeyEn = p.stance || p.newStance || p.to || p.kind || '';
      if (stKeyEn && global && global.DDBattlefieldPrimitives && global.DDBattlefieldPrimitives.STANCE_CATALOG) {
        const stMetaEn = global.DDBattlefieldPrimitives.STANCE_CATALOG[stKeyEn];
        if (stMetaEn && stMetaEn.labelEn && !/[\u4e00-\u9fff]/.test(String(stMetaEn.labelEn))) {
          return String(stMetaEn.labelEn);
        }
      }
      const lKindEn = (p.link && p.link.kind) || p.linkKind || p.kind || '';
      if (lKindEn && Object.prototype.hasOwnProperty.call(LINK_KIND_EN_MAP, lKindEn)) {
        return LINK_KIND_EN_MAP[lKindEn];
      }
      if (cueKey === 'bomb_plant' || cueKey === 'bomb_detonate') return 'Timed Bomb';
      if (cueKey === 'link_forge') return 'Tactical Link';
      if (cueKey === 'stance_morph') return 'Combat Stance';
      if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger') return 'Tactical Zone';
      return '';
    }
    const direct = p.label || p.zoneLabel || p.nameZh
      || (p.zone && (p.zone.label || p.zone.nameZh))
      || (p.link && (p.link.label || p.link.nameZh))
      || (p.bomb && (p.bomb.label || p.bomb.nameZh))
      || '';
    if (direct && !/^[a-z0-9_]+$/i.test(String(direct).trim())) return String(direct);
    const zKind = p.zoneKind || (p.zone && p.zone.kind) || p.kind || '';
    if (cueKey === 'tile_deploy' || cueKey === 'tile_trigger' || zKind) {
      const zZh = resolveZoneLabelZh(zKind, false);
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

  function formatTileZoneCalloutZh(ev, forceEn) {
    const en = isEnMode(forceEn);
    if (!ev || typeof ev !== 'object') return en ? '⚡ Zone Triggered' : '⚡ 格区触发';
    const kind = String(ev.zoneKind || ev.kind || '');
    if (en) {
      let labelEn = ev.labelEn || ev.zoneLabelEn || '';
      if (!labelEn) labelEn = resolveZoneLabelZh(kind, true);
      if (!labelEn || /[\u4e00-\u9fff]/.test(labelEn)) labelEn = 'Tactical Zone';
      return 'Zone Triggered: ' + labelEn;
    }
    let label = ev.label || ev.zoneLabel || '';
    if (!label) label = resolveZoneLabelZh(kind, false);
    if (!label) label = '战术格区';
    return '格区触发：' + label;
  }

  function formatStage2AwakenCalloutZh(ev, forceEn) {
    const en = isEnMode(forceEn);
    if (!ev || typeof ev !== 'object') return en ? '✨ Stage 2 Awakening' : '✨ 二阶觉醒';
    const s2Id = String(ev.stage2Id || ev.id || '');
    if (en) {
      let titleEn = ev.nameEn || ev.en || '';
      if (!titleEn && global && global.DDSkillEvolution && typeof global.DDSkillEvolution.getHeroStage2List === 'function') {
        const tryHeroes = ev.heroId
          ? [ev.heroId]
          : (Array.isArray(global.DD_HEROES) ? global.DD_HEROES.map(function (h) { return h && h.id; }).filter(Boolean) : []);
        for (let i = 0; i < tryHeroes.length && !titleEn; i++) {
          const list = global.DDSkillEvolution.getHeroStage2List(tryHeroes[i]) || [];
          for (let j = 0; j < list.length; j++) {
            if (list[j] && list[j].id === s2Id && (list[j].en || list[j].nameEn)) {
              titleEn = list[j].en || list[j].nameEn;
              break;
            }
          }
        }
      }
      if (!titleEn || /[\u4e00-\u9fff]/.test(titleEn)) titleEn = 'Ultimate Awakening';
      return 'Stage 2 Awakening: ' + titleEn;
    }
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
    return '二阶觉醒：' + (title.endsWith('觉醒') ? title : (title + '觉醒'));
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
