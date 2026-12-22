/**
 * Overload: Chibi-Dungeon — M5_R58 Dungeon Floor Intel & Adjacent Room Quick-Travel Bar
 * Renders #ddFloorIntelStrip inside #fullMapModal showing live floor progress, remaining
 * Treasure/Campfire/Elite/Encounter/Special POIs, active floor affix, and >=44px mobile-friendly
 * adjacent room quick-travel buttons.
 * Zero MutationObserver, zero backdrop-filter, mobile-safe layout.
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'ddFloorIntelHudStyles';
  var STRIP_ID = 'ddFloorIntelStrip';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + STRIP_ID + '{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.32);box-sizing:border-box;max-width:100%;}',
      '.dd-fi-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.dd-fi-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:700;background:rgba(30,41,59,0.9);border:1px solid rgba(148,163,184,0.28);color:#e2e8f0;white-space:nowrap;}',
      '.dd-fi-chip.goal{color:#fde047;border-color:rgba(250,204,21,0.48);}',
      '.dd-fi-chip.done{color:#86efac;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.treasure{color:#fbbf24;border-color:rgba(245,158,11,0.45);}',
      '.dd-fi-chip.camp{color:#4ade80;border-color:rgba(74,222,128,0.45);}',
      '.dd-fi-chip.elite{color:#fb7185;border-color:rgba(244,63,94,0.45);}',
      '.dd-fi-chip.special{color:#7dd3fc;border-color:rgba(56,189,248,0.4);}',
      '.dd-fi-chip.affix{color:#f5d0fe;border-color:rgba(192,132,252,0.45);background:rgba(88,28,135,0.35);}',
      '.dd-fi-adj-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}',
      '.dd-fi-adj-label{font-size:11px;font-weight:800;color:#cbd5e1;white-space:nowrap;}',
      '.dd-floor-adj-btn{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:6px 12px;border-radius:9px;border:1px solid rgba(74,222,128,0.52);background:rgba(20,83,45,0.48);color:#ecfdf5;font-size:12px;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap;}',
      '.dd-floor-adj-btn:hover{background:rgba(22,101,52,0.75);}',
      '.dd-floor-adj-btn.visited{border-color:rgba(148,163,184,0.42);background:rgba(30,41,59,0.78);color:#cbd5e1;}'
    ].join('');
    document.head.appendChild(st);
  }

  var ROOM_TYPE_EN = {
    start: 'Entrance',
    entry: 'Entrance',
    entrance: 'Entrance',
    normal: 'Battle',
    battle: 'Battle',
    elite: 'Elite',
    treasure: 'Vault',
    camp: 'Campfire',
    curio: 'Curio',
    peddler: 'Peddler',
    boss: 'Boss',
    stairs: 'Stairs'
  };

  function getRoomLabel(r, en) {
    if (!r) return en ? 'Room' : '房间';
    if (en) {
      if (r.en && !/[\u4e00-\u9fff]/.test(r.en)) return r.en;
      if (r.en_name && !/[\u4e00-\u9fff]/.test(r.en_name)) return r.en_name;
      if (r.type && ROOM_TYPE_EN[r.type]) return ROOM_TYPE_EN[r.type];
      return 'Room ' + (r.id != null ? r.id : '');
    }
    return r.zh || ('房间 ' + (r.id != null ? r.id : ''));
  }

  function computeFloorIntel(exp) {
    var e = exp || {};
    var map = e.map || {};
    var rooms = Array.isArray(map.rooms) ? map.rooms : [];
    var corridors = Array.isArray(map.corridors) ? map.corridors : [];

    var visitedRooms = 0;
    var clearedRooms = 0;
    var counts = {
      treasure: { rem: 0, tot: 0 },
      camp:     { rem: 0, tot: 0 },
      elite:    { rem: 0, tot: 0 },
      normal:   { rem: 0, tot: 0 },
      special:  { rem: 0, tot: 0 }
    };
    var goal = null;
    var byId = {};

    for (var i = 0; i < rooms.length; i++) {
      var r = rooms[i];
      if (!r) continue;
      byId[r.id] = r;
      if (r.visited) visitedRooms++;
      if (r.cleared) clearedRooms++;
      var t = r.type;
      if (t === 'treasure' || t === 'camp' || t === 'elite' || t === 'normal') {
        counts[t].tot++;
        if (!r.cleared) counts[t].rem++;
      } else if (t === 'curio' || t === 'peddler') {
        counts.special.tot++;
        if (!r.cleared) counts.special.rem++;
      } else if (t === 'boss' || t === 'stairs') {
        goal = { id: r.id, type: t, cleared: !!r.cleared, visited: !!r.visited, zh: r.zh || '', icon: r.icon || (t === 'boss' ? '👑' : '⬇️') };
      }
    }

    var adjacentRooms = [];
    if (map.inRoom !== false && typeof map.roomId === 'number') {
      var seenAdj = {};
      for (var ci = 0; ci < corridors.length; ci++) {
        var c = corridors[ci];
        if (!c) continue;
        var nextId = null;
        if (c.from === map.roomId) nextId = c.to;
        else if (c.to === map.roomId) nextId = c.from;
        if (nextId !== null && !seenAdj[nextId] && byId[nextId]) {
          seenAdj[nextId] = true;
          var nr = byId[nextId];
          adjacentRooms.push({
            id: nr.id,
            type: nr.type,
            zh: nr.zh || ('Room ' + nr.id),
            en: nr.en || nr.en_name || '',
            icon: nr.icon || '🚪',
            visited: !!nr.visited,
            cleared: !!nr.cleared
          });
        }
      }
    }

    return {
      floor: Number(e.floor || 1),
      totalFloors: Number(e.totalFloors || 1),
      totalRooms: rooms.length,
      visitedRooms: visitedRooms,
      clearedRooms: clearedRooms,
      counts: counts,
      goal: goal,
      affix: map.affix || null,
      inRoom: map.inRoom !== false,
      curRoomId: typeof map.roomId === 'number' ? map.roomId : 0,
      adjacentRooms: adjacentRooms
    };
  }

  function renderFloorIntelHtml(exp, isEn) {
    var en = !!isEn;
    var intel = computeFloorIntel(exp);

    var topChips = [
      '<span class="dd-fi-chip">🗺️ ' + (en
        ? ('Floor ' + intel.floor + '/' + intel.totalFloors + ' · Cleared ' + intel.clearedRooms + '/' + intel.totalRooms)
        : ('第 ' + intel.floor + '/' + intel.totalFloors + ' 层 · 已清 ' + intel.clearedRooms + '/' + intel.totalRooms + ' 房')) + '</span>'
    ];
    if (intel.goal) {
      var goalText;
      if (intel.goal.type === 'boss') {
        goalText = intel.goal.cleared
          ? (en ? '✅ Boss Defeated' : '✅ 首领已讨伐')
          : (en ? '👑 Boss Active' : '👑 首领待讨伐');
      } else {
        goalText = intel.goal.cleared
          ? (en ? '✅ Stairs Reached' : '✅ 阶梯已开启')
          : (en ? '⬇️ Stairs Ahead' : '⬇️ 下层阶梯待抵达');
      }
      topChips.push('<span class="dd-fi-chip ' + (intel.goal.cleared ? 'done' : 'goal') + '">' + escHtml(goalText) + '</span>');
    }
    if (intel.affix && (intel.affix.zh || intel.affix.en)) {
      var afName = en ? (intel.affix.en || intel.affix.nameEn || intel.affix.id || 'Floor Affix') : (intel.affix.zh || intel.affix.en);
      var afDesc = en ? (intel.affix.descEn || intel.affix.desc || '') : (intel.affix.desc || '');
      topChips.push('<span class="dd-fi-chip affix" title="' + escHtml(afDesc) + '">' + escHtml(afName) + '</span>');
    }

    var poiChips = [
      { cls: 'treasure', ico: '🎁', zh: '宝库', en: 'Vault', c: intel.counts.treasure },
      { cls: 'camp',     ico: '🏕️', zh: '篝火', en: 'Camp',  c: intel.counts.camp },
      { cls: 'elite',    ico: '💀', zh: '精英', en: 'Elite', c: intel.counts.elite },
      { cls: '',         ico: '⚔️', zh: '遭遇', en: 'Fight', c: intel.counts.normal },
      { cls: 'special',  ico: '🏛️', zh: '奇遇/游商', en: 'Curio/Shop', c: intel.counts.special }
    ].filter(function (p) { return p.c && p.c.tot > 0; }).map(function (p) {
      var done = p.c.rem === 0;
      var lbl = en
        ? (p.ico + ' ' + p.en + ' ' + p.c.rem + '/' + p.c.tot)
        : (p.ico + ' ' + p.zh + (done ? ' 已清' : (' 剩 ' + p.c.rem + '/' + p.c.tot)));
      return '<span class="dd-fi-chip ' + (done ? 'done' : p.cls) + '">' + escHtml(lbl) + '</span>';
    });

    var adjHtml = '';
    if (intel.adjacentRooms.length) {
      var btns = intel.adjacentRooms.map(function (r) {
        var tag = r.cleared ? (en ? 'Cleared' : '已清') : (r.visited ? (en ? 'Visited' : '已探') : (en ? 'New' : '未探'));
        var arrow = r.visited ? '↩' : '➡';
        var rLbl = getRoomLabel(r, en);
        var btnAria = en ? ('Quick move to ' + rLbl + ' (' + tag + ')') : ('快速前往' + rLbl + '（' + tag + '）');
        return '<button type="button" class="dd-floor-adj-btn' + (r.visited ? ' visited' : '') + '" data-intel-room="' + r.id + '" aria-label="' + escHtml(btnAria) + '">' +
          arrow + ' ' + escHtml(r.icon) + ' ' + escHtml(rLbl) + ' (' + escHtml(tag) + ')' +
        '</button>';
      }).join('');
      adjHtml = '<div class="dd-fi-adj-row"><span class="dd-fi-adj-label">' + (en ? 'Quick Move:' : '相邻直达：') + '</span>' + btns + '</div>';
    }

    return (
      '<div class="dd-fi-row">' + topChips.join('') + '</div>' +
      (poiChips.length ? '<div class="dd-fi-row">' + poiChips.join('') + '</div>' : '') +
      adjHtml
    );
  }

  function mountFloorIntel(exp, isEn, onSelectRoom) {
    if (typeof document === 'undefined') return false;
    var modal = document.getElementById('fullMapModal');
    var svg = document.getElementById('fullMapSvg');
    if (!modal || !svg || !svg.parentNode || !svg.parentNode.parentNode) return false;
    injectStyles();

    var box = svg.parentNode.parentNode;
    var strip = document.getElementById(STRIP_ID);
    if (!strip) {
      strip = document.createElement('div');
      strip.id = STRIP_ID;
      box.insertBefore(strip, svg.parentNode);
    }
    strip.setAttribute('role', 'region');
    strip.setAttribute('aria-label', isEn ? 'Floor intel and adjacent room quick travel' : '楼层情报与相邻房间直达');
    strip.innerHTML = renderFloorIntelHtml(exp, isEn);

    if (typeof onSelectRoom === 'function') {
      var btns = strip.querySelectorAll('[data-intel-room]');
      for (var i = 0; i < btns.length; i++) {
        (function (btn) {
          btn.onclick = function () {
            var rid = Number(btn.getAttribute('data-intel-room'));
            if (!isNaN(rid)) {
              try { if (global.DDAudioSfx && typeof global.DDAudioSfx.playSfx === 'function') global.DDAudioSfx.playSfx('door_open', { gainScale: 0.72 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
              onSelectRoom(rid);
            }
          };
        })(btns[i]);
      }
    }
    return true;
  }

  global.DDFloorIntelHud = {
    version: 'm5_r58',
    computeFloorIntel: computeFloorIntel,
    renderFloorIntelHtml: renderFloorIntelHtml,
    mountFloorIntel: mountFloorIntel
  };
})(typeof window !== 'undefined' ? window : globalThis);
