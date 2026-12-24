/* M5_R41 Module 2/3: Dungeon Map, Corridor & Combat Setup */
  function createDungeonMap(regionId, floorNum, totalFloors, dailySeedSpec) {
    const fl = floorNum || 1, tot = totalFloors || 3, reg = DD_REGION_BY_ID[regionId];
    const _mapRng = (dailySeedSpec && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.createSeededRng === 'function')
      ? window.DDDailySeedAndShare.createSeededRng(dailySeedSpec.seedCode + ':MAP:F' + fl)
      : Math.random;
    const pickCurio = () => reg.curios[Math.floor(_mapRng() * reg.curios.length)];
    const rInt = (lo, hi) => lo + Math.floor(_mapRng() * (hi - lo + 1));
    const rFloat = (lo, hi) => lo + _mapRng() * (hi - lo);

    // 1. Procedural topology generator with 5 distinct archetypes & variable room distances
    const targetRooms = tot === 1 ? rInt(8, 10) : (tot === 2 ? rInt(10, 12) : rInt(11, 13));
    const ARCHETYPES = ['spine_branches', 'crossroads', 'ring_cloister', 'twin_wings', 'procedural_walk'];
    const topology = ARCHETYPES[Math.floor(_mapRng() * ARCHETYPES.length)];

    function segsIntersect(a, b, c, d) {
      if (a.id === c.id || a.id === d.id || b.id === c.id || b.id === d.id) return false;
      const ccw = (p1, p2, p3) => (p3.gy - p1.gy) * (p2.gx - p1.gx) > (p2.gy - p1.gy) * (p3.gx - p1.gx);
      return (ccw(a, c, d) !== ccw(b, c, d)) && (ccw(a, b, c) !== ccw(a, b, d));
    }

    function dist2d(a, b) {
      return Math.hypot((b.gx - a.gx), (b.gy - a.gy));
    }

    function buildProceduralGraph(arch, count) {
      const nodes = [];
      const edges = [];
      const edgeSet = new Set();
      const addNode = (gx, gy) => {
        const id = nodes.length;
        nodes.push({ id, gx: Number(gx.toFixed(2)), gy: Number(gy.toFixed(2)) });
        return id;
      };
      const hasEdge = (u, v) => edgeSet.has(u < v ? `${u}_${v}` : `${v}_${u}`);
      const addEdge = (u, v, checkCross) => {
        if (u === v || u < 0 || v < 0 || u >= nodes.length || v >= nodes.length || hasEdge(u, v)) return false;
        if (checkCross) {
          for (let i = 0; i < edges.length; i++) {
            const [eu, ev] = edges[i];
            if (segsIntersect(nodes[u], nodes[v], nodes[eu], nodes[ev])) return false;
          }
        }
        edgeSet.add(u < v ? `${u}_${v}` : `${v}_${u}`);
        edges.push([u, v]);
        return true;
      };
      const tooClose = (gx, gy, minSep) => nodes.some(n => Math.hypot(n.gx - gx, n.gy - gy) < minSep);
      const stepLens = [1.15, 1.55, 2.15, 2.75];
      const pickStep = (bias) => {
        if (bias === 'short') return rFloat(1.08, 1.32);
        if (bias === 'long') return rFloat(2.35, 3.05);
        return stepLens[Math.floor(_mapRng() * stepLens.length)] * rFloat(0.92, 1.08);
      };

      if (arch === 'spine_branches') {
        // Winding main spine with deliberately varied short/medium/long steps + asymmetric side wings
        const spineLen = Math.max(5, Math.min(7, count - 3));
        let cx = 0, cy = rFloat(1.4, 2.2);
        addNode(cx, cy);
        for (let i = 1; i < spineLen; i++) {
          const bias = i === 1 ? 'short' : (i % 2 === 0 ? 'long' : 'med');
          const dx = pickStep(bias);
          const dy = rFloat(-0.65, 0.65);
          cx += dx;
          cy = Math.max(0.5, Math.min(3.3, cy + dy));
          addNode(cx, cy);
          addEdge(i - 1, i, false);
        }
        let guard = 0;
        while (nodes.length < count && guard < 80) {
          guard++;
          const hostIdx = rInt(1, Math.min(nodes.length - 1, spineLen - 1));
          const host = nodes[hostIdx];
          const side = (_mapRng() < 0.5 ? -1 : 1);
          const distY = (_mapRng() < 0.45 ? rFloat(1.05, 1.32) : rFloat(1.75, 2.55));
          const nx = host.gx + rFloat(-0.45, 0.75);
          const ny = host.gy + side * distY;
          if (!tooClose(nx, ny, 1.02)) {
            const nid = addNode(nx, ny);
            addEdge(hostIdx, nid, true);
            if (nodes.length < count && _mapRng() < 0.45) {
              const nx2 = nx + pickStep(_mapRng() < 0.5 ? 'short' : 'long') * (_mapRng() < 0.7 ? 1 : -0.6);
              const ny2 = ny + rFloat(-0.35, 0.35);
              if (!tooClose(nx2, ny2, 1.02)) {
                const nid2 = addNode(nx2, ny2);
                addEdge(nid, nid2, true);
              }
            }
          }
        }
      } else if (arch === 'crossroads') {
        // West entrance -> Central Hub -> 3-4 arms of distinct lengths
        addNode(0, 2.0);
        const hubX = rFloat(1.15, 1.45);
        addNode(hubX, 2.0 + rFloat(-0.2, 0.2));
        addEdge(0, 1, false);
        const arms = [
          { dx: 1.0, dy: 0.0, len: rInt(2, 3), bias: 'long' },
          { dx: 0.25, dy: -1.0, len: rInt(1, 2), bias: 'short' },
          { dx: 0.35, dy: 1.0, len: rInt(1, 2), bias: 'med' },
          { dx: 0.85, dy: -0.55, len: 2, bias: 'med' },
          { dx: 0.85, dy: 0.55, len: 2, bias: 'long' },
        ];
        for (let a = 0; a < arms.length && nodes.length < count; a++) {
          let prev = 1;
          for (let s = 0; s < arms[a].len && nodes.length < count; s++) {
            const step = pickStep(s === 0 ? arms[a].bias : (s % 2 === 1 ? 'short' : 'long'));
            const p = nodes[prev];
            const nx = p.gx + arms[a].dx * step + rFloat(-0.2, 0.2);
            const ny = p.gy + arms[a].dy * step + rFloat(-0.2, 0.2);
            if (!tooClose(nx, ny, 1.02)) {
              const nid = addNode(nx, ny);
              addEdge(prev, nid, true);
              prev = nid;
            }
          }
        }
      } else if (arch === 'ring_cloister') {
        // Entrance -> Oval Cloister Ring (5-7 nodes with uneven spacing) + outer spurs
        const ringN = Math.min(7, Math.max(5, count - 3));
        const rx = rFloat(2.4, 3.2), ry = rFloat(1.45, 1.95);
        const cx = rx + rFloat(1.2, 1.6), cy = ry + 0.5;
        addNode(0, cy);
        const ringIds = [];
        for (let i = 0; i < ringN; i++) {
          const ang = Math.PI + (2 * Math.PI * i) / ringN + rFloat(-0.18, 0.18);
          const nx = cx + Math.cos(ang) * rx * rFloat(0.88, 1.12);
          const ny = cy + Math.sin(ang) * ry * rFloat(0.88, 1.12);
          ringIds.push(addNode(nx, ny));
        }
        addEdge(0, ringIds[0], false);
        for (let i = 0; i < ringIds.length; i++) {
          addEdge(ringIds[i], ringIds[(i + 1) % ringIds.length], false);
        }
        let guard = 0;
        while (nodes.length < count && guard < 60) {
          guard++;
          const host = nodes[ringIds[rInt(1, ringIds.length - 1)]];
          const vx = host.gx - cx, vy = host.gy - cy;
          const vlen = Math.hypot(vx, vy) || 1;
          const sp = pickStep(_mapRng() < 0.5 ? 'short' : 'long');
          const nx = host.gx + (vx / vlen) * sp;
          const ny = host.gy + (vy / vlen) * sp;
          if (!tooClose(nx, ny, 1.02)) {
            const nid = addNode(nx, ny);
            addEdge(host.id, nid, true);
          }
        }
      } else if (arch === 'twin_wings') {
        // Entrance splits into Upper Wing & Lower Wing at asymmetric distances, converging on far sanctum
        addNode(0, 1.8);
        const wingCount = Math.max(3, Math.floor((count - 2) / 2));
        const upper = [], lower = [];
        let ux = 0, lx = 0;
        for (let i = 0; i < wingCount && nodes.length < count - 1; i++) {
          ux += pickStep(i % 2 === 0 ? 'short' : 'long');
          const uy = rFloat(0.35, 0.95);
          const uid = addNode(ux, uy);
          upper.push(uid);
          addEdge(i === 0 ? 0 : upper[i - 1], uid, false);

          if (nodes.length < count - 1) {
            lx += pickStep(i % 2 === 0 ? 'long' : 'short');
            const ly = rFloat(2.65, 3.35);
            const lid = addNode(lx, ly);
            lower.push(lid);
            addEdge(i === 0 ? 0 : lower[i - 1], lid, false);
          }
        }
        const farX = Math.max(ux, lx) + pickStep('med');
        const endId = addNode(farX, 1.8 + rFloat(-0.25, 0.25));
        if (upper.length) addEdge(upper[upper.length - 1], endId, false);
        if (lower.length) addEdge(lower[lower.length - 1], endId, false);
        // Optional cross-bridge between wings
        if (upper.length >= 2 && lower.length >= 2) {
          addEdge(upper[1], lower[1], true);
        }
      } else {
        // procedural_walk: organic lattice growth with variable step lengths (1.1 to 2.9)
        addNode(0, 1.8);
        const dirs = [
          [1, 0], [1, 0], [1, -0.7], [1, 0.7], [0.2, -1], [0.2, 1], [-0.4, -0.9], [-0.4, 0.9]
        ];
        let guard = 0;
        while (nodes.length < count && guard < 180) {
          guard++;
          const host = nodes[Math.floor(_mapRng() * nodes.length)];
          const d = dirs[Math.floor(_mapRng() * dirs.length)];
          const dlen = Math.hypot(d[0], d[1]) || 1;
          const step = pickStep(_mapRng() < 0.35 ? 'short' : (_mapRng() < 0.65 ? 'long' : 'med'));
          const nx = host.gx + (d[0] / dlen) * step;
          const ny = host.gy + (d[1] / dlen) * step;
          if (nx < -0.5 || nx > 10.5 || ny < -0.2 || ny > 4.2) continue;
          if (!tooClose(nx, ny, 1.05)) {
            const nid = addNode(nx, ny);
            addEdge(host.id, nid, true);
          }
        }
      }

      // Fill any remaining nodes if target count not yet reached
      let fillGuard = 0;
      while (nodes.length < count && fillGuard < 120) {
        fillGuard++;
        const host = nodes[rInt(0, nodes.length - 1)];
        const ang = _mapRng() * Math.PI * 2;
        const step = pickStep(fillGuard % 2 === 0 ? 'short' : 'long');
        const nx = host.gx + Math.cos(ang) * step;
        const ny = host.gy + Math.sin(ang) * step;
        if (!tooClose(nx, ny, 1.02)) {
          const nid = addNode(nx, ny);
          addEdge(host.id, nid, true);
        }
      }

      // Add 1-2 extra non-crossing loop corridors between nearby rooms for tactical routing
      const extraLoops = rInt(1, 2);
      let addedLoops = 0;
      const candPairs = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (hasEdge(i, j)) continue;
          const d = dist2d(nodes[i], nodes[j]);
          if (d >= 1.05 && d <= 2.95) candPairs.push({ u: i, v: j, d });
        }
      }
      for (let i = candPairs.length - 1; i > 0; i--) {
        const j = Math.floor(_mapRng() * (i + 1));
        [candPairs[i], candPairs[j]] = [candPairs[j], candPairs[i]];
      }
      for (let i = 0; i < candPairs.length && addedLoops < extraLoops; i++) {
        if (addEdge(candPairs[i].u, candPairs[i].v, true)) addedLoops++;
      }

      // Random vertical flip for extra visual variety
      if (_mapRng() < 0.5) {
        const maxY = Math.max(...nodes.map(n => n.gy));
        nodes.forEach(n => { n.gy = Number((maxY - n.gy).toFixed(2)); });
      }

      return { nodes, edges };
    }

    const { nodes: coords, edges: edgePairs } = buildProceduralGraph(topology, targetRooms);

    // 2. BFS from Room 0 to verify 100% connectivity & pick furthest room for Boss / Stairs
    const adjList = coords.map(() => []);
    edgePairs.forEach(([u, v]) => { adjList[u].push(v); adjList[v].push(u); });
    const bfsDist = new Array(coords.length).fill(-1);
    bfsDist[0] = 0;
    const q = [0];
    while (q.length) {
      const cur = q.shift();
      for (const nxt of adjList[cur]) {
        if (bfsDist[nxt] === -1) { bfsDist[nxt] = bfsDist[cur] + 1; q.push(nxt); }
      }
    }
    // Safety connect any unreachable node (should never happen, defensive guard)
    for (let i = 1; i < coords.length; i++) {
      if (bfsDist[i] === -1) {
        let best = 0, bestD = Infinity;
        for (let j = 0; j < coords.length; j++) {
          if (bfsDist[j] !== -1) {
            const d = dist2d(coords[i], coords[j]);
            if (d < bestD) { bestD = d; best = j; }
          }
        }
        edgePairs.push([best, i]);
        adjList[best].push(i); adjList[i].push(best);
        bfsDist[i] = bfsDist[best] + 1;
      }
    }
    let goalRoomId = coords.length - 1;
    let bestScore = -1;
    for (let i = 1; i < coords.length; i++) {
      const sc = bfsDist[i] * 100 + dist2d(coords[0], coords[i]);
      if (sc > bestScore) { bestScore = sc; goalRoomId = i; }
    }

    // 3. Assign room roles (Entrance at 0, Boss/Stairs at furthest goalRoomId, shuffled middle rooms)
    const isFinalFloor = fl >= tot;
    const startSpec = { type: 'start', zh: `第${fl}层入口`, en: `Floor ${fl} Entrance`, icon: '入', iconEn: 'IN', visited: true, cleared: true };
    const goalSpec = isFinalFloor
      ? { type: 'boss',   zh: '区域首领圣殿',    en: 'Boss Sanctum', icon: '王', iconEn: 'BS' }
      : { type: 'stairs', zh: `通往第${fl+1}层阶梯`, en: `Stairs to F${fl+1}`, icon: '⬇️' };
    const baseMidPool = [
      { type: 'normal',   zh: '前哨战室',   en: 'Outpost Chamber',   icon: '战', iconEn: 'BT' },
      { type: 'treasure', zh: '秘宝宝库',   en: 'Relic Vault',       icon: '宝', iconEn: 'TR' },
      { type: 'curio',    zh: '古代祭坛',   en: 'Ancient Altar',     icon: '祭', iconEn: 'AL' },
      { type: 'normal',   zh: '回廊交汇',   en: 'Corridor Junction', icon: '战', iconEn: 'BT' },
      { type: 'peddler',  zh: '地牢游商',   en: 'Dungeon Peddler',   icon: '商', iconEn: 'SH' },
      { type: 'elite',    zh: '精英伏击室', en: 'Elite Ambush',      icon: '危', iconEn: 'EL' },
      { type: 'camp',     zh: '篝火休整室', en: 'Campfire Rest',     icon: '营', iconEn: 'CP' },
      { type: 'normal',   zh: '中枢石厅',   en: 'Central Stone Hall',icon: '战', iconEn: 'BT' },
      { type: 'elite',    zh: '深渊守卫',   en: 'Abyssal Guard',     icon: '危', iconEn: 'EL' },
      { type: 'treasure', zh: '远古藏宝库', en: 'Ancient Treasury',  icon: '宝', iconEn: 'TR' },
      { type: 'curio',    zh: '幽影秘匣室', en: 'Shadow Reliquary',  icon: '祭', iconEn: 'AL' },
      { type: 'normal',   zh: '裂隙前厅',   en: 'Rift Antechamber',  icon: '战', iconEn: 'BT' },
    ];
    const midNeeded = Math.max(0, coords.length - 2);
    const midSpecs = baseMidPool.slice(0, midNeeded);
    if (dailySeedSpec && dailySeedSpec.mutator && dailySeedSpec.mutator.id === 'relic_feast') {
      const _nIdx = midSpecs.findIndex(r => r.type === 'normal');
      if (_nIdx !== -1) midSpecs[_nIdx] = { type: 'elite', zh: '秘宝精英室', en: 'Relic Elite Hall', icon: '危', iconEn: 'EL' };
    }
    for (let i = midSpecs.length - 1; i > 0; i--) {
      const j = Math.floor(_mapRng() * (i + 1));
      [midSpecs[i], midSpecs[j]] = [midSpecs[j], midSpecs[i]];
    }
    let midPtr = 0;
    const rooms = coords.map((c) => {
      const sp = c.id === 0 ? startSpec : (c.id === goalRoomId ? goalSpec : midSpecs[midPtr++ % midSpecs.length]);
      return {
        id: c.id, gx: c.gx, gy: c.gy,
        type: sp.type, zh: sp.zh, en: sp.en, icon: sp.icon, iconEn: sp.iconEn,
        visited: !!sp.visited, cleared: !!sp.cleared,
        curio: pickCurio(),
      };
    });

    const FLOOR_AFFIXES = [
      { id: 'bloodmoon', zh: '🩸 血月狂潮', en: '🩸 Bloodmoon Surge', desc: '全员伤害+15%，精英/首领掉率+30%', descEn: 'All DMG +15%, Elite/Boss drops +30%' },
      { id: 'fog',       zh: '🌫️ 幽雾迷宫', en: '🌫️ Shrouded Labyrinth', desc: '火把消耗+20%，全队暴击率+18%', descEn: 'Torch drain +20%, Party CRIT +18%' },
      { id: 'rift',      zh: '⚡ 超载裂隙', en: '⚡ Overload Rift', desc: '元素反应伤害+35%，敌方速度+2', descEn: 'Elemental Reactions +35%, Enemy SPD +2' },
      { id: 'greed',     zh: '👑 贪婪深渊', en: '👑 Abyss of Greed', desc: '金币收益+45%，敌方生命+15%', descEn: 'Gold gain +45%, Enemy HP +15%' },
    ];
    const affix = fl >= 2 ? FLOOR_AFFIXES[Math.floor(_mapRng() * FLOOR_AFFIXES.length)] : null;
    const nextAffix = !isFinalFloor ? FLOOR_AFFIXES[Math.floor(_mapRng() * FLOOR_AFFIXES.length)] : null;

    // 4. Distance-driven corridor tile count (2-6 tiles strictly correlated with room distance)
    const edgeDists = edgePairs.map(([u, v]) => dist2d(rooms[u], rooms[v]));
    const minEdgeD = Math.min(...edgeDists);
    const maxEdgeD = Math.max(...edgeDists);
    const spanD = Math.max(0.01, maxEdgeD - minEdgeD);

    function computeTileCountFromDist(d) {
      // Blend absolute geometric distance with relative rank within this floor so every map has 2-6 tile variety
      const norm = (d - minEdgeD) / spanD;
      let steps;
      if (d <= 1.32) steps = norm < 0.25 ? 2 : 3;
      else if (d <= 1.85) steps = norm < 0.45 ? 3 : 4;
      else if (d <= 2.45) steps = norm < 0.7 ? 4 : 5;
      else steps = norm > 0.8 ? 6 : 5;
      if (tot === 1) steps = Math.max(2, Math.min(5, steps));
      return Math.max(2, Math.min(6, steps));
    }

    const rawCounts = edgeDists.map(computeTileCountFromDist);
    // Guarantee visible in-map corridor length variety (>= 3 distinct lengths when >= 5 corridors exist)
    if (edgePairs.length >= 5 && new Set(rawCounts).size < 3) {
      const order = edgeDists.map((d, i) => ({ i, d })).sort((a, b) => a.d - b.d);
      rawCounts[order[0].i] = 2;
      rawCounts[order[Math.floor(order.length / 2)].i] = 4;
      rawCounts[order[order.length - 1].i] = tot === 1 ? 5 : 6;
    }

    const eventPool = ['battle', 'curio', 'trap', 'obstacle', 'battle', 'curio'];
    const _shortEntryPool = ['battle', 'curio', 'battle', 'trap', 'battle'];
    function rollCorridorTiles(edgeIdx, tileCount, touchesStart) {
      const out = new Array(tileCount).fill('empty');
      // Length-balanced event budget so short corridors don't chain-block & long corridors stay engaging
      const maxEvents = tileCount <= 2 ? 1 : (tileCount === 3 ? 1 : (tileCount === 4 ? 2 : (tileCount === 5 ? 2 : 3)));
      let placed = 0, obstacles = 0;
      for (let i = 0; i < tileCount; i++) {
        if (touchesStart && i === 0) { out[i] = 'empty'; continue; }
        if (tot === 1 && touchesStart && edgeIdx === 0 && i === 1) {
          out[i] = _shortEntryPool[(fl + Math.floor(_mapRng() * _shortEntryPool.length)) % _shortEntryPool.length];
          placed++;
          continue;
        }
        if (placed >= maxEvents) continue;
        // Spread events smoothly across corridor length
        const pEvent = tileCount <= 3 ? 0.55 : (tileCount === 4 ? 0.48 : 0.44);
        if (_mapRng() < pEvent) {
          let ev = eventPool[(edgeIdx * 3 + i * 5 + fl * 2 + Math.floor(_mapRng() * eventPool.length)) % eventPool.length];
          // Avoid back-to-back battles or multiple obstacles in one corridor
          if (ev === 'obstacle' && (obstacles >= 1 || tileCount <= 2)) ev = 'curio';
          if (ev === 'battle' && i > 0 && out[i - 1] === 'battle') ev = 'empty';
          if (ev !== 'empty') {
            out[i] = ev;
            placed++;
            if (ev === 'obstacle') obstacles++;
          }
        }
      }
      // Ensure non-start corridors of length >= 3 have at least 1 interactive tile
      if (!touchesStart && placed === 0 && tileCount >= 3) {
        const mid = Math.floor(tileCount / 2);
        out[mid] = _mapRng() < 0.5 ? 'curio' : 'battle';
      }
      return out;
    }

    const corridors = edgePairs.map(([from, to], idx) => {
      const tileCount = rawCounts[idx];
      const d = Number(edgeDists[idx].toFixed(2));
      const tiles = rollCorridorTiles(idx, tileCount, from === 0 || to === 0).map((t, ti) => ({
        idx: ti, type: t, resolved: t === 'empty', visited: false, scouted: ti === 0,
        curio: t === 'curio' ? pickCurio() : null,
      }));
      return { id: `c_${from}_${to}`, from, to, distance: d, tileCount: tiles.length, tiles };
    });

    return {
      rooms, corridors, topology, affix, nextAffix,
      inRoom: true, roomId: 0, corridorId: null, tileIdx: 0, dir: 1, destRoomId: null, originRoomId: 0,
    };
  }

  function getAdjacentLinks(map, roomId) {
    const out = [];
    map.corridors.forEach(c => {
      if (c.from === roomId) out.push({ corridor: c, targetRoomId: c.to, dir: 1 });
      else if (c.to === roomId) out.push({ corridor: c, targetRoomId: c.from, dir: -1 });
    });
    return out;
  }

  function showBanner(text, crimson = false) {
    const el = document.getElementById('narrationBanner');
    el.textContent = text;
    el.className = crimson ? 'show crimson' : 'show'; if (window.DDEvents) DDEvents.emit('banner:show', { text, crimson });
    if (bannerTimer) clearTimeout(bannerTimer);
    const dur = Math.max(2200, Math.min(4800, 1200 + String(text || '').length * 65));
    bannerTimer = setTimeout(() => { el.className = ''; }, dur);
  }

  // ===== HAMLET VIEWS =====
    function getHeroDmgRange(h) {
    const st = (h && h.stats) || h || {};
    let lo = 6, hi = 12;
    if (Array.isArray(st.dmg) && st.dmg.length >= 2) { lo = st.dmg[0]; hi = st.dmg[1]; }
    else if (typeof h.dmgMin === 'number' && typeof h.dmgMax === 'number') { lo = h.dmgMin; hi = h.dmgMax; }
    else {
      const base = Math.max(5, Math.round(((st.maxHp || 32) * 0.14) + ((st.spd || 5) * 0.6)));
      lo = base; hi = Math.round(base * 1.65);
    }
    if (h && h.equipment && typeof computeEquipmentBonuses === 'function') {
      const b = computeEquipmentBonuses(h.equipment, h.enhanceMap);
      const mult = 1 + ((b && b.dmgPct) ? b.dmgPct / 100 : 0);
      lo = Math.max(1, Math.round(lo * mult));
      hi = Math.max(lo + 1, Math.round(hi * mult));
    }
    if (h && h.isDegraded) { lo = Math.max(3, Math.round(lo * 0.72)); hi = Math.max(lo + 1, Math.round(hi * 0.72)); }
    return `${lo}-${hi}`;
  }

  function clearStageCalloutLayer() {
    const l = document.getElementById('stageCalloutLayer');
    if (l) l.innerHTML = '';
  }

  function resetDungeonRuntimeTimers() {
    dungeonSessionEpoch++;
    if (autoExploreTimer) { clearTimeout(autoExploreTimer); autoExploreTimer = null; }
    if (typeof walkAnimTimer !== 'undefined' && walkAnimTimer) { clearTimeout(walkAnimTimer); walkAnimTimer = null; }
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    if (window._pdDemoAllTimer) { clearInterval(window._pdDemoAllTimer); window._pdDemoAllTimer = null; }
    if (window._pdDemoSingleTimer) { clearTimeout(window._pdDemoSingleTimer); window._pdDemoSingleTimer = null; }
    if (typeof _eqSearchTimer !== 'undefined' && _eqSearchTimer) { clearTimeout(_eqSearchTimer); _eqSearchTimer = null; }
    if (typeof _vfxParticles !== 'undefined' && Array.isArray(_vfxParticles)) _vfxParticles.length = 0;
    autoMode = false;
    animBusy = false; window.__ddAnimBusy = false; window._ddStepSeq = (window._ddStepSeq || 0) + 1; { const _sp0 = document.getElementById('actionSpotlight'), _fl0 = document.getElementById('combatFlashOverlay'); if (_sp0) _sp0.classList.remove('on','crit-vignette','stress-vignette'); if (_fl0) _fl0.className = ''; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true); }
    window._pendingCombatStart = false;
    selectedSkillId = null;
    armedAoeSkillId = null;
    const _ab = document.getElementById('btnAutoToggle');
    if (_ab) { _ab.classList.remove('active'); _ab.textContent = I18N[G.lang || 'zh'].autoOff; }
  }

  function showHamlet(subTab) {
    if (window.DDAudioSfx && typeof window.DDAudioSfx.setBgmMode === 'function') window.DDAudioSfx.setBgmMode('explore', 1.4);
    clearStageCalloutLayer();
    try {
      const mth = document.getElementById('ddMechToastHost'); if (mth) mth.innerHTML = '';
      const ct = document.getElementById('ddCoachToast'); if (ct) ct.classList.remove('visible');
      if (typeof window._ddClearSettlementOverlay === 'function') window._ddClearSettlementOverlay();
      const shp = document.getElementById('ddStatusHoverPop'); if (shp) { shp.classList.remove('visible'); shp.setAttribute('aria-hidden', 'true'); }
      const tt = document.getElementById('ddTouchTooltip'); if (tt) tt.classList.remove('open');
      const bw = document.getElementById('bossHpBarWrap'); if (bw) bw.classList.add('hidden');
      const fs = document.getElementById('ddFormulaStrip'); if (fs) fs.classList.remove('visible');
      if (window.DDEvents && typeof window.DDEvents.emit === 'function') window.DDEvents.emit('ui:clear_dungeon_overlays', { reason: 'showHamlet' });
    } catch (_eClr) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_eClr); }
    resetDungeonRuntimeTimers(); if (!G.exp || !G.exp.map) renderDungeonGridMap();
    document.getElementById('dungeonView').classList.add('hidden');
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    const _nb = document.getElementById('narrationBanner');
    if (_nb) { _nb.className = ''; _nb.textContent = ''; }
    document.getElementById('hamletView').classList.remove('hidden');
    document.getElementById('tabResumeDungeon').classList.toggle('hidden', !G.exp);
    invalidateHamletTabs();
    updateHamletHud();
    switchHamletTab(subTab || 'secStagecoach');
  }

  function showDungeon() {
    document.getElementById('hamletView').classList.add('hidden');
    document.getElementById('dungeonView').classList.remove('hidden');
    document.documentElement.style.setProperty('--anim-speed', String(speedMult));
    if (!combat && G.exp && G.exp.activeCombat && G.exp.activeCombat.status === 'ongoing' && DDCombat.rehydrateCombatState) {
      try {
        combat = DDCombat.rehydrateCombatState(G.exp.activeCombat);
        if (combat) {
          combat.reactionsByKey = DD_RX_BY_KEY;
          combat.modSettings = getModSettings();
          if (Array.isArray(combat.turnQueue)) {
            while (combat.turnQueue.length) {
              const _tok = combat.turnQueue[0];
              const _u = (combat.heroes || []).find(x => x.uid === _tok.uid) || (combat.enemies || []).find(x => x.uid === _tok.uid);
              if (!_u || _u.dead || _u.isCorpse) combat.turnQueue.shift();
              else break;
            }
          }
          const _resumedHero = (combat.turnQueue && combat.turnQueue.length)
            ? (combat.heroes || []).find(x => !x.dead && x.uid === combat.turnQueue[0].uid)
            : null;
          if (_resumedHero) {
            combat.currentTurn = combat.turnQueue[0];
            inspectHeroUid = _resumedHero.uid;
          } else if (Array.isArray(combat.heroes) && !combat.heroes.some(x => x.uid === inspectHeroUid)) {
            const _aliveH = combat.heroes.find(x => !x.dead) || combat.heroes[0];
            if (_aliveH) inspectHeroUid = _aliveH.uid;
          }
          selectedSkillId = null;
          armedAoeSkillId = null;
          showBanner(isEn() ? 'Resumed active battle!' : '已恢复中断中的战斗！');
          scheduleSafe(() => runUntilHeroTurnAnimated(), 260);
        }
      } catch (e) {
        combat = null;
        G.exp.activeCombat = null;
        showBanner(isEn() ? 'Saved battle state corrupted; returned to dungeon room.' : '战斗恢复状态异常，已安全退回房间！', true);
      }
    }
    setMobileHudCol(combat ? 'hudLeftCol' : 'hudRightCol');
    if (window.__DD_WAKE_STAGE_RAF__) window.__DD_WAKE_STAGE_RAF__();
    renderDungeonAll();
  }

  let _hamletLastPrepSecId = 'secGuild';
  function switchHamletTab(secId) {
    const map = { secStagecoach: 'tabStagecoach', secBlacksmith: 'tabBlacksmith', secGuild: 'tabGuild', secTavern: 'tabTavern', secSanitarium: 'tabSanitarium', secExpedition: 'tabExpedition' };
    const prepSecs = { secGuild: true, secTavern: true, secSanitarium: true };
    if (!map[secId]) return;
    const prepSub = document.getElementById('hamletPrepSubnav');
    const prepHub = document.getElementById('tabPrepHub');
    if (prepSecs[secId]) {
      _hamletLastPrepSecId = secId;
      if (prepSub) prepSub.classList.remove('hidden');
      if (prepHub) prepHub.classList.add('active');
    } else {
      if (prepSub) prepSub.classList.add('hidden');
      if (prepHub) prepHub.classList.remove('active');
    }
    if (window.DDSanctuaryEvoAdvisor && typeof window.DDSanctuaryEvoAdvisor.renderAdvisor === 'function') {
      window.DDSanctuaryEvoAdvisor.renderAdvisor(G);
    }
    if (_hamletActiveSecId === secId && _hamletTabRenderedRev[secId] === _hamletRenderRev) return;
    if (_hamletActiveSecId && _hamletActiveSecId !== secId) {
      const prevSec = document.getElementById(_hamletActiveSecId); if (prevSec) prevSec.classList.add('hidden');
      const prevTab = document.getElementById(map[_hamletActiveSecId]); if (prevTab) prevTab.classList.remove('active');
    } else if (!_hamletActiveSecId) {
      Object.keys(map).forEach(id => {
        if (id === secId) return;
        const el = document.getElementById(id); if (el) el.classList.add('hidden');
        const tb = document.getElementById(map[id]); if (tb) tb.classList.remove('active');
      });
    }
    const sec = document.getElementById(secId); if (sec) sec.classList.remove('hidden');
    const tab = document.getElementById(map[secId]); if (tab) tab.classList.add('active');
    _hamletActiveSecId = secId;
    if (secId === 'secExpedition' && window.DDExpeditionReadinessGuard && typeof window.DDExpeditionReadinessGuard.renderReadinessGuardBar === 'function') window.DDExpeditionReadinessGuard.renderReadinessGuardBar(G, { getMaxHpFn: getHeroMaxHp, onSwitchTab: switchHamletTab });
    if (_hamletTabRenderedRev[secId] === _hamletRenderRev) return;
    if (secId === 'secStagecoach') renderStagecoach();
    else if (secId === 'secBlacksmith') renderBlacksmith();
    else if (secId === 'secGuild') renderGuild();
    else if (secId === 'secTavern') renderTavern();
    else if (secId === 'secSanitarium') renderSanitarium();
    else if (secId === 'secExpedition') renderExpeditionSelect();
    _hamletTabRenderedRev[secId] = _hamletRenderRev;
  }

  function renderGuild() {
    const grid = document.getElementById('guildGrid'); if (!grid) return;
    if (window.DDGuildSquadUpgrade && typeof window.DDGuildSquadUpgrade.renderGuildSquadUpgradeBar === 'function') {
      window.DDGuildSquadUpgrade.renderGuildSquadUpgradeBar(G, {
        onUpgraded: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `📜 Upgraded skill rank +1 for ${res.count} party hero(es) (cost ${res.spent}🪙).` : `📜 已为 ${res.count} 名出征英雄提升技能阶位 +1（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderGuild();
          }
        }
      });
    }
    if (window.DDSanctuaryUX && DDSanctuaryUX.renderGuildWorkbench) {
      DDSanctuaryUX.renderGuildWorkbench(grid, G, {
        ensureHeroRpgFields, getResolveTitle, escapeHtml, isEn,
        onReselect: () => renderGuild(),
      });
    }
    grid.querySelectorAll('[data-guild-up]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.guildUp);
        const curGLv = (G.facilities && G.facilities.guild) || 1;
        const gDisc = Math.max(0.5, 1 - (curGLv - 1) * 0.10);
        if (!h || h.skillLv >= curGLv) { showBanner(isEn() ? `📜 Upgrade the Guild to Lv.${h.skillLv + 1} to unlock higher skill ranks!` : `📜 需升级城镇「英雄公会」至 Lv.${h.skillLv + 1} 解锁更高技能阶位！`, true); return; }
        const cost = Math.round((150 + (h.skillLv - 1) * 90) * gDisc);
        if (G.gold < cost) return;
        G.gold -= cost; h.skillLv++;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('buff', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        persist(); updateHamletHud(); renderGuild();
      };
    });

    grid.querySelectorAll('[data-evo-branch]').forEach(b => {
      b.onclick = () => {
        if (!window.DDMechUiBridge || typeof DDMechUiBridge.selectHeroEvoBranch !== 'function') return;
        const [uid, branchKey] = String(b.dataset.evoBranch || '').split(':');
        const h = G.roster.find(x => x && (x.uid === uid || x.id === uid));
        if (!h) return;
        const res = DDMechUiBridge.selectHeroEvoBranch(h, branchKey);
        if (!res || !res.ok) return;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.90 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `✨ [${h.en_name || h.zh_name || h.id}] switched evolution branch to [${res.evo.en_name || res.evo.name}]!` : `✨ 【${h.zh_name || h.id}】已切换机制进化分支：【${res.evo.name}】！`);
        persist(); updateHamletHud(); renderGuild();
      };
    });

    grid.querySelectorAll('[data-guild-evo]').forEach(b => {
      b.onclick = () => {
        if (!window.DDSkillEvolution) return;
        const [uid, idxStr, stageStr] = b.dataset.guildEvo.split(':');
        const idx = Number(idxStr), nextStage = Number(stageStr);
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        ensureHeroRpgFields(h);
        const curGLv = (G.facilities && G.facilities.guild) || 1;
        const evos = DDSkillEvolution.getAvailableEvolutions(h, curGLv);
        const ev = evos[idx];
        if (!ev || ev.nextStage !== nextStage || !ev.ready) {
          showBanner(isEn() ? 'Skill rank or Guild level does not meet promotion requirements!' : '技能熟练度或公会等级尚未达到进阶条件！', true);
          return;
        }
        if (G.gold < ev.cost.gold || (G.heirlooms || 0) < ev.cost.heirlooms) {
          showBanner(isEn() ? `Requires ${ev.cost.gold}🪙 + ${ev.cost.heirlooms}🏺 Heirlooms!` : `需要 ${ev.cost.gold}🪙 + ${ev.cost.heirlooms}🏺 传家宝！`, true);
          return;
        }
        G.gold -= ev.cost.gold;
        G.heirlooms -= ev.cost.heirlooms;
        if (nextStage === 1) {
          h.skillEvolution = { stage: 1, s1Idx: idx, s2Idx: null };
        } else {
          h.skillEvolution = { stage: 2, s1Idx: h.skillEvolution.s1Idx, s2Idx: idx };
        }
        const kit = DDSkillEvolution.resolveHeroKit(h);
        if (kit && kit.skills && kit.skills.length) h.skills = kit.skills;
        h.hp = Math.min(getHeroMaxHp(h), h.hp);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(nextStage >= 2 ? 'stage2_awaken' : 'virtue_chime', { gainScale: 0.96 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `👑 [${h.en_name || h.zh_name}] completed ${nextStage === 1 ? 'Tier-1' : 'Tier-2 Ultimate'} promotion! Unlocked [${kit.spec.en || kit.spec.zh}] & passive [${kit.passive.en || kit.passive.zh}]!` : `👑 【${h.zh_name}】在冒险者工会完成${nextStage === 1 ? '一阶' : '二阶终极'}进阶！习得【${kit.spec.zh}】与流派被动「${kit.passive.zh}」，全部5个技能风格已重构！`);
        persist(); updateHamletHud(); renderGuild();
      };
    });
    if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.renderAbyssPrestigePanel === 'function') {
      window.DDAbyssPrestige.renderAbyssPrestigePanel();
    }
  }

  function renderTavern() {
    const grid = document.getElementById('tavernGrid'); if (!grid) return;
    if (window.DDSquadRecoveryBar && typeof window.DDSquadRecoveryBar.renderTavernRecoveryBar === 'function') {
      window.DDSquadRecoveryBar.renderTavernRecoveryBar(G, {
        onRecovered: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `🍺 Emergency Stress Relief -25 applied to ${res.count} hero(es) (cost ${res.spent}🪙).` : `🍺 已为 ${res.count} 名出征英雄应急减压 -25（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderTavern();
          }
        }
      });
    }
    const en = isEn();
    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const disc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const earlySafe = (Number(G.week) || 1) <= 5;
    const earlyFree = earlySafe && (Number(G.gold) || 0) < 260;
    const cDrink = earlyFree ? 0 : Math.round(90 * disc * (earlySafe ? 0.5 : 1));
    const cPray = earlyFree ? 0 : Math.round(120 * disc * (earlySafe ? 0.5 : 1));
    const earlyTag = earlyFree ? (en ? ' · 🛡️Free' : ' · 🛡️免单') : (earlySafe ? (en ? ' · 🛡️-50%' : ' · 🛡️新手半价') : '');
    grid.innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const st = h.stress || 0;
      return `<div class="facility-card">
        <div class="facility-head">
          <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
          <div>
            <div style="font-size:13.5px;font-weight:900;color:var(--gold-hi)">${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}</div>
            <div class="c-sub">${getResolveTitle(h.level)} · ${en ? 'Stress' : '当前压力'} <b style="color:${st >= 80 ? '#ff6b6b' : '#b197fc'}">${st}/200</b></div>
          </div>
        </div>
        <div class="facility-btns">
          <button class="q-btn q-btn-gold" data-tav-drink="${h.uid}" ${(st <= 0 || h._drankWeek === G.week || G.gold < cDrink) ? 'disabled' : ''}>${h._drankWeek === G.week ? (en ? '✅ Ale Used This Week' : '✅ 本周已饮酒') : (en ? `🍺 Quick Ale -35 (${cDrink}🪙${earlyTag})` : `🍺 应急畅饮 -35压 (${cDrink}🪙${earlyTag})`)}</button>
          <button class="q-btn q-btn-mint" data-tav-pray="${h.uid}" ${((G.restingUids || []).includes(h.uid) || G.gold < cPray) ? 'disabled' : ''}>${(G.restingUids || []).includes(h.uid) ? (en ? '⛪ Resting This Week' : '🍺 周目休养中') : (en ? `⛪ Weekly Rest (${cPray}🪙${earlyTag})` : `⛪ 驻留修道院·周目清压 (${cPray}🪙${earlyTag})`)}</button>
        </div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-tav-drink]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.tavDrink);
        if (!h || (h.stress || 0) <= 0 || h._drankWeek === G.week || G.gold < cDrink) return;
        G.gold -= cDrink; h.stress = Math.max(0, (h.stress || 0) - 35); if (h.stress <= 0 && h.resolveState && h.resolveState.type === 'affliction') h.resolveState = null; h._drankWeek = G.week;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.80 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🍺 ${h.en_name || h.zh_name} had a quick ale (-35 Stress; 1/week).` : `🍺 ${h.zh_name} 应急小酌，压力 -35（每周限 1 次，深度清压请驻留周目休养）。`);
        persist(); updateHamletHud(); renderTavern();
      };
    });
    grid.querySelectorAll('[data-tav-pray]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.tavPray);
        const restMax = ((G.facilities && G.facilities.sanitarium) || 1) + 1;
        if (!Array.isArray(G.restingUids)) G.restingUids = [];
        if (!h || G.restingUids.includes(h.uid) || G.gold < cPray) return;
        if (G.restingUids.length >= restMax) { showBanner(isEn() ? `⛪ Rest slots full (${restMax} max) — upgrade Sanitarium!` : `⛪ 休养槽位已满（${restMax}人），请升级疗养院设施！`, true); return; }
        G.gold -= cPray;
        G.restingUids.push(h.uid);
        G.partyUids = G.partyUids.filter(u => u !== h.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `⛪ ${h.en_name || h.zh_name} is resting at the Abbey (full HP, -80 Stress & cured next week). Rotate another hero in!` : `⛪ ${h.zh_name} 已驻留修道院（下周自动满血、压力 -80 并痊愈），请轮换其他英雄出征！`);
        persist(); updateHamletHud(); renderTavern();
      };
    });
    if (window.DDPrepWardPolish && typeof window.DDPrepWardPolish.enhanceTavernPanel === 'function') {
      window.DDPrepWardPolish.enhanceTavernPanel(G);
    }
  }


  // ===== UNIFIED CONFIRM MODAL & UNIT/SKILL DETAIL DRAWER =====
  let _confirmCb = null;
  function sanitizeConfirmModalHtml(rawHtml) {
    const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'BR', 'SPAN', 'DIV', 'P', 'SMALL', 'CODE', 'UL', 'OL', 'LI']);
    const s = String(rawHtml || '');
    if (typeof document === 'undefined' || !document.createElement) {
      return s.replace(/<[^>]*>/g, '');
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = s;
    const walk = (node) => {
      const children = Array.from(node.childNodes || []);
      for (let i = 0; i < children.length; i++) {
        const ch = children[i];
        if (ch.nodeType === 1) {
          const tag = String(ch.tagName || '').toUpperCase();
          if (!ALLOWED_TAGS.has(tag)) {
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
              ch.remove();
            } else {
              const txt = document.createTextNode(ch.textContent || '');
              ch.replaceWith(txt);
            }
            continue;
          }
          const attrs = Array.from(ch.attributes || []);
          for (let a = 0; a < attrs.length; a++) {
            const an = String(attrs[a].name || '').toLowerCase();
            if (an !== 'class') ch.removeAttribute(attrs[a].name);
          }
          walk(ch);
        } else if (ch.nodeType === 8) {
          ch.remove();
        }
      }
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }
  window.__DD_SANITIZE_CONFIRM_HTML__ = sanitizeConfirmModalHtml;
  let _confirmPrevFocus = null;
  function openConfirmModal(title, bodyHtml, onConfirm) {
    const modal = document.getElementById('confirmActionModal');
    if (!modal) { if (onConfirm) onConfirm(); return; }
    _confirmPrevFocus = (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.focus === 'function') ? document.activeElement : null;
    document.getElementById('confirmActionTitle').textContent = title || (isEn() ? '⚠️ Confirm Action' : '⚠️ 确认操作');
    document.getElementById('confirmActionBody').innerHTML = sanitizeConfirmModalHtml(bodyHtml);
    _confirmCb = onConfirm || null;
    modal.classList.remove('hidden');
    const cCancel = document.getElementById('btnConfirmCancel');
    if (cCancel && typeof cCancel.focus === 'function') {
      try { cCancel.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  function closeConfirmModal() {
    const modal = document.getElementById('confirmActionModal');
    if (modal) modal.classList.add('hidden');
    _confirmCb = null;
    const prev = _confirmPrevFocus;
    _confirmPrevFocus = null;
    if (prev && prev.isConnected && prev.offsetParent !== null && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    }
  }
  window.openConfirmModal = openConfirmModal;
  window.closeConfirmModal = closeConfirmModal;
  {
    const cCancel = document.getElementById('btnConfirmCancel');
    const cOk = document.getElementById('btnConfirmOk');
    const cModal = document.getElementById('confirmActionModal');
    if (cCancel) cCancel.onclick = closeConfirmModal;
    if (cOk) cOk.onclick = () => { const fn = _confirmCb; closeConfirmModal(); if (fn) fn(); };
    if (cModal) cModal.onclick = (e) => { if (e.target.id === 'confirmActionModal') closeConfirmModal(); };
  }

  function formatRanksText(ranks) {
    if (!Array.isArray(ranks) || !ranks.length) return isEn() ? 'Any' : '任意';
    return ranks.map(r => 'R' + r).join('/');
  }
  function getSkillRoleClass(sk) {
    const effs = (sk && sk.effects) || [];
    const sc = (sk && sk.targetScope) || 'single';
    if (sk && (sk.type === 'heal' || effs.some(e => e && (e.type === 'heal' || e.type === 'hot' || e.type === 'sacrificeSummonHeal')))) return 'role-heal';
    if (sk && (sk.dmgMax || 0) > 0) return 'role-attack';
    if (sc === 'self' || sc === 'ally' || sc === 'all_allies' || (sk && sk.type === 'buff')) return 'role-buff';
    return 'role-control';
  }
  function renderDDRankPips(sk) {
    const fromSet = new Set(Array.isArray(sk.fromRanks) && sk.fromRanks.length ? sk.fromRanks : [1, 2, 3, 4]);
    const tgtSet = new Set(Array.isArray(sk.targetRanks) && sk.targetRanks.length ? sk.targetRanks : [1, 2, 3, 4]);
    const sc = sk.targetScope || 'single';
    const isAlly = sc === 'self' || sc === 'ally' || sc === 'all_allies';
    const isAoe = sc === 'all' || sc === 'front2' || sc === 'back2' || sc === 'all_allies';
    const fromPips = [4, 3, 2, 1].map(r => `<i class="dd-pip ${fromSet.has(r) ? 'on-from' : ''}"></i>`).join('');
    let tgtHtml = '';
    if (sc === 'self') {
      tgtHtml = `<span class="dd-pip-group"><i class="dd-pip on-ally" title="${isEn() ? 'Self' : '自身'}"></i></span>`;
    } else {
      const order = isAlly ? [4, 3, 2, 1] : [1, 2, 3, 4];
      const cls = isAlly ? 'on-ally' : 'on-enemy';
      tgtHtml = `<span class="dd-pip-group ${isAoe ? ('is-aoe ' + (isAlly ? 'is-ally' : 'is-enemy')) : ''}">${order.map(r => `<i class="dd-pip ${tgtSet.has(r) ? cls : ''}"></i>`).join('')}</span>`;
    }
    const tip = isEn()
      ? `Pos ${formatRanksText(sk.fromRanks)} -> Target ${formatRanksText(sk.targetRanks)}`
      : `施放位 ${formatRanksText(sk.fromRanks)} → 目标位 ${formatRanksText(sk.targetRanks)}`;
    return `<span class="dd-rank-matrix" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}"><span class="dd-pip-group">${fromPips}</span><span class="dd-pip-arrow">▸</span>${tgtHtml}</span>`;
  }
  function renderDDStatStrip(sk) {
    const _en = isEn();
    const effs = sk.effects || [];
    const cells = [];
    if ((sk.dmgMax || 0) > 0) cells.push({ k: _en ? 'DMG' : '伤害', v: `${sk.dmgMin}-${sk.dmgMax}`, c: 'v-dmg' });
    const healEf = effs.find(e => e && (e.type === 'heal' || e.type === 'sacrificeSummonHeal'));
    if (healEf) cells.push({ k: _en ? 'HEAL' : '治疗', v: `${healEf.min || 4}-${healEf.max || 8}`, c: 'v-heal' });
    if (sk.acc) cells.push({ k: _en ? 'ACC' : '精准', v: `${sk.acc}`, c: '' });
    if (sk.crit) cells.push({ k: _en ? 'CRIT' : '暴击', v: `+${sk.crit}%`, c: 'v-crit' });
    if (sk.stress) cells.push({ k: _en ? 'STR' : '压力', v: `+${sk.stress}`, c: 'v-str' });
    if (sk.cooldown) cells.push({ k: _en ? 'CD' : '冷却', v: _en ? `${sk.cooldown}T` : `${sk.cooldown}回`, c: 'v-cd' });
    const scopeMap = _en
      ? { single: 'Single', self: 'Self', ally: '1 Ally', all_allies: 'Party', all: 'All Foes', front2: 'Front 2', back2: 'Back 2' }
      : { single: '单体', self: '自身', ally: '友军', all_allies: '全队', all: '全体', front2: '前2位', back2: '后2位' };
    cells.push({ k: '', v: scopeMap[sk.targetScope || 'single'] || (sk.targetScope || 'single'), c: 'v-cd' });
    return `<div class="dd-stat-strip">${cells.map(it => `<span class="dd-stat-cell">${it.k ? `<span class="dd-stat-k">${it.k}</span>` : ''}<span class="dd-stat-v ${it.c}">${it.v}</span></span>`).join('')}</div>`;
  }
  window.DDRenderRankPips = renderDDRankPips;
  window.DDGetSkillRoleClass = getSkillRoleClass;
  window.DDOpenUnitDetailModal = (u, skId) => openUnitDetailModal(u, skId);
  function formatSkillEffectsSummary(sk) {
    const _en = isEn();
    const effs = sk.effects || [];
    const tags = [];
    if (sk.dmgMax > 0) tags.push(`${_en ? 'DMG' : '伤害'} ${sk.dmgMin}-${sk.dmgMax}`);
    if (sk.acc) tags.push(`${_en ? 'ACC' : '精准'} ${sk.acc}`);
    if (sk.crit) tags.push(`${_en ? '💥 CRIT' : '💥 暴击'} +${sk.crit}%`);
    if (sk.cooldown) tags.push(_en ? `⏳ CD ${sk.cooldown}T` : `⏳ 冷却 ${sk.cooldown}回合`);
    if (sk.stress) tags.push(`${_en ? '💢 Stress' : '💢 压力'} +${sk.stress}`);
    const scopeMap = _en
      ? { single: 'Single', self: 'Self', ally: '1 Ally', all_allies: 'All Allies', all: 'All Enemies', front2: 'Front 2', back2: 'Back 2' }
      : { single: '单体', self: '自身', ally: '单体友军', all_allies: '全体友军', all: '全体敌人', front2: '前排2人', back2: '后排2人' };
    tags.push(`📍 ${scopeMap[sk.targetScope || 'single'] || sk.targetScope}`);
    const efNames = _en ? {
      bleed: 'Bleed', blight: 'Blight', burn: 'Burn', shock: 'Shock', freeze: 'Freeze', sunder: 'Sunder', void: 'Void', curse: 'Curse',
      stun: 'Stun', charm: 'Charm', mark: 'Mark', riposte: 'Riposte', guard: 'Guard', stealth: 'Stealth', heal: 'Heal', stressHeal: 'Stress Heal',
      cureDots: 'Cleanse DoT', armorPierce: 'Armor Pierce', bonusVsMarked: 'vs Marked', bonusVsBoss: 'vs Boss', lifesteal: 'Lifesteal',
      summon: 'Summon', cloneEcho: 'Clone Echo', detonateDot: 'Detonate Burn', push: 'Push', pull: 'Pull', shuffle: 'Shuffle',
      selfMove: 'Move', killGoldBonus: 'Kill Bounty', stealGold: 'Steal Gold', stealBuff: 'Steal Buff', purgeBuffs: 'Purge Buffs'
    } : {
      bleed: '流血', blight: '剧毒', burn: '灼烧', shock: '感电', freeze: '冻结', sunder: '破甲', void: '虚空', curse: '诅咒',
      stun: '眩晕', charm: '魅惑', mark: '标记', riposte: '反击', guard: '援护', stealth: '潜行', heal: '治疗', stressHeal: '减压',
      cureDots: '净化DoT', armorPierce: '穿甲', bonusVsMarked: '对标记增伤', bonusVsBoss: '对首领增伤', lifesteal: '吸血',
      summon: '召唤', cloneEcho: '分身追击', detonateDot: '引爆灼烧', push: '击退', pull: '拉近', shuffle: '打乱阵型',
      selfMove: '位移', killGoldBonus: '斩杀赏金', stealGold: '窃金', stealBuff: '窃取增益', purgeBuffs: '驱散增益'
    };
    effs.forEach(ef => {
      const nm = efNames[ef.type];
      if (!nm) return;
      if (ef.type === 'heal') tags.push(`${_en ? '💚 Heal' : '💚 治疗'} ${ef.min || 4}-${ef.max || 8}`);
      else if (ef.type === 'stressHeal') tags.push(`${_en ? '✨ Stress' : '✨ 减压'} -${ef.val || 8}`);
      else if (ef.type === 'bonusVsMarked') tags.push(`${_en ? 'vs Marked' : '对标记'} +${Math.round((ef.val || 0.5) * 100)}%`);
      else if (ef.type === 'bleed' || ef.type === 'blight' || ef.type === 'burn') tags.push(`🔥 ${nm} ${ef.dmg || 2}${_en ? '/T×' : '/回合×'}${ef.dur || 3}`);
      else tags.push(`★ ${nm}`);
    });
    return tags;
  }

  function openUnitDetailModal(unit, focusSkillId) {
    try { const _hp = document.getElementById('ddStatusHoverPop'); if (_hp) { _hp.classList.remove('visible', 'show'); _hp.style.display = ''; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    const modal = document.getElementById('unitDetailModal');
    const box = document.getElementById('unitDetailContent');
    if (!modal || !box || !unit) return;
    const isEnemy = unit.side === 'enemy' || unit.tier != null;
    const st = unit.stats || unit;
    const maxHp = isEnemy ? (unit.maxHp || 30) : (unit.maxHp || getHeroMaxHp(unit));
    const curHp = unit.hp != null ? unit.hp : maxHp;
    const prefStr = Array.isArray(unit.prefRanks) && unit.prefRanks.length ? unit.prefRanks.map(r => 'R' + r).join(' / ') : (isEn() ? 'Any' : '任意');
    const fpObj = (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].fixedPassive) || unit.fixedPassive || null;
    const passiveText = fpObj ? (isEn() ? `${(fpObj.en_name || fpObj.en || fpObj.name) ? (fpObj.en_name || fpObj.en || fpObj.name) + ': ' : ''}${fpObj.en_desc || fpObj.descEn || fpObj.desc || ''}` : `${fpObj.name ? fpObj.name + '：' : ''}${fpObj.desc || ''}`) : (isEn() ? (unit.passiveEn || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveEn) || unit.passiveZh || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveZh) || '') : (unit.passiveZh || (DD_HERO_BY_ID[unit.id] && DD_HERO_BY_ID[unit.id].passiveZh) || ''));
    const resObj = unit.res || st.res || {};
    const resHtml = Object.keys(resObj).length ? `
      <div class="dd-res-strip">
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Stun' : '晕抗'}</span><span class="dd-res-v">${resObj.stun || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Bleed' : '血抗'}</span><span class="dd-res-v">${resObj.bleed || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Blight' : '毒抗'}</span><span class="dd-res-v">${resObj.blight || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Burn' : '火抗'}</span><span class="dd-res-v">${resObj.burn || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Debuff' : '弱抗'}</span><span class="dd-res-v">${resObj.debuff || 0}%</span></div>
        <div class="dd-res-item"><span class="dd-res-k">${isEn() ? 'Move' : '移抗'}</span><span class="dd-res-v">${resObj.move || 0}%</span></div>
      </div>` : '';
    const activeStatuses = collectUnitStatuses(unit);
    const statusHtml = activeStatuses.length ? `
      <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(16,10,30,0.85);border:1px solid #593e86;">
        <div style="font-size:11.5px;font-weight:900;color:#ffe082;margin-bottom:6px;">${isEn() ? `⚡ Active Statuses (${activeStatuses.length})` : `⚡ 当前激活状态（共 ${activeStatuses.length} 项）`}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${activeStatuses.map(s => { const _lbl = (isEn() ? s.en : s.zh) + (s.cnt > 0 ? ' · ' + s.cnt : ''); const _dsc = (isEn() ? s.descEn : s.descZh) || ''; return `<span class="detail-pill" tabindex="0" data-st-label="${escapeHtml(_lbl)}" data-st-desc="${escapeHtml(_dsc)}" style="display:inline-flex;align-items:center;gap:4px;">${s.icon ? `<span>${s.icon}</span>` : `<img src="${resolveVfxPath(s.vfx)}" style="width:16px;height:16px;object-fit:contain;">`}${escapeHtml(_lbl)}</span>`; }).join('')}
        </div>
      </div>` : '';
    let modalTraitsHtml = '';
    if (!isEnemy) {
      const mEvoKit = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(unit) : null;
      const mEvoPassive = mEvoKit ? mEvoKit.passive : null;
      const mLines = [];
      if (mEvoPassive) {
        mLines.push(isEn() ? `<div class="trait-passive-line">✨ <b>Path Passive [${escapeHtml(mEvoPassive.en || mEvoPassive.zh)}]</b>: ${escapeHtml(mEvoPassive.descEn || mEvoPassive.desc)}${mEvoKit.kitSummary ? ` (${escapeHtml(mEvoKit.kitSummary)})` : ''}</div>` : `<div class="trait-passive-line">✨ <b>流派被动【${escapeHtml(mEvoPassive.zh)}】</b>：${escapeHtml(mEvoPassive.desc)}${mEvoKit.kitSummary ? `（${escapeHtml(mEvoKit.kitSummary)}）` : ''}</div>`);
      }
      if (unit.resolveState && (unit.resolveState.zh || unit.resolveState.en)) {
        const isV = unit.resolveState.type === 'virtue';
        const rName = isEn() ? (unit.resolveState.en || unit.resolveState.zh) : unit.resolveState.zh;
        const rDesc = isEn() ? (unit.resolveState.descEn || unit.resolveState.desc) : unit.resolveState.desc;
        mLines.push(`<div style="color:${isV ? '#7ef5b8' : '#fda4af'};font-size:11.5px;">${isV ? (isEn() ? '✨ <b>Virtue' : '✨ <b>美德状态') : (isEn() ? '😱 <b>Affliction' : '😱 <b>折磨状态')}${isEn() ? ' [' : '【'}${escapeHtml(rName)}${isEn() ? ']</b>' : '】</b>'}${rDesc ? (isEn() ? ': ' : '：') + escapeHtml(rDesc) : ''}</div>`);
      }
      const mPills = window.DDSystems ? [
        ...(unit.posQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id];
          if (!def) return '';
          const qNm = isEn() ? (def.en || def.zh) : def.zh;
          const qDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-pos">${q.locked ? '🔒' : '★'}${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDs)})</span></span>`;
        }),
        ...(unit.negQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id];
          if (!def) return '';
          const qNm = isEn() ? (def.en || def.zh) : def.zh;
          const qDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-neg"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDs)})</span></span>`;
        }),
        ...(unit.diseases || []).map(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id];
          if (!def) return '';
          const dNm = isEn() ? (def.en || def.zh) : def.zh;
          const dDs = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-dis">☣️${escapeHtml(dNm)}<span class="trait-pill-desc">(${escapeHtml(dDs)})</span></span>`;
        }),
      ].filter(Boolean).join('') : '';
      if (mLines.length || mPills) {
        modalTraitsHtml = `<div class="trait-inline-box" style="margin-bottom:10px;">${mLines.join('')}${mPills ? `<div class="trait-inline-row">${mPills}</div>` : ''}</div>`;
      }
    } else if (Array.isArray(unit.affixes) && unit.affixes.length && window.DDCombat && DDCombat.DD_ENEMY_AFFIXES) {
      const afItems = unit.affixes.map(aid => {
        const af = DDCombat.DD_ENEMY_AFFIXES[aid];
        return af ? `<div style="font-size:11.5px;color:#fde68a;">${af.icon} <b>${escapeHtml(isEn() ? af.en : af.zh)}</b>${isEn() ? ': ' : '：'}${escapeHtml(isEn() ? (af.descEn || af.desc) : af.desc)}</div>` : '';
      }).filter(Boolean).join('');
      if (afItems) {
        modalTraitsHtml = `<div class="trait-inline-box" style="margin-bottom:10px;border-color:rgba(251,191,36,0.45);">${afItems}</div>`;
      }
    }
        const degradeBanner = (!isEnemy && unit.isDegraded) ? `
      <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(184,42,78,0.22);border:1.5px solid #e0526c;font-size:12px;color:#ffd0dc;">
        ${isEn() ? '⚠️ <b>Compute Throttled · Workwear</b>: Reduced HP/DMG with +25% Loot Gold. Visit the <b>🏥 Sanitarium</b> (400🪙) to Awaken Full Form & skills!' : '⚠️ <b>算力降频 · 工装态</b>：当前为降频状态（HP/伤害小幅受限，战利品金币 +25%）。可前往 <b>🏥 疗养院</b> 花费 400🪙 进行「算力觉醒」，恢复 4K 完整体与满额技能！'}
      </div>` : ((!isEnemy && (unit.awakened || unit.awakenedFromDegrade)) ? `<div style="margin-bottom:10px;padding:6px 10px;border-radius:10px;background:rgba(82,224,157,0.16);border:1.5px solid #4ad295;font-size:12px;color:#b8f3d4;">${isEn() ? '✨ <b>Awakened Full Form</b>: Awakened from throttled state — permanent +5% CRIT bonus!' : '✨ <b>觉醒完整体</b>：已从算力降频觉醒，永久获得暴击 +5% 加成！'}</div>` : '');

    const skillsHtml = (unit.skills || []).map(sk => {
      const isFocus = focusSkillId && sk.id === focusSkillId;
      const roleCls = getSkillRoleClass(sk);
      const pipMatrix = renderDDRankPips(sk);
      const statStrip = renderDDStatStrip(sk);
      return `
        <div class="detail-skill-card ${roleCls} ${isFocus ? 'highlight' : ''}">
          <div class="detail-skill-head">
            <div class="dd-sk-title-wrap">${(!isEnemy && window.DDSkillIcons && typeof window.DDSkillIcons.renderSkillIcon === 'function') ? window.DDSkillIcons.renderSkillIcon(sk, unit, sk.icon, 24) : ''}<span class="dd-sk-title-txt">${escapeHtml(isEn() ? (sk.en_name || sk.en || sk.nameEn || sk.name) : sk.name)}</span></div>
            ${pipMatrix}
          </div>
          ${statStrip}
          <div class="dd-sk-desc-body">${(() => { const _sd = isEn() ? (sk.en_desc || sk.descEn || sk.enDesc || sk.desc || 'No additional description') : (sk.desc || '无额外描述'); return window.DDFormatSkillDescHtml ? window.DDFormatSkillDescHtml(_sd) : escapeHtml(_sd); })()}</div>
        </div>`;
    }).join('');

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:16px;color:#ffe799;"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:4px"><path d="M2.5 3.5h4a2 2 0 0 1 2 2v8a1.5 1.5 0 0 0-1.5-1.5h-4.5zM13.5 3.5h-4a2 2 0 0 0-2 2v8a1.5 1.5 0 0 1 1.5-1.5h4.5z"/></svg>${escapeHtml(isEn() ? (unit.en_name || unit.zh_name) : unit.zh_name)} · ${isEnemy ? (unit.tier === 'boss' ? (isEn() ? '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>Boss' : '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M2 12l1.2-6.5L6.5 8 8 4l1.5 4 3.3-2.5L14 12z"/></svg>首领') : (unit.tier === 'elite' ? (isEn() ? '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>Elite' : '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>精英') : (isEn() ? 'Enemy' : '敌方单位'))) : (isEn() ? (unit.classEn || unit.classZh || 'Adventurer') : (unit.classZh || '冒险者'))}</strong>
        <button class="q-btn q-btn-coral" id="btnCloseUnitDetail"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${isEn() ? 'Close' : '关闭'}</button>
      </div>
      <div class="detail-hero-top">
        <img src="${escapeHtml(unit.sprite)}" class="detail-hero-img" alt="${escapeHtml(isEn() ? (unit.en_name || unit.zh_name) : unit.zh_name)}">
        <div style="flex:1;min-width:200px;">
          ${(() => {
            const bSpd = st.spd || unit.spd || 5, bDdg = st.dodge || unit.dodge || 0, bProt = st.prot || unit.prot || 0;
            const liveFn = (window.DDCombat && typeof DDCombat.getStat === 'function' && combat) ? (k, fb) => DDCombat.getStat(unit, k, combat) : (_, fb) => fb;
            const lSpd = liveFn('spd', bSpd), lDdg = liveFn('dodge', bDdg), lProt = liveFn('prot', bProt);
            const _uEn = isEn();
            const fmtS = (l, b, suf) => (l !== b ? `${l}${suf} <span style="color:#a7f3d0;font-weight:700;">(${_uEn ? 'Base ' : '基础'}${b}${suf})</span>` : `${l}${suf}`);
            return `<div style="font-size:12.5px;color:#e4daf8;margin-bottom:4px;">HP <b>${curHp}/${maxHp}</b> · ${_uEn ? 'SPD' : '速度'} <b>${fmtS(lSpd, bSpd, '')}</b> · ${_uEn ? 'DODGE' : '闪避'} <b>${fmtS(lDdg, bDdg, '')}</b> · ${_uEn ? 'PROT' : '护甲'} <b>${fmtS(lProt, bProt, '%')}</b>${!isEnemy ? ` · ${_uEn ? 'Stress' : '压力'} <b>${unit.stress || 0}/200</b>` : ''}</div>`;
          })()}
          <div style="font-size:12px;color:#b8f3d4;margin-bottom:4px;"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px;margin-right:3px"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/></svg>${isEn() ? 'Preferred Pos: ' : '推荐站位：'}<b>${prefStr}</b>${unit.rank ? (isEn() ? ` (Current R${unit.rank})` : `（当前 R${unit.rank}）`) : ''}</div>
          ${passiveText ? `<div style="font-size:12px;color:#ffd166;line-height:1.45;"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.2L8 11.4 4.3 13.4l.8-4.2L2 6.3l4.2-.5z"/></svg>${isEn() ? 'Innate Passive: ' : '专属被动：'}${passiveText}</div>` : ''}
        </div>
      </div>
      ${degradeBanner}
      ${modalTraitsHtml}
      ${(window.DDCombatTooltip && DDCombatTooltip.renderUnitDetailMechHtml) ? DDCombatTooltip.renderUnitDetailMechHtml(unit, isEn()) : ''}
      ${resHtml}
      ${statusHtml}
      <div style="font-size:13px;font-weight:900;color:#ffe799;margin-bottom:6px;"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-2px;margin-right:3px"><path d="M13 3L6.5 9.5M10 3h3v3M4.5 7.5l4 4M3 13l2.5-2.5"/></svg>${isEn() ? `Skill Details (${(unit.skills || []).length})` : `技能效果详情（${(unit.skills || []).length} 项）`}</div>
      ${skillsHtml || `<div class="c-sub">${isEn() ? 'No skill details available' : '暂无技能信息'}</div>`}
    `;
    modal.classList.remove('hidden');
    document.getElementById('btnCloseUnitDetail').onclick = () => modal.classList.add('hidden');
    modal.onclick = (e) => { if (e.target.id === 'unitDetailModal') modal.classList.add('hidden'); };
  }

  function renderSanitarium() {
    const grid = document.getElementById('sanitariumGrid'); if (!grid) return;
    if (window.DDSquadRecoveryBar && typeof window.DDSquadRecoveryBar.renderSanitariumRecoveryBar === 'function') {
      window.DDSquadRecoveryBar.renderSanitariumRecoveryBar(G, {
        getHeroMaxHp,
        onRecovered: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn() ? `💉 Fully healed injuries & diseases for ${res.count} party hero(es) (cost ${res.spent}🪙).` : `💉 已为 ${res.count} 名出征英雄伤病全愈（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderSanitarium();
          }
        }
      });
    }
    const en = isEn();
    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const disc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const earlySafe = (Number(G.week) || 1) <= 3;
    const earlyFree = earlySafe && (Number(G.gold) || 0) < 260;
    const cHeal = earlyFree ? 0 : Math.round(100 * disc * (earlySafe ? 0.5 : 1));
    const cTonic = Math.round(180 * disc);
    const healTag = earlyFree ? (en ? ' · 🛡️Free' : ' · 🛡️免单') : (earlySafe ? (en ? ' · 🛡️-50%' : ' · 🛡️新手半价') : '');
    grid.innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const maxHp = getHeroMaxHp(h);
      const hasDisease = Array.isArray(h.diseases) && h.diseases.length > 0;
      const fullHp = h.hp >= maxHp && !h.injured && !hasDisease;
      const hasTonic = (h.tonicResBonus || 0) > 0;
      return `<div class="facility-card">
        <div class="facility-head">
          <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
          <div>
            <div style="font-size:13.5px;font-weight:900;color:var(--gold-hi)">${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}</div>
            <div class="c-sub">HP ${h.hp}/${maxHp} · ${hasTonic ? (en ? '🧪 Tonic +12% RES' : '🧪 已服全抗性+12%药剂') : (en ? 'No Tonic' : '未服用抗性药剂')}</div>
          </div>
        </div>
        <div class="facility-btns">
          <button class="q-btn q-btn-mint" data-san-heal="${h.uid}" ${(fullHp || G.gold < cHeal) ? 'disabled' : ''}>${en ? `💉 Full Heal (${cHeal}🪙${healTag})` : `💉 伤病全愈 (${cHeal}🪙${healTag})`}</button>
          <button class="q-btn q-btn-gold" data-san-tonic="${h.uid}" ${(hasTonic || G.gold < cTonic) ? 'disabled' : ''}>${hasTonic ? (en ? '✅ Tonic Ready' : '✅ 药剂已生效') : (en ? `🧪 +12% RES Tonic (${cTonic}🪙)` : `🧪 抗性药剂+12% (${cTonic}🪙)`)}</button>
          ${h.isDegraded ? `<button class="q-btn q-btn-coral" data-san-awaken="${h.uid}" ${G.gold < 400 ? 'disabled' : ''}>${en ? '✨ Awaken Full Form (400🪙)' : '✨ 算力觉醒 · 恢复完整体 (400🪙)'}</button>` : ''}
        </div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-san-heal]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanHeal);
        if (!h || G.gold < cHeal) return;
        G.gold -= cHeal; h.injured = false; h.diseases = []; h.hp = getHeroMaxHp(h);
        persist(); updateHamletHud(); renderSanitarium();
      };
    });
    grid.querySelectorAll('[data-san-tonic]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanTonic);
        if (!h || (h.tonicResBonus || 0) > 0 || G.gold < cTonic) return;
        G.gold -= cTonic; h.tonicResBonus = 12;
        persist(); updateHamletHud(); renderSanitarium();
      };
    });
    grid.querySelectorAll('[data-san-awaken]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.sanAwaken);
        if (!h || !h.isDegraded || G.gold < 400) return;
        G.gold -= 400;
        if (typeof awakenDegradedHero === 'function') awakenDegradedHero(h);
        h.hp = getHeroMaxHp(h);
        showBanner(isEn() ? `✨ [${h.en_name || h.zh_name}] Compute Awakening complete! Restored full 4K form & all skills, permanent +5% CRIT!` : `✨ 【${h.zh_name}】算力觉醒成功！恢复 4K 完整体与全部技能，永久暴击 +5%！`);
        persist(); updateHamletHud(); renderSanitarium(); renderStagecoach();
      };
    });
    if (window.DDPrepWardPolish && typeof window.DDPrepWardPolish.enhanceSanitariumPanel === 'function') {
      window.DDPrepWardPolish.enhanceSanitariumPanel(G, {
        onTonicApplied: (res) => {
          if (res && res.count > 0) {
            showBanner(isEn()
              ? `🧪 Applied +12% RES Tonic to ${res.count} party hero(es) (-${res.spent}🪙).`
              : `🧪 已为 ${res.count} 名出征英雄购入全抗性 +12% 药剂（花费 ${res.spent}🪙）。`);
            persist(); updateHamletHud(); renderSanitarium();
          }
        }
      });
    }
  }

  function updateHamletHud() {
    const t = T();
    const _hg = document.getElementById('hudGold'); if (_hg) _hg.textContent = G.gold; const _eg = document.getElementById('eqScreenGold'); if (_eg) _eg.textContent = G.gold;
    const oreEl = document.getElementById('hudOre'); if (oreEl) oreEl.textContent = G.forgeOre || 0;
    document.getElementById('hudTorches').textContent = G.torches;
    document.getElementById('hudVaultCount').textContent = G.vault.length;
    const dock = document.getElementById('partyDock');
    const dockSig = (G.lang || 'zh') + '|' + (G.partyUids || []).map((uid, i) => {
      const h = uid ? G.roster.find(x => x.uid === uid) : null;
      return h ? `${i}:${h.uid}:${h.zh_name}:${h.sprite}:${(h.prefRanks || []).join(',')}` : `${i}:-`;
    }).join('|');
    if (dock.dataset.dockSig === dockSig) {
      if (window.DDPartySynergyRankBar && typeof window.DDPartySynergyRankBar.renderPartySynergyBar === 'function') {
        window.DDPartySynergyRankBar.renderPartySynergyBar(G, {
          ddSystems: window.DDSystems,
          onSorted: (res) => {
            showBanner(isEn() ? `🎯 Auto-arranged optimal party ranks (${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} fit)!` : `🎯 已一键排布最优站位（${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} 契合）！`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        });
      }
      return;
    }
    dock.dataset.dockSig = dockSig;
    let html = '';
    for (let rank = 4; rank >= 1; rank--) {
      const uid = G.partyUids[rank - 1];
      const h = uid ? G.roster.find(x => x.uid === uid) : null;
      if (!h) {
        html += `<div class="dock-slot"><div class="c-sub" style="color:var(--muted);width:100%;text-align:center">${t.emptySlot(rank)}</div></div>`;
      } else {
        const prefOk = !Array.isArray(h.prefRanks) || !h.prefRanks.length || h.prefRanks.includes(rank);
        const warnPill = prefOk ? '' : (isEn() ? `<span class="rank-warn-pill" title="Preferred Rank ${h.prefRanks.map(r=>'R'+r).join('/')}">⚠️Off-Rank</span>` : `<span class="rank-warn-pill" title="推荐站位 ${h.prefRanks.map(r=>'R'+r).join('/')}">⚠️错位</span>`);
        html += `
          <div class="dock-slot filled">
            <img src="${escapeHtml(h.sprite)}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}" style="cursor:pointer" data-dock-inspect="${h.uid}" title="${isEn() ? 'Tap to inspect skills & stats' : '点击查看技能与属性'}">
            <div class="dock-meta">
              <div class="dock-name">R${rank} ${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)}${warnPill}</div>
              <div class="dock-btns">
                <button class="dock-mini-btn" data-swap="${rank-1}:${rank}" aria-label="Move Left"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M10.5 3.5L6 8l4.5 4.5"/></svg></button>
                <button class="dock-mini-btn" data-swap="${rank-1}:${rank-2}" aria-label="Move Right"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto"><path d="M5.5 3.5L10 8l-4.5 4.5"/></svg></button>
                <button class="dock-mini-btn" style="background:#b82a4e" data-unparty="${h.uid}" aria-label="Remove"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
              </div>
            </div>
          </div>`;
      }
    }
    dock.innerHTML = html;
    dock.querySelectorAll('[data-swap]').forEach(b => {
      b.onclick = () => {
        const [a, c] = b.dataset.swap.split(':').map(Number);
        if (c < 0 || c >= G.partyUids.length) return;
        const tmp = G.partyUids[a]; G.partyUids[a] = G.partyUids[c]; G.partyUids[c] = tmp;
        persist(); updateHamletHud();
      };
    });
    dock.querySelectorAll('[data-dock-inspect]').forEach(img => {
      img.onclick = () => {
        const h = G.roster.find(x => x.uid === img.dataset.dockInspect);
        if (h) openUnitDetailModal(h);
      };
    });
    dock.querySelectorAll('[data-unparty]').forEach(b => {
      b.onclick = () => {
        G.partyUids = G.partyUids.filter(u => u !== b.dataset.unparty);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    window.__DD_PARTY_API__ = { getPartyUids: () => (G.partyUids || []).slice(), getRoster: () => G.roster || [], getRestingUids: () => G.restingUids || [], applyPartyUids: (uids) => { const seenH = new Set(); const dedup = []; (uids || []).forEach(u => { if (dedup.length >= 4) return; const h = (G.roster || []).find(x => x && x.uid === u); if (!h || seenH.has(h.id)) return; seenH.add(h.id); dedup.push(u); }); G.partyUids = dedup; persist(); updateHamletHud(); renderStagecoach(); } };
    if (window.DDEmbarkReadinessBanner && typeof window.DDEmbarkReadinessBanner.renderReadiness === 'function') {
      window.DDEmbarkReadinessBanner.renderReadiness(G);
    }
    if (window.DDSanctuaryEvoAdvisor && typeof window.DDSanctuaryEvoAdvisor.renderAdvisor === 'function') {
      window.DDSanctuaryEvoAdvisor.renderAdvisor(G);
    }
    if (window.DDPartySynergyRankBar && typeof window.DDPartySynergyRankBar.renderPartySynergyBar === 'function') {
      window.DDPartySynergyRankBar.renderPartySynergyBar(G, {
        ddSystems: window.DDSystems,
        onSorted: (res) => {
          showBanner(isEn() ? `🎯 Auto-arranged optimal party ranks (${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} fit)!` : `🎯 已一键排布最优站位（${res.currentFitCount}→${res.optimalFitCount}/${res.partyCount} 契合）！`);
          persist(); updateHamletHud(); renderStagecoach();
        }
      });
    } }

  function _ddUiSvg(k) {
    const M = {
      hp: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20.5S4 15.2 4 9.2A4.5 4.5 0 0 1 12 6.4a4.5 4.5 0 0 1 8 2.8c0 6-8 11.3-8 11.3z" fill="#ef4444" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      dmg: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 3l6 6-9.5 9.5-3.5 1.5 1.5-3.5L15 3z" fill="#cbd5e1" stroke="#160f0d" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 13.5l4 4" stroke="#f4b942" stroke-width="2" stroke-linecap="round"/></svg>',
      spd: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6l.5-8z" fill="#facc15" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      gold: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#f4b942" stroke="#160f0d" stroke-width="1.8"/><circle cx="12" cy="12" r="4" stroke="#7c5012" stroke-width="1.5"/></svg>',
      heirloom: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 3h6l-1 4 4 4-2 9H8l-2-9 4-4-1-4z" fill="#c084fc" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      ore: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 11h14l-2 4H7l-2-4zm3 4h8l1.5 5H6.5L8 15z" fill="#94a3b8" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      castle: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20V9l4-3 4 3 4-3 4 3v11H4z" fill="#caa46a" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      tavern: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="7" width="11" height="13" rx="2" fill="#f59e0b" stroke="#160f0d" stroke-width="1.7"/><path d="M16 10h2.5a2.5 2.5 0 0 1 0 5H16" stroke="#fde68a" stroke-width="1.7"/></svg>',
      lock: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" fill="#d4af37" stroke="#160f0d" stroke-width="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#e2d4b7" stroke-width="1.7"/></svg>',
      stress: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#7c3aed" stroke="#160f0d" stroke-width="1.7"/><path d="M12 7v5l3 2" stroke="#f5d0fe" stroke-width="1.8" stroke-linecap="round"/></svg>',
      book: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z" fill="#62be82" stroke="#160f0d" stroke-width="1.7" stroke-linejoin="round"/></svg>',
      star: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3z" fill="#fde047" stroke="#160f0d" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      recruit: '<svg class="dd-ui-svg dd-inline-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="8" r="3.5" fill="#231916"/><path d="M3.5 19a6.5 6.5 0 0 1 13 0" fill="#231916"/><path d="M18 8v6M15 11h6" stroke="#231916" stroke-width="2.2" stroke-linecap="round"/></svg>'
    };
    return M[k] || '';
  }

  function renderHamletFacilitiesBar() {
    const bar = document.getElementById('hamletFacilitiesBar');
    if (!bar || !window.DDSystems) return;
    if (!G.facilities) G.facilities = { blacksmith: 1, guild: 1, sanitarium: 1, stagecoach: 1 };
    const partyHeroes = G.partyUids.map(u => G.roster.find(x => x.uid === u)).filter(Boolean);
    const aura = DDSystems.computePartyAffiliationAura(partyHeroes); if (window.DDEvents) DDEvents.emit('sanctuary:refresh', { state: G, onResult: (r) => { const c = (window.__ddLiveBusCache = window.__ddLiveBusCache || {}); c.sanctuary = Object.assign(c.sanctuary || {}, r || {}); } });
    const auraText = aura.active.length
      ? aura.active.map(a => isEn() ? `${a.svg || ''}${a.en || a.zh} (${a.auraDescEn || a.auraDesc})` : `${a.svg || ''}${a.zh}（${a.auraDesc}）`).join(' · ')
      : (isEn() ? 'Deploy 2+ heroes of the same faction to activate Faction Aura' : '同阵营上阵≥2人激活阵营光环');
    const restMax = (G.facilities.sanitarium || 1) + 1;
    bar.innerHTML = `
      <div class="hamlet-fac-head">
        <div style="font-weight:900;font-size:13.5px;color:#ffe799;">${isEn() ? `${_ddUiSvg('castle')}Hamlet Facilities · Week ${G.week || 1} · ${_ddUiSvg('heirloom')}Heirlooms ${G.heirlooms || 0} · ${_ddUiSvg('tavern')}Resting ${(G.restingUids || []).length}/${restMax} <span class="ironman-badge">${_ddUiSvg('lock')}Ironman Save #${G.saveSeq || 0}</span>` : `${_ddUiSvg('castle')}城镇设施升级 · 第 ${G.week || 1} 周 · ${_ddUiSvg('heirloom')}传家宝 ${G.heirlooms || 0} · ${_ddUiSvg('tavern')}周目休养 ${(G.restingUids || []).length}/${restMax} <span class="ironman-badge">${_ddUiSvg('lock')}实时铁人存档 #${G.saveSeq || 0}</span>`}</div>
        <div style="font-size:11.5px;color:#b8f3d4;">${_ddUiSvg('spd')}${isEn() ? 'Party Aura: ' : '小队光环：'}${auraText}</div>
      </div>
      <div class="hamlet-fac-grid">
        ${DDSystems.DD_FACILITIES.map(f => {
          const lv = G.facilities[f.id] || 1;
          const isMax = lv >= f.maxLv;
          const c = f.cost(lv);
          const off = (!isMax && DDSystems.computeMaterialGoldOffset)
            ? DDSystems.computeMaterialGoldOffset(c.gold, c.heirlooms, 0, G)
            : { affordable: !isMax && G.gold >= c.gold && (G.heirlooms || 0) >= c.heirlooms, goldPay: c.gold, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: c.heirlooms, totalOre: 0 };
          const canUp = !isMax && off.affordable;
          const fName = isEn() ? (f.en || f.zh) : f.zh;
          const fDesc = (isEn() && typeof f.descByLvEn === 'function') ? f.descByLvEn(lv) : f.descByLv(lv);
          const offsetTag = (off.offsetGold > 0)
            ? (isEn() ? ` · Mat Offset -${off.offsetGold}G` : ` · 材抵-${off.offsetGold}金`)
            : '';
          const costStr = isEn()
            ? `${off.goldPay}G + ${off.totalHeirlooms}H${off.totalOre > 0 ? ` + ${off.totalOre}Ore` : ''}${offsetTag}`
            : `${off.goldPay}金 + ${off.totalHeirlooms}宝${off.totalOre > 0 ? ` + ${off.totalOre}铁` : ''}${offsetTag}`;
          return `
            <div class="fac-card">
              <div class="fac-card-top"><span>${_ddUiSvg('castle')}${fName}</span><span>Lv.${lv}/${f.maxLv}</span></div>
              <div class="fac-card-desc">${fDesc}</div>
              <button class="q-btn ${canUp ? 'q-btn-gold' : ''}" style="margin-top:auto;padding:4px 8px;font-size:11px;" data-up-fac="${f.id}" ${canUp ? '' : 'disabled'}>
                ${isMax ? (isEn() ? 'Max Level' : '已满级') : (isEn() ? `Upgrade Lv.${lv + 1} (${costStr})` : `升至 Lv.${lv + 1} (${costStr})`)}
              </button>
            </div>`;
        }).join('')}
      </div>`;
    bar.querySelectorAll('[data-up-fac]').forEach(btn => {
      btn.onclick = () => {
        const fid = btn.dataset.upFac;
        const f = DDSystems.DD_FACILITIES.find(x => x.id === fid);
        if (!f) return;
        const lv = G.facilities[fid] || 1;
        if (lv >= f.maxLv) return;
        const c = f.cost(lv);
        const off = DDSystems.computeMaterialGoldOffset
          ? DDSystems.computeMaterialGoldOffset(c.gold, c.heirlooms, 0, G)
          : { affordable: G.gold >= c.gold && (G.heirlooms || 0) >= c.heirlooms, goldPay: c.gold, extraHeirlooms: 0, extraOre: 0, offsetGold: 0, totalHeirlooms: c.heirlooms, totalOre: 0 };
        if (!off.affordable) return;
        G.gold -= off.goldPay;
        G.heirlooms = (G.heirlooms || 0) - off.totalHeirlooms;
        if (off.totalOre > 0) G.forgeOre = (G.forgeOre || 0) - off.totalOre;
        G.facilities[fid] = lv + 1;
        const offNote = off.offsetGold > 0
          ? (isEn() ? ` (surplus materials offset ${off.offsetGold}🪙)` : `（盈余材料自动抵扣 ${off.offsetGold}🪙）`)
          : '';
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.90 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🏰 [${f.en || f.zh}] upgraded to Lv.${lv + 1}!${offNote}` : `🏰 【${f.zh}】已升级至 Lv.${lv + 1}！${offNote}`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    if (window.DDHamletFacilityPreview && typeof window.DDHamletFacilityPreview.enhanceHamletFacilities === 'function') {
      window.DDHamletFacilityPreview.enhanceHamletFacilities(G, { facilities: DDSystems.DD_FACILITIES });
    }
  }

  function renderStagecoach() {
    const t = T();
    renderHamletFacilitiesBar();
    document.getElementById('txtCoachHeader').textContent = t.coachHeader(G.week || 1);
    const _ownedHeroIds = new Set((G.roster || []).filter(Boolean).map(x => x.id));
    if (Array.isArray(G.stagecoach)) {
      const _filteredCoach = G.stagecoach.filter(h => h && !_ownedHeroIds.has(h.id));
      if (_filteredCoach.length !== G.stagecoach.length) { G.stagecoach = _filteredCoach; persist(true); }
    }
    const _livingRosterCnt = (G.roster || []).filter(Boolean).length;
    const _needFreeSlots = Math.max(0, 4 - _livingRosterCnt);
    if (_needFreeSlots > 0 && (!G.stagecoach || G.stagecoach.length < _needFreeSlots)) { G.stagecoach = rollStagecoachBatch(Math.max(4, _needFreeSlots), G.roster); persist(true); }
    const coach = G.stagecoach || [];
    const allRosterOwned = _ownedHeroIds.size >= DD_HEROES.length;
    const coachLv = (G.facilities && G.facilities.stagecoach) || 1;
    const baseHireCost = 160 + (coachLv - 1) * 55;
    const isEmergencyFree = _livingRosterCnt < 4;
    const hireCost = isEmergencyFree ? 0 : baseHireCost;
    document.getElementById('stagecoachGrid').innerHTML = coach.length ? coach.map((h, idx) => {
      const st = h.stats;
      const aff = window.DDSystems ? DDSystems.getHeroAffiliation(h.id) : null;
      const skTags = (h.skills || []).map(s => { const sNm = isEn() ? (s.en_name || s.nameEn || s.name) : s.name; return `<span class="q-tag qt-skill" data-coach-sk="${idx}:${s.id}" title="${isEn() ? `Tap to view [${sNm}] details` : `点击查看「${sNm}」详细效果`}">${sNm}</span>`; }).join('');
      const cantAfford = hireCost > 0 && G.gold < hireCost;
      const btnLabel = isEmergencyFree
        ? (isEn() ? `${_ddUiSvg('recruit')}Free Reinforcement (0G)` : `${_ddUiSvg('recruit')}免费援军（0金）`)
        : `${_ddUiSvg('recruit')}${t.hireBtn} (${hireCost}${isEn() ? 'G' : '金'})`;
      return `
        <div class="story-card">
          <div class="card-head">
            <img src="${escapeHtml(h.sprite)}" class="chibi-avatar" style="cursor:pointer" data-coach-inspect="${idx}" title="${isEn() ? 'Tap to inspect full skills & passives' : '点击查看完整技能与被动'}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
            <div style="min-width:0;flex:1">
              <div class="hero-name" style="font-weight:900;font-size:14px;color:#fff5de">${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)} ${aff ? `<span class="prog-pill prog-aff">${aff.svg || ''}${isEn() ? (aff.en || aff.zh) : aff.zh}</span>` : ''}</div>
              <div class="c-sub" style="color:#d6b8ff">${isEn() ? `${h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh} · Lv.${isEmergencyFree ? 0 : coachLv}${isEmergencyFree ? ' · Free' : ''}` : `${h.classZh} · ${isEmergencyFree ? '免费援军 Lv.0' : `起步 Lv.${coachLv}`}`}</div>
            </div>
          </div>
          <div class="hero-stat-pills">
            <span class="hero-stat-pill">${_ddUiSvg('hp')}HP ${st.maxHp}</span>
            <span class="hero-stat-pill">${_ddUiSvg('dmg')}DMG ${getHeroDmgRange(h)}</span>
            <span class="hero-stat-pill">${_ddUiSvg('spd')}SPD ${st.spd}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">${skTags}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
            <button class="q-btn q-btn-gold" style="flex:1;min-width:120px;" data-hire-idx="${idx}" ${cantAfford ? 'disabled' : ''}>${btnLabel}</button>
            ${(function () {
              if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.getVeteranRecruitSpec !== 'function') return '';
              const v2 = window.DDAbyssPrestige.getVeteranRecruitSpec(G, 2);
              const v3 = window.DDAbyssPrestige.getVeteranRecruitSpec(G, 3);
              let out = '';
              if (v2 && v2.unlocked) {
                out += `<button class="q-btn ${v2.affordable ? 'q-btn-mint' : ''}" style="font-size:12px;min-height:44px;padding:6px 10px;" data-hire-vet="${idx}:2" ${v2.affordable ? '' : 'disabled'} title="${isEn() ? 'Recruit Veteran Lv.2 using Heirlooms (0 Gold)' : '消耗传家宝直接征召 Lv.2 老兵（0 金币，防破产重练）'}">${isEn() ? 'Vet Lv.2 (6H)' : '老兵Lv.2 (6宝)'}</button>`;
              }
              if (v3 && v3.unlocked) {
                out += `<button class="q-btn ${v3.affordable ? 'q-btn-coral' : ''}" style="font-size:12px;min-height:44px;padding:6px 10px;" data-hire-vet="${idx}:3" ${v3.affordable ? '' : 'disabled'} title="${isEn() ? 'Recruit Veteran Lv.3 using Heirlooms (0 Gold)' : '消耗传家宝直接征召 Lv.3 老兵（0 金币，直通中期）'}">${isEn() ? 'Vet Lv.3 (12H)' : '老兵Lv.3 (12宝)'}</button>`;
              }
              return out;
            })()}
          </div>
        </div>`;
    }).join('') : `<div class="story-card"><div class="c-sub">${allRosterOwned ? (isEn() ? 'All 12 heroes are already alive in your Hamlet roster.' : '全员已在营地（12 名英雄均已存活在册，无重复角色可招募）。') : t.coachEmpty}</div></div>`;

    document.getElementById('stagecoachGrid').querySelectorAll('[data-hire-idx]').forEach(b => {
      b.onclick = () => {
        const curCoachLv = (G.facilities && G.facilities.stagecoach) || 1;
        const _curLivingCnt = (G.roster || []).filter(Boolean).length;
        const _isFreeReinforce = _curLivingCnt < 4;
        const reqCost = _isFreeReinforce ? 0 : (160 + (curCoachLv - 1) * 55);
        if (reqCost > 0 && G.gold < reqCost) {
          showBanner(isEn() ? `Recruiting this hero requires ${reqCost} Gold!` : `招募该英雄需要 ${reqCost} 金币！`, true);
          return;
        }
        const _hirePeek = G.stagecoach[Number(b.dataset.hireIdx)];
        if (!_hirePeek) return;
        if ((G.roster || []).some(x => x && x.id === _hirePeek.id)) {
          G.stagecoach = G.stagecoach.filter(x => x && x.id !== _hirePeek.id);
          showBanner(isEn() ? `${_hirePeek.en_name || _hirePeek.zh_name} is already alive in your roster!` : `【${_hirePeek.zh_name}】已在营地名册中，不可重复招募！`, true);
          persist(); renderStagecoach();
          return;
        }
        const hired = G.stagecoach.splice(Number(b.dataset.hireIdx), 1)[0];
        if (!hired) return;
        if (reqCost > 0) G.gold -= reqCost;
        hired.uid = 'r_' + (G.nextUid++);
        hired.level = _isFreeReinforce ? 0 : Math.min(6, curCoachLv);
        ensureHeroRpgFields(hired);
        if (window.DDSystems && coachLv >= 2) {
          const wantPos = Math.min(3, 1 + Math.floor(coachLv / 2));
          while (hired.posQuirks.length < wantPos) {
            const q = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, hired.posQuirks.map(x => x.id));
            if (!q) break;
            hired.posQuirks.push({ id: q.id, locked: false });
          }
        }
        if (typeof applyRecruitmentDegradeRoll === 'function') {
          applyRecruitmentDegradeRoll(hired);
        }
        hired.hp = getHeroMaxHp(hired); hired.stress = 0;
        G.roster.push(hired);
        if (G.partyUids.length < 4) G.partyUids.push(hired.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx(hired.isDegraded ? 'trap_snap' : 'virtue_chime', { gainScale: 0.86 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        if (hired.isDegraded) {
          showBanner(isEn() ? `[Swapped!] ${hired.en_name || hired.zh_name} turned out to be a Work-Uniform Stand-in (+25% Gold)! Awaken at Sanitarium for 400G.` : `【入营露馅】${hired.zh_name} 招募入营后竟变成了【DS 穿工作服顶包】（金币 +25%）！可在疗养院 400G 觉醒恢复完整体！`, true);
        } else {
          showBanner(isEn() ? `🤝 Recruited [${hired.en_name || hired.zh_name}]! Tap portrait anytime to inspect skills.` : `🤝 已招募【${hired.zh_name}】入营！点击头像可随时查看技能详情。`);
        }
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-hire-vet]').forEach(b => {
      b.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.recruitVeteranHero !== 'function') return;
        const parts = String(b.dataset.hireVet || '').split(':');
        const idx = Number(parts[0]);
        const tierLv = Number(parts[1]) || 2;
        const peek = G.stagecoach[idx];
        if (!peek) return;
        if ((G.roster || []).some(x => x && x.id === peek.id)) {
          G.stagecoach = G.stagecoach.filter(x => x && x.id !== peek.id);
          showBanner(isEn() ? `${peek.en_name || peek.zh_name} is already alive in your roster!` : `【${peek.zh_name}】已在营地名册中，不可重复征召！`, true);
          persist(); renderStagecoach();
          return;
        }
        const spec = window.DDAbyssPrestige.getVeteranRecruitSpec(G, tierLv);
        if (!spec || !spec.affordable) {
          showBanner(isEn() ? `Need ${spec ? spec.heirlooms : 6} Heirlooms for Veteran recruit!` : `传家宝不足（需 ${spec ? spec.heirlooms : 6}🏺）！`, true);
          return;
        }
        const hired = G.stagecoach.splice(idx, 1)[0];
        if (!hired) return;
        const res = window.DDAbyssPrestige.recruitVeteranHero(G, hired, tierLv);
        if (!res.ok) { G.stagecoach.splice(idx, 0, hired); showBanner('' + res.reason, true); return; }
        hired.uid = 'r_' + (G.nextUid++);
        ensureHeroRpgFields(hired);
        if (window.DDSystems) {
          const wantPos = Math.min(3, res.quirks || 1);
          while (hired.posQuirks.length < wantPos) {
            const q = DDSystems.rollRandomQuirk(DDSystems.DD_POS_QUIRKS, hired.posQuirks.map(x => x.id));
            if (!q) break;
            hired.posQuirks.push({ id: q.id, locked: false });
          }
        }
        hired.hp = getHeroMaxHp(hired); hired.stress = 0;
        G.roster.push(hired);
        if (G.partyUids.length < 4) G.partyUids.push(hired.uid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn()
          ? `🎖️ Veteran ${hired.en_name || hired.zh_name} (Lv.${hired.level}) recruited for ${res.heirloomsSpent}🏺 (0 Gold)!`
          : `🎖️ 消耗 ${res.heirloomsSpent}🏺 征召老兵【${hired.zh_name}】(Lv.${hired.level} · 满血零压入营)！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-coach-inspect]').forEach(el => {
      el.onclick = () => {
        const h = G.stagecoach[Number(el.dataset.coachInspect)];
        if (h) openUnitDetailModal(h);
      };
    });
    document.getElementById('stagecoachGrid').querySelectorAll('[data-coach-sk]').forEach(el => {
      el.onclick = () => {
        const [iStr, skId] = el.dataset.coachSk.split(':');
        const h = G.stagecoach[Number(iStr)];
        if (h) openUnitDetailModal(h, skId);
      };
    });
    if (window.DDStagecoachRecruitAdvisor && typeof window.DDStagecoachRecruitAdvisor.enhanceStagecoach === 'function') {
      window.DDStagecoachRecruitAdvisor.enhanceStagecoach(document.getElementById('stagecoachGrid'), G, {
        isEn: isEn(),
        hireCost,
        isEmergencyFree
      });
    }

    const sanLv = (G.facilities && G.facilities.sanitarium) || 1;
    const sanDisc = Math.max(0.4, 1 - (sanLv - 1) * 0.12);
    const lockCost = Math.round(140 * sanDisc);
    const remCost = Math.round(160 * sanDisc);
    const cureCost = Math.round(90 * sanDisc);
    const restMax = sanLv + 1;
    if (!Array.isArray(G.restingUids)) G.restingUids = [];

    document.getElementById('txtRosterHeader').textContent = t.rosterHeader(G.roster.length);
    if (window.DDRosterFilterBar && typeof window.DDRosterFilterBar.renderRosterToolbar === 'function') {
      window.DDRosterFilterBar.renderRosterToolbar(G, {
        getHeroMaxHp,
        onSquadFilled: (res) => {
          if (res && res.added > 0) {
            showBanner(isEn() ? `Auto-filled ${res.added} healthiest hero(es) (${res.partyCount}/4 in party).` : `已按健康度优先补齐 ${res.added} 名出征队员（当前 ${res.partyCount}/4 人）。`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        },
        onFilterChange: () => renderStagecoach()
      });
    }
    document.getElementById('rosterGrid').innerHTML = G.roster.map(h => {
      ensureHeroRpgFields(h);
      const inParty = G.partyUids.includes(h.uid);
      const isResting = G.restingUids.includes(h.uid);
      const eqCnt = Object.values(h.equipment || {}).filter(Boolean).length;
      const aff = window.DDSystems ? DDSystems.getHeroAffiliation(h.id) : null;
      const evoKitCard = (window.DDSkillEvolution && DDSkillEvolution.resolveHeroKit) ? DDSkillEvolution.resolveHeroKit(h) : null;
      const curEvoSpec = evoKitCard ? evoKitCard.spec : null;
      const curEvoPassive = evoKitCard ? evoKitCard.passive : null;
      const pathHtml = `
        <div class="prog-row" style="align-items:center;">
          <span style="font-size:10.5px;font-weight:800;color:#d6b8ff;">🌟 ${isEn() ? 'Skill Path:' : '技能流派：'}</span>
          <span class="prog-pill ${curEvoSpec ? 'prog-pos' : 'prog-aff'}" title="${curEvoPassive ? curEvoPassive.desc : (isEn() ? 'Cast skills in combat to build mastery, then unlock Tier 1/2 awakenings at the Guild' : '战斗中多施放技能累积熟练度后于冒险者工会学习一阶/二阶进阶')}">${curEvoSpec ? `${curEvoSpec.stage === 2 ? (isEn() ? '👑T2' : '👑二阶') : (isEn() ? '★T1' : '★一阶')}·${isEn() ? (curEvoSpec.en || curEvoSpec.zh) : curEvoSpec.zh}` : (isEn() ? 'Base Form (0/2)' : '基础形态 (0/2阶)')}</span>
          ${curEvoPassive ? `<span class="prog-pill prog-mem" title="${curEvoPassive.desc}">✨${isEn() ? (curEvoPassive.en || curEvoPassive.zh) : curEvoPassive.zh}</span>` : ''}
          <button class="prog-mini-btn" style="padding:2px 7px;border-radius:8px;background:#5a3b8c;color:#ffe799;" data-goto-guild="${h.uid}">${isEn() ? '📜 Guild Rank' : '📜 公会进阶'}</button>
        </div>`;
      const fpCard = (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].fixedPassive) || h.fixedPassive || null;
      const passiveHtml = (fpCard || curEvoPassive) ? `
        <div class="trait-inline-box">
          ${fpCard ? (isEn() ? `<div class="trait-fixed-line">🌟 <b>Innate Passive [${escapeHtml(fpCard.en_name || fpCard.en || fpCard.name)}]</b>: ${escapeHtml(fpCard.en_desc || fpCard.descEn || fpCard.desc)}</div>` : `<div class="trait-fixed-line">🌟 <b>原生被动【${escapeHtml(fpCard.name)}】</b>：${escapeHtml(fpCard.desc)}</div>`) : ''}
          ${curEvoPassive ? (isEn() ? `<div class="trait-passive-line">✨ <b>Path Passive [${escapeHtml(curEvoPassive.en || curEvoPassive.zh)}]</b>: ${escapeHtml(curEvoPassive.descEn || curEvoPassive.desc)}</div>` : `<div class="trait-passive-line">✨ <b>流派被动【${escapeHtml(curEvoPassive.zh)}】</b>：${escapeHtml(curEvoPassive.desc)}</div>`) : ''}
        </div>` : '';
      const quirkPills = window.DDSystems ? [
        ...(h.posQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[q.id]; if (!def) return '';
          const qNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const qDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-pos" title="${escapeHtml(qDesc)}">${q.locked ? '🔒' : '★'}${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDesc)})</span>${q.locked ? `<button class="prog-mini-btn" data-unlock-q="${h.uid}:${q.id}" title="${isEn() ? 'Unlock quirk (no refund)' : '解锁此怪癖（不退还金币）'}">${isEn() ? 'Unlock' : '解'}</button>` : `<button class="prog-mini-btn" data-lock-q="${h.uid}:${q.id}" title="${isEn() ? `Lock positive quirk (${lockCost}G, max 3)` : `锁定正面怪癖(${lockCost}G，上限3个)`}">${isEn() ? 'Lock' : '锁'}</button>`}</span>`;
        }),
        ...(h.negQuirks || []).map(q => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof q === 'string' ? q : q.id]; if (!def) return '';
          const qNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const qDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-neg" title="${escapeHtml(qDesc)}"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" style="display:inline-block;vertical-align:-1.5px"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg> ${escapeHtml(qNm)}<span class="trait-pill-desc">(${escapeHtml(qDesc)})</span><button class="prog-mini-btn" data-rem-q="${h.uid}:${def.id}" title="${isEn() ? `Remove negative quirk (${remCost}G)` : `移除负面怪癖(${remCost}G)`}">${isEn() ? 'Purge' : '除'}</button></span>`;
        }),
        ...(h.diseases || []).map(d => {
          const def = DDSystems.DD_QUIRK_BY_ID[typeof d === 'string' ? d : d.id]; if (!def) return '';
          const dNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
          const dDesc = isEn() ? (def.descEn || def.desc) : def.desc;
          return `<span class="prog-pill prog-dis" title="${escapeHtml(dDesc)}">☣️${escapeHtml(dNm)}<span class="trait-pill-desc">(${escapeHtml(dDesc)})</span><button class="prog-mini-btn" data-cure-d="${h.uid}:${def.id}" title="${isEn() ? `Cure disease (${cureCost}G)` : `治愈疾病(${cureCost}G)`}">${isEn() ? 'Cure' : '治'}</button></span>`;
        }),
      ].join('') : '';
      const memPills = window.DDSystems ? (h.memories || []).map(mid => {
        const def = DDSystems.DD_MEMORY_BY_ID[mid];
        if (!def) return '';
        const mNm = isEn() ? (def.en || def.name || def.zh) : def.zh;
        const mDesc = isEn() ? (def.descEn || def.desc) : def.desc;
        return `<span class="prog-pill prog-mem" title="${escapeHtml(mDesc)}">🧠${escapeHtml(mNm)}<span class="trait-pill-desc">(${escapeHtml(mDesc)})</span></span>`;
      }).join('') : '';
      const canInscribe = window.DDSystems && (h.memorySlots || 0) > (h.memories || []).length;
      const topBond = window.DDSystems ? G.partyUids.filter(u => u !== h.uid).map(u => {
        const lv = DDSystems.getBondLevel(G.bonds, h.uid, u);
        const mate = G.roster.find(x => x.uid === u);
        const mName = mate ? (isEn() ? (mate.en_name || (DD_HERO_BY_ID[mate.id] && DD_HERO_BY_ID[mate.id].en_name) || mate.zh_name) : mate.zh_name) : '';
        return (mate && lv !== 0) ? `${mName}(${lv > 0 ? '+' + lv : lv})` : '';
      }).filter(Boolean).slice(0, 2).join(' ') : '';

      return `
        <div class="story-card" style="${isResting ? 'opacity:0.86;border-color:#4ad295;' : ''}">
          <div class="card-head">
            <img src="${escapeHtml(h.sprite)}" class="chibi-avatar" style="cursor:pointer" data-roster-inspect="${h.uid}" title="${isEn() ? 'Tap to inspect skills & passives' : '点击查看技能与被动'}" alt="${escapeHtml(isEn() ? (h.en_name || h.zh_name) : h.zh_name)}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:900;font-size:13.5px">${escapeHtml(isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name)} ${inParty ? `<span class="q-tag qt-party">${t.inParty}</span>` : ''} ${h.isDegraded ? (isEn() ? '<span class="prog-pill prog-neg">Degraded</span>' : '<span class="prog-pill prog-neg">算力降频</span>') : ((h.awakened || h.awakenedFromDegrade) ? (isEn() ? '<span class="prog-pill prog-pos">Awakened</span>' : '<span class="prog-pill prog-pos">觉醒完整体</span>') : '')} ${isResting ? (isEn() ? '<span class="prog-pill prog-pos">Resting</span>' : '<span class="prog-pill prog-pos">周目休养中</span>') : ''} ${aff ? `<span class="prog-pill prog-aff">${aff.svg || ''}${isEn() ? (aff.en || aff.zh) : aff.zh}</span>` : ''}</div>
              <div class="c-sub">${isEn() ? `${h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh} · Lv.${h.level} · Gear ${eqCnt}/10${curEvoSpec ? ` · ${curEvoSpec.en || curEvoSpec.zh}` : ''}` : `${h.classZh} · Lv.${h.level} · 装备 ${eqCnt}/10 ${curEvoSpec ? `· ${curEvoSpec.zh}` : ''}`}</div>
            </div>
          </div>
          <div class="hero-stat-pills">
            <span class="hero-stat-pill">${_ddUiSvg('hp')}HP ${h.hp}/${getHeroMaxHp(h)}</span>
            <span class="hero-stat-pill">${_ddUiSvg('stress')}${isEn() ? 'Stress' : '压力'} ${h.stress}/200</span>
            ${h.injured ? `<span class="hero-stat-pill" style="color:#fca5a5;">${isEn() ? 'Injured' : '重伤'}</span>` : ''}
            ${topBond ? `<span class="hero-stat-pill" style="color:#f9a8d4;">${topBond}</span>` : ''}
          </div>
          ${pathHtml}
          ${passiveHtml}
          ${(quirkPills || memPills) ? `<div class="prog-row">${quirkPills}${memPills}</div>` : ''}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            ${(!inParty && !isResting) ? `<button class="q-btn q-btn-mint" data-join="${h.uid}">${t.joinParty}</button>` : ''}
            <button class="q-btn q-btn-gold" data-roster-inspect="${h.uid}">${_ddUiSvg('book')}${isEn() ? 'Skills' : '技能'}</button>
            <button class="q-btn q-btn-cream" data-go-gear="${h.uid}">${t.goGear}</button>
            <button class="q-btn ${isResting ? 'q-btn-mint' : ''}" data-rest-toggle="${h.uid}">${_ddUiSvg('tavern')}${isEn() ? (isResting ? 'Cancel Rest' : `Tavern Rest(${Math.round(160 * sanDisc)}G)`) : (isResting ? '取消休养' : `周目休养(${Math.round(160 * sanDisc)}金)`)}</button>
            ${canInscribe ? `<button class="q-btn q-btn-gold" data-inscribe-mem="${h.uid}">${_ddUiSvg('star')}${isEn() ? 'Inscribe Memory(150G)' : '铭刻记忆(150金)'}</button>` : ''}
            <button class="q-btn" data-dismiss="${h.uid}">${t.dismiss}</button>
          </div>
        </div>`;
    }).join('');

    const rg = document.getElementById('rosterGrid');
    rg.querySelectorAll('[data-join]').forEach(b => {
      b.onclick = () => {
        if (G.partyUids.length >= 4) return;
        if ((G.restingUids || []).includes(b.dataset.join)) return;
        const cand = (G.roster || []).find(x => x && x.uid === b.dataset.join);
        if (!cand) return;
        const partyHeroIds = new Set(G.partyUids.map(u => { const m = (G.roster || []).find(x => x && x.uid === u); return m ? m.id : null; }).filter(Boolean));
        if (partyHeroIds.has(cand.id)) {
          showBanner(isEn() ? `${cand.en_name || cand.zh_name} is already in the active party!` : `【${cand.zh_name}】已在出战编队中，禁止同角色重复上阵！`, true);
          return;
        }
        G.partyUids.push(b.dataset.join);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-go-gear]').forEach(b => {
      b.onclick = () => openEquipScreen(b.dataset.goGear, 'hamlet');
    });
    rg.querySelectorAll('[data-roster-inspect]').forEach(el => {
      el.onclick = () => {
        const h = G.roster.find(x => x.uid === el.dataset.rosterInspect);
        if (h) openUnitDetailModal(h);
      };
    });
    rg.querySelectorAll('[data-rest-toggle]').forEach(b => {
      b.onclick = () => {
        const uid = b.dataset.restToggle;
        const _earlyRestSafe = (Number(G.week) || 1) <= 3;
        const restCost = (_earlyRestSafe && (Number(G.gold) || 0) < 260) ? 0 : Math.round(160 * sanDisc * (_earlyRestSafe ? 0.5 : 1));
        if (!Array.isArray(G.restingUids)) G.restingUids = [];
        if (!G.restPaidGold || typeof G.restPaidGold !== 'object') G.restPaidGold = {};
        if (G.restingUids.includes(uid)) {
          G.restingUids = G.restingUids.filter(u => u !== uid);
          const refund = Number(G.restPaidGold[uid] || 0);
          if (refund > 0) { G.gold += refund; delete G.restPaidGold[uid]; showBanner(isEn() ? `🍺 Cancelled rest and refunded ${refund}G!` : `🍺 已取消休养并全额退还 ${refund}G！`); }
          else { showBanner(isEn() ? '🍺 Cancelled weekly rest!' : '🍺 已取消周目休养！'); }
        } else {
          if (G.restingUids.length >= restMax) { showBanner(isEn() ? `🍺 Rest slots full (${restMax}). Upgrade facility for more slots!` : `🍺 疗养院/酒馆休养槽位已满（${restMax}人），请升级设施！`, true); return; }
          if (G.gold < restCost) { showBanner(isEn() ? `Weekly rest requires ${restCost} Gold!` : `安排周目休养需要 ${restCost} 金币！`, true); return; }
          G.gold -= restCost;
          G.restPaidGold[uid] = restCost;
          G.restingUids.push(uid);
          G.partyUids = G.partyUids.filter(u => u !== uid);
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('camp_rest', { gainScale: 0.78 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(isEn() ? `🍺 Scheduled weekly rest for ${restCost}G (full HP, -80 Stress & cures after next expedition)!` : `🍺 已花费 ${restCost}G 安排周目休养（下一次远征结束自动满血、减压80并治愈重伤与疾病）！`);
        }
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-goto-guild]').forEach(b => {
      b.onclick = () => { showHamlet('secGuild'); };
    });
    rg.querySelectorAll('[data-lock-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.lockQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const lockedCnt = (h.posQuirks || []).filter(x => x && x.locked).length;
        if (lockedCnt >= 3) { showBanner(isEn() ? '🔒 Max 3 locked positive quirks per hero (unlock one first to free a slot)!' : '🔒 每名英雄最多同时锁定 3 个正面怪癖（可先点击「解」释放槽位）！', true); return; }
        if (G.gold < lockCost) { showBanner(isEn() ? `Locking a quirk requires ${lockCost} Gold!` : `锁定怪癖需要 ${lockCost} 金币！`, true); return; }
        const q = (h.posQuirks || []).find(x => x.id === qid);
        if (!q || q.locked) return;
        G.gold -= lockCost; q.locked = true;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('buff', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🔒 Locked positive quirk (${lockedCnt + 1}/3)!` : `🔒 已锁定正面怪癖（${lockedCnt + 1}/3）！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-unlock-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.unlockQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const q = (h.posQuirks || []).find(x => x.id === qid);
        if (!q || !q.locked) return;
        q.locked = false;
        showBanner(isEn() ? '🔓 Unlocked positive quirk!' : '🔓 已解除正面怪癖锁定！');
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-rem-q]').forEach(b => {
      b.onclick = () => {
        const [uid, qid] = b.dataset.remQ.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h || G.gold < remCost) { showBanner(isEn() ? `Removing a negative quirk requires ${remCost} Gold!` : `移除负面怪癖需要 ${remCost} 金币！`, true); return; }
        G.gold -= remCost;
        h.negQuirks = (h.negQuirks || []).filter(x => (typeof x === 'string' ? x : x.id) !== qid);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.82 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? '✨ Negative quirk removed!' : `✨ 负面怪癖已成功移除！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-cure-d]').forEach(b => {
      b.onclick = () => {
        const [uid, did] = b.dataset.cureD.split(':');
        const h = G.roster.find(x => x.uid === uid);
        if (!h || G.gold < cureCost) { showBanner(isEn() ? `Curing disease requires ${cureCost} Gold!` : `治愈疾病需要 ${cureCost} 金币！`, true); return; }
        G.gold -= cureCost;
        h.diseases = (h.diseases || []).filter(x => (typeof x === 'string' ? x : x.id) !== did);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('heal', { gainScale: 0.85 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? '💊 Disease cured!' : `💊 疾病已治愈！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-inscribe-mem]').forEach(b => {
      b.onclick = () => {
        const h = G.roster.find(x => x.uid === b.dataset.inscribeMem);
        if (!h || !window.DDSystems) return;
        if (G.gold < 150) { showBanner(isEn() ? 'Engraving a Hero Memory requires 150 Gold!' : '铭刻英雄记忆需要 150 金币！', true); return; }
        const avail = DDSystems.DD_MEMORIES.filter(m => !(h.memories || []).includes(m.id));
        if (!avail.length) return;
        const pick = avail[Math.floor(Math.random() * avail.length)];
        G.gold -= 150;
        h.memories.push(pick.id);
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🧠 ${h.en_name || h.zh_name} engraved permanent memory [${pick.en || pick.zh}] (${pick.descEn || pick.desc})! Lost upon death.` : `🧠 ${h.zh_name} 铭刻永久记忆【${pick.zh}】(${pick.desc})！阵亡后将清零。`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    rg.querySelectorAll('[data-dismiss]').forEach(b => {
      b.onclick = () => {
        const uid = b.dataset.dismiss;
        const h = G.roster.find(x => x.uid === uid);
        if (!h) return;
        const eqCount = Object.values(h.equipment || {}).filter(Boolean).length;
        const hDisp = isEn() ? (h.en_name || h.zh_name) : h.zh_name;
        openConfirmModal(
          isEn() ? '⚠️ Confirm Dismiss Hero' : '⚠️ 确认遣散英雄',
          isEn() ? `Dismiss <b>${hDisp}</b> (Lv.${h.level})?${eqCount > 0 ? `<br><b>${eqCount} equipped item(s)</b> will be safely returned to the Vault.` : ''}` : `确定要遣散 <b>${h.zh_name}</b> (Lv.${h.level}) 吗？${eqCount > 0 ? `<br>其已穿戴的 <b>${eqCount} 件装备</b> 将自动卸下并退回仓库。` : ''}`,
          () => {
            if (h.equipment) {
              Object.keys(h.equipment).forEach(sk => {
                if (h.equipment[sk]) { G.vault.push(h.equipment[sk]); h.equipment[sk] = null; }
              });
            }
            G.partyUids = G.partyUids.filter(u => u !== uid);
            G.restingUids = (G.restingUids || []).filter(u => u !== uid);
            G.roster = G.roster.filter(x => x.uid !== uid);
            showBanner(isEn() ? `👋 Dismissed ${hDisp}${eqCount > 0 ? ` (${eqCount} item(s) returned to Vault)` : ''}.` : `👋 已遣散 ${h.zh_name}${eqCount > 0 ? `，${eqCount} 件装备已安全退回仓库` : ''}。`);
            persist(); updateHamletHud(); renderStagecoach();
          }
        );
      };
    });
    renderCampHeroPathsSection();
    renderGraveyardSection();
  }

  let _campPathHeroUid = null;
  function renderCampHeroPathsSection() {
    const box = document.getElementById('campHeroPathsSection');
    if (!box || !window.DDSystems || typeof DDSystems.getHeroPathsForHero !== 'function') return;
    if (!Array.isArray(G.roster) || !G.roster.length) {
      box.innerHTML = '';
      return;
    }
    if (!G.heroPaths || typeof G.heroPaths !== 'object' || Array.isArray(G.heroPaths)) G.heroPaths = {};
    let hero = G.roster.find(h => h && h.uid === _campPathHeroUid) || G.roster[0];
    if (!hero) { box.innerHTML = ''; return; }
    _campPathHeroUid = hero.uid;
    const paths = DDSystems.getHeroPathsForHero(hero.id);
    const curPath = DDSystems.resolveHeroPath ? DDSystems.resolveHeroPath(hero.id, hero.heroPath || G.heroPaths[hero.id] || 'wanderer').id : (hero.heroPath || 'wanderer');
    const heroOpts = G.roster.map(h => {
      const hNm = isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name || h.id) : (h.zh_name || h.id);
      return `<option value="${escapeHtml(h.uid)}" ${h.uid === hero.uid ? 'selected' : ''}>${escapeHtml(hNm)} · Lv.${h.level || 0}</option>`;
    }).join('');
    const cardsHtml = paths.map(p => {
      const isAct = p.id === curPath;
      const pm = DDSystems.computeHeroProgressionMods(Object.assign({}, hero, { heroPath: p.id }));
      const baseStats = hero.stats || {};
      const estHp = Math.max(12, Math.round((baseStats.maxHp || 40) * (1 + (pm.maxHpPct || 0) / 100)));
      const estProt = Math.max(0, Math.min(60, (baseStats.prot || 5) + (pm.prot || 0)));
      const estSpd = (baseStats.spd || 5) + (pm.spd || 0);
      const estDodge = (baseStats.dodge || 10) + (pm.dodge || 0);
      const estDmg = (pm.dmgPct || 0);
      const estRx = (pm.reactDmgPct || 0);
      const sigBadge = (p.sigHook && p.sigHook.label) ? `<div class="camp-path-sig">★ ${escapeHtml(isEn() ? (p.sigHook.labelEn || p.sigHook.label) : p.sigHook.label)}</div>` : '';
      return `<button type="button" class="camp-path-card${isAct ? ' active' : ''}" data-camp-path-id="${escapeHtml(p.id)}" aria-pressed="${isAct ? 'true' : 'false'}">
        <div class="camp-path-head"><span>${p.icon || '🧭'} ${escapeHtml(isEn() ? (p.en || p.zh) : p.zh)}</span>${isAct ? `<span class="camp-path-tag">${isEn() ? 'Active' : '已启用'}</span>` : ''}</div>
        <div class="camp-path-desc">${escapeHtml(isEn() ? (p.descEn || p.desc || '') : (p.desc || ''))}</div>
        ${sigBadge}
        <div class="camp-path-preview">${isEn() ? `HP ${estHp} · DMG ${estDmg >= 0 ? '+' : ''}${estDmg}% · PROT ${estProt}% · SPD ${estSpd} · DODGE ${estDodge}${estRx ? ` · RXN+${estRx}%` : ''}` : `HP ${estHp} · 伤 ${estDmg >= 0 ? '+' : ''}${estDmg}% · 甲 ${estProt}% · 速 ${estSpd} · 闪 ${estDodge}${estRx ? ` · 反应+${estRx}%` : ''}`}</div>
      </button>`;
    }).join('');
    box.innerHTML = `<div class="camp-paths-bar">
      <div class="camp-paths-title">${isEn() ? '🧭 Hero Paths · Camp Spec Switcher' : '🧭 英雄道途 · 营地实时构筑切换'}</div>
      <select id="campPathHeroSelect" class="q-select" aria-label="${isEn() ? 'Select hero to switch path' : '选择切换道途的英雄'}">${heroOpts}</select>
    </div>
    <div class="camp-paths-grid">${cardsHtml}</div>`;
    const sel = document.getElementById('campPathHeroSelect');
    if (sel) {
      sel.onchange = () => {
        _campPathHeroUid = sel.value;
        renderCampHeroPathsSection();
      };
    }
    box.querySelectorAll('[data-camp-path-id]').forEach(btn => {
      btn.onclick = () => {
        const pid = btn.getAttribute('data-camp-path-id');
        if (!pid || !DDSystems.isValidHeroPath(hero.id, pid)) return;
        hero.heroPath = pid;
        G.heroPaths[hero.id] = pid;
        const pDef = DDSystems.resolveHeroPath(hero.id, pid);
        showBanner(isEn() ? `🧭 ${hero.en_name || hero.zh_name} switched Hero Path: ${pDef.en || pDef.zh}` : `🧭 ${hero.zh_name} 已切换道途：${pDef.zh}`);
        persist();
        renderCampHeroPathsSection();
      };
    });
    if (window.DDHeroPathDeltaStrip && typeof window.DDHeroPathDeltaStrip.enhanceCampHeroPaths === 'function') {
      window.DDHeroPathDeltaStrip.enhanceCampHeroPaths(G, { ddSystems: window.DDSystems });
    }
  }

  function renderGraveyardSection() {
    const box = document.getElementById('graveyardSection');
    if (!box) return;
    if (!Array.isArray(G.graveyard)) G.graveyard = [];
    const pr = G.pendingResurrection;
    let resHtml = '';
    if (pr && Array.isArray(pr.candidates) && pr.candidates.length) {
      resHtml = `
        <div class="resurrect-banner">
          <div style="display:flex;gap:12px;align-items:center;margin-bottom:8px;">
            <img src="${resolvePropPath('prop_resurrection')}" style="width:76px;height:76px;border-radius:12px;border:2px solid #f5b83d;box-shadow:0 0 18px rgba(94,234,212,0.45);object-fit:cover;" alt="resurrect">
            <div>
              <div style="font-weight:900;font-size:15px;color:#ffe799;">${isEn() ? '🕯️ From Beyond · Graveyard Resurrection!' : '🕯️ 彼岸回响 · 墓地复活奇遇！'}</div>
              <div class="prop-lore" style="margin:4px 0 0;">${isEn() ? '"Pale golden soulfire flickers atop the ancient headstones tonight as fallen comrades emerge from the mist — the rift holds only long enough to call one soul back."' : '“墓园深处的旧石碑在今夜亮起幽金色的魂火，迷雾中浮现出昔日战友模糊的轮廓——冥界裂隙仅能维持片刻，你只能将一位亡魂唤回尘世。”'}</div>
            </div>
          </div>
          <div class="grave-grid">
            ${pr.candidates.map(c => `
              <div class="grave-card" style="border-color:#f5b83d;">
                <img src="${escapeHtml(c.sprite)}" alt="${escapeHtml(isEn() ? (c.en_name || c.zh_name) : c.zh_name)}" style="filter:none;">
                <div style="min-width:0;flex:1">
                  <div style="font-weight:900;font-size:12.5px;color:#ffe799;">${escapeHtml(isEn() ? (c.en_name || c.zh_name) : c.zh_name)} · Lv.${c.level || 0}</div>
                  <div style="font-size:10.5px;color:#d6c9ef;">${escapeHtml(isEn() ? (c.classEn || c.classZh) : c.classZh)} · ${isEn() ? `Fallen Week ${c.weekDied}` : `第${c.weekDied}周陨落`}</div>
                  <button class="q-btn q-btn-gold" style="margin-top:4px;padding:3px 8px;font-size:11px;" data-resurrect-uid="${c.uid}">${isEn() ? '✨ Call Back' : '✨ 唤回尘世'}</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="margin-top:8px;text-align:right;">
            <button class="q-btn" id="btnDeclineResurrect" style="font-size:11px;">${isEn() ? '🕯️ Let Them Rest (Decline)' : '🕯️ 令其安息（放弃本次复活）'}</button>
          </div>
        </div>`;
    }
    const _gEn = isEn();
    const listHtml = G.graveyard.length ? `
      <div class="grave-grid">
        ${G.graveyard.map((g, gIdx) => {
          const gName = _gEn ? (g.en_name || (DD_HERO_BY_ID[g.id] && DD_HERO_BY_ID[g.id].en_name) || g.zh_name) : g.zh_name;
          const gClass = _gEn ? (g.classEn || (DD_HERO_BY_ID[g.id] && DD_HERO_BY_ID[g.id].classEn) || g.classZh) : g.classZh;
          const gReg = _gEn ? (g.regionEn || g.regionZh || 'Abyss') : (g.regionZh || '未知深渊');
          const gCause = _gEn ? (g.causeEn || g.cause || 'Fallen in Abyss') : (g.cause || '深渊阵亡');
          return `
          <div class="grave-card">
            <img src="${escapeHtml(g.sprite)}" alt="${escapeHtml(gName)}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:900;font-size:12.5px;color:#e6dbf7;">🪦 ${escapeHtml(gName)} <small style="opacity:.75">Lv.${g.level || 0}</small></div>
              <div style="font-size:10.5px;color:#b8acd4;">${escapeHtml(gClass)} · ${_gEn ? `Week ${g.weekDied || 1}` : `第 ${g.weekDied || 1} 周`} · ${escapeHtml(gReg)}</div>
              <div style="font-size:10.5px;color:#f59aaa;">${_gEn ? 'Cause: ' : '死因：'}${escapeHtml(gCause)}</div>
              <button type="button" class="q-btn" style="margin-top:6px;min-height:44px;padding:6px 10px;font-size:11.5px;" data-grave-card-idx="${gIdx}">${_gEn ? '🖼️ Memorial Card PNG' : '🖼️ 导出纪念卡 PNG'}</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div style="font-size:12px;color:#9d91b8;font-style:italic;">${_gEn ? 'The graveyard is quiet. May your torch burn bright so no hero falls past Death\'s Door.' : '墓园此刻寂静无声，尚无冒险者长眠于此。愿火把长明，无人倒在濒死之门后。'}</div>`;

    box.innerHTML = `
      ${resHtml}
      <div class="graveyard-head">
        <img src="${resolvePropPath('prop_graveyard')}" alt="graveyard">
        <div>
          <div style="font-weight:900;font-size:14.5px;color:#e8d6ff;">${_gEn ? `🪦 Hamlet Hero Graveyard (${G.graveyard.length} Fallen)` : `🪦 城镇英雄墓园（长眠 ${G.graveyard.length} 位）`}</div>
          <div style="font-size:11.5px;color:#bfb2db;">${_gEn ? 'Ironman permadeath: heroes slain past Death\'s Door rest here permanently. Victories carry a rare chance to trigger a Resurrection event.' : '铁人永久死亡机制：英雄在濒死之门阵亡后将永久入葬墓园（已铭刻记忆清空）。每次凯旋归来有小概率触发「彼岸回响」复活奇遇。'}</div>
        </div>
      </div>
      ${listHtml}`;

    const renderMemorialCanvas = (entry) => {
      const cv = document.createElement('canvas');
      cv.width = 720; cv.height = 960;
      const ctx = cv.getContext('2d');
      const bg = ctx.createLinearGradient(0, 0, 0, 960);
      bg.addColorStop(0, '#140e24'); bg.addColorStop(0.55, '#1d1433'); bg.addColorStop(1, '#0d0918');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 720, 960);
      ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, 672, 912);
      ctx.strokeStyle = 'rgba(212,175,55,0.32)'; ctx.lineWidth = 1.5; ctx.strokeRect(38, 38, 644, 884);
      ctx.fillStyle = '#fde68a'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isEn() ? 'IRONMAN GRAVEYARD MEMORIAL' : '无限超载 · 铁人墓园纪念碑', 360, 104);
      ctx.fillStyle = '#a78bfa'; ctx.font = '600 20px sans-serif';
      ctx.fillText(isEn() ? 'IN MEMORY OF THE FALLEN' : '深渊无情 · 铭记每一位倒在濒死之门后的勇者', 360, 144);
      ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(96, 184, 528, 340);
      ctx.strokeStyle = 'rgba(245,158,11,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(96, 184, 528, 340);
      const _enCv = isEn();
      const _cName = _enCv ? (entry.en_name || (DD_HERO_BY_ID[entry.id] && DD_HERO_BY_ID[entry.id].en_name) || entry.zh_name || 'Fallen Hero') : (entry.zh_name || '无名勇者');
      const _cClass = _enCv ? (entry.classEn || (DD_HERO_BY_ID[entry.id] && DD_HERO_BY_ID[entry.id].classEn) || entry.classZh || 'Adventurer') : (entry.classZh || '冒险者');
      const _cReg = _enCv ? (entry.regionEn || entry.regionZh || 'Abyss') : (entry.regionZh || '未知深渊');
      const _cCause = _enCv ? (entry.causeEn || entry.cause || 'Fallen in Abyss') : (entry.cause || '深渊阵亡');
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 42px sans-serif';
      ctx.fillText(_cName + ' · Lv.' + (entry.level || 0), 360, 270);
      ctx.fillStyle = '#c4b5fd'; ctx.font = '600 26px sans-serif';
      ctx.fillText(_cClass + (_enCv ? '  |  Fallen Week ' + (entry.weekDied || 1) : '  |  第 ' + (entry.weekDied || 1) + ' 周陨落'), 360, 326);
      ctx.fillStyle = '#93c5fd'; ctx.font = '600 24px sans-serif';
      ctx.fillText((_enCv ? 'Region: ' : '陨落之地：') + _cReg, 360, 382);
      ctx.fillStyle = '#fda4af'; ctx.font = 'bold 26px sans-serif';
      ctx.fillText((_enCv ? 'Fatal Cause: ' : '致命死因：') + _cCause, 360, 448);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'italic 22px sans-serif';
      ctx.fillText(_enCv ? '"Torches fade, yet resolve endures in the abyss."' : '“火把终会燃尽，唯有战意永存深渊。”', 360, 620);
      ctx.fillStyle = '#94a3b8'; ctx.font = '600 20px sans-serif';
      ctx.fillText('OVERLOAD: CHIBI-DUNGEON  ·  dshwake.ltd/overload', 360, 886);
      return cv;
    };
    window.__ddRenderGraveyardMemorialCanvas = renderMemorialCanvas;
    box.querySelectorAll('[data-grave-card-idx]').forEach(btn => {
      btn.onclick = () => {
        const entry = G.graveyard[Number(btn.dataset.graveCardIdx)];
        if (!entry) return;
        const cv = renderMemorialCanvas(entry);
        const a = document.createElement('a');
        a.download = `memorial_${entry.id || 'hero'}_w${entry.weekDied || 1}.png`;
        a.href = cv.toDataURL('image/png');
        a.click();
        showBanner(isEn() ? `🖼️ Exported Ironman Memorial Card for ${entry.zh_name}!` : `🖼️ 已导出【${entry.zh_name}】铁人墓园纪念卡 PNG！`);
      };
    });
    box.querySelectorAll('[data-resurrect-uid]').forEach(btn => {
      btn.onclick = () => {
        const uid = btn.dataset.resurrectUid;
        const idx = G.graveyard.findIndex(g => g.uid === uid);
        if (idx === -1) return;
        const peekEntry = G.graveyard[idx];
        if (peekEntry && (G.roster || []).some(x => x && x.id === peekEntry.id)) {
          showBanner(isEn() ? `${peekEntry.en_name || peekEntry.zh_name} is already alive in your roster!` : `【${peekEntry.zh_name}】当前已在营地存活，无法重复复活！`, true);
          return;
        }
        const entry = G.graveyard.splice(idx, 1)[0];
        const revived = entry.snapshot ? JSON.parse(JSON.stringify(entry.snapshot)) : recruitHeroInstance(entry.id, () => 0.99);
        revived.uid = 'r_' + (G.nextUid++);
        revived.memories = [];
        revived.injured = false;
        ensureHeroRpgFields(revived);
        revived.hp = Math.max(1, Math.round(getHeroMaxHp(revived) * 0.55));
        revived.stress = 45;
        G.roster.push(revived);
        G.pendingResurrection = null;
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('virtue_chime', { gainScale: 0.95 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🕯️ Beyond Echo! [${revived.en_name || revived.zh_name}] returned to Hamlet (Resolve Lv.${revived.level} kept)!` : `🕯️ 彼岸回响！【${revived.zh_name}】冲破冥雾重返营地（保留决心 Lv.${revived.level}）！`);
        persist(); updateHamletHud(); renderStagecoach();
      };
    });
    const dec = document.getElementById('btnDeclineResurrect');
    if (dec) dec.onclick = () => {
      G.pendingResurrection = null;
      showBanner(isEn() ? '🕯️ The soul flame fades; the fallen rest in peace.' : '🕯️ 魂火缓缓熄灭，亡魂重归安宁。');
      persist(); renderStagecoach();
    };
    if (window.DDPartyPresets && typeof window.DDPartyPresets.renderPresetBar === 'function') window.DDPartyPresets.renderPresetBar();
  }

  function renderBlacksmith() {
    const t = T();
    const sel = document.getElementById('gearHeroSelect');
    const prev = window._bsSelectedHeroUid || sel.value;
    sel.innerHTML = G.roster.map(h => {
      const _hn = isEn() ? (h.en_name || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].en_name) || h.zh_name) : h.zh_name;
      const _hc = isEn() ? (h.classEn || (DD_HERO_BY_ID[h.id] && DD_HERO_BY_ID[h.id].classEn) || h.classZh) : h.classZh;
      return `<option value="${escapeHtml(h.uid)}">${escapeHtml(_hn)} (${escapeHtml(_hc)})</option>`;
    }).join('');
    if (prev && G.roster.some(h => h.uid === prev)) sel.value = prev;
    const hero = G.roster.find(h => h.uid === sel.value) || G.roster[0];
    if (!hero) return;
    ensureHeroRpgFields(hero);
    window._bsSelectedHeroUid = hero.uid;
    if (!window._bsSelectedSlotId || !DD_SLOT_BY_ID[window._bsSelectedSlotId]) window._bsSelectedSlotId = 'weapon_l';
    if (!window._bsActiveTab) window._bsActiveTab = 'forge';
    const selSlotId = window._bsSelectedSlotId;
    const selSlotObj = DD_SLOT_BY_ID[selSlotId];
    const bsLv = (G.facilities && G.facilities.blacksmith) || 1;
    const maxEnh = getBlacksmithMaxEnhance();
    const facInfo = document.getElementById('bsFacilityInfo');
    if (facInfo) facInfo.textContent = isEn()
      ? `Blacksmith Lv.${bsLv}/5 · Max Enhance +${maxEnh} · Ore ${G.forgeOre || 0}⚒️ · Heirlooms ${G.heirlooms || 0}🏺 · Boss Relics ${G.bossRelics || 0}💎`
      : `铁匠铺 Lv.${bsLv}/5 · 强化 +${maxEnh} · 精铁 ${G.forgeOre || 0}⚒️ · 传家宝 ${G.heirlooms || 0}🏺 · 首领印记 ${G.bossRelics || 0}💎`;

    const bonus = computeEquipmentBonuses(hero.equipment, hero.enhanceMap);
    const _bsEn = isEn();
    const _bsSlotName = (s) => _bsEn ? (s.en || s.zh) : s.zh;
    const _bsHeroName = _bsEn ? (hero.en_name || (DD_HERO_BY_ID[hero.id] && DD_HERO_BY_ID[hero.id].en_name) || hero.zh_name) : hero.zh_name;
    document.getElementById('heroActiveSets').innerHTML =
      (bonus.activeSets.length ? bonus.activeSets.map(s => `<b style="color:var(--gold-hi)">${_bsEn ? (s.en || s.name || s.zh) : s.zh}(${s.count}${_bsEn ? 'pc' : '件'})</b>`).join(' · ') : (_bsEn ? 'No active sets' : '尚未激活套装'));

    // Left 10-slot selector using character-matched placeholder art
    const slotOrder = ['hat', 'acc_c', 'weapon_l', 'weapon_r', 'clothes', 'bracer', 'pants', 'shoes', 'acc_l', 'acc_r'];
    document.getElementById('heroEquipSlots').innerHTML = slotOrder.map(sid => {
      const sl = DD_SLOT_BY_ID[sid];
      const eqId = hero.equipment && hero.equipment[sid];
      const it = eqId ? DD_EQUIP_BY_ID[eqId] : null;
      const enh = (it && it.isCrafted) ? Math.min(5, Math.max(0, Number(it.enhanceLv != null ? it.enhanceLv : (hero.enhanceMap[it.id] || 0)))) : 0;
      const phIcon = (typeof getHeroSlotPlaceholder === 'function') ? getHeroSlotPlaceholder(hero.id, sid) : resolveSlotIcon(sl.icon);
      return `<button type="button" class="bs-slot-card ${sid === selSlotId ? 'active' : ''}" data-bs-slot="${sid}">
        <div style="position:relative;flex-shrink:0;"><img src="${it ? it.icon : phIcon}" class="${it ? '' : 'placeholder'}" alt="${escapeHtml(isEn() ? (sl.en || sl.zh) : sl.zh)}">${typeof renderLowDurabilityBadge === 'function' ? renderLowDurabilityBadge(it) : ''}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:11px;font-weight:900;color:${sid === selSlotId ? '#fef08a' : '#e4dcf7'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${_bsSlotName(sl)}${enh > 0 ? ` +${enh}` : ''}</div>
          <div style="font-size:10px;color:${it ? '#c4b5fd' : '#8e84b2'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it ? escapeHtml(_bsEn ? (it.nameEn || it.en_name || it.name) : it.name) : (_bsEn ? '(Empty)' : '（空槽位）')}</div>
        </div>
      </button>`;
    }).join('');
    document.getElementById('heroEquipSlots').querySelectorAll('[data-bs-slot]').forEach(btn => {
      btn.onclick = () => { window._bsSelectedSlotId = btn.dataset.bsSlot; window._bsLockStatKey = null; renderBlacksmith(); };
    });
    if (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.renderBlacksmithDeltaBar === 'function') {
      window.DDGearCompareDelta.renderBlacksmithDeltaBar(G);
    }

    // Workbench tabs
    const tabsEl = document.getElementById('bsWorkbenchTabs');
    if (tabsEl) {
      tabsEl.querySelectorAll('[data-bs-tab]').forEach(tb => {
        tb.classList.toggle('active', tb.dataset.bsTab === window._bsActiveTab);
        tb.onclick = () => { window._bsActiveTab = tb.dataset.bsTab; renderBlacksmith(); };
      });
    }

    if (window.DDBlacksmithBatchEnhance && typeof window.DDBlacksmithBatchEnhance.mount === 'function') {
      window.DDBlacksmithBatchEnhance.mount(G, hero, DD_EQUIP_BY_ID, getBlacksmithMaxEnhance(), getHeroMaxHp, isEn(), (res) => {
        if (res && res.upgraded > 0) {
          showBanner(isEn()
            ? `🔨 Batch Enhanced ${res.upgraded} crafted item(s) +1 (-${res.totalGold}G${res.totalOre ? ` -${res.totalOre}⚒️` : ''})`
            : `🔨 批量淬炼成功！${res.upgraded} 件镇锻装备全部 +1（消耗 ${res.totalGold}G${res.totalOre ? ` + ${res.totalOre}⚒️` : ''}${res.totalSac ? ` + ${res.totalSac} 掉落素材` : ''}）`);
          persist();
          updateHamletHud();
          renderBlacksmith();
        }
      });
    }
    const bodyEl = document.getElementById('bsWorkbenchBody');
    const selEqId = hero.equipment[selSlotId];
    const selIt = selEqId ? DD_EQUIP_BY_ID[selEqId] : null;
    const selEnh = (selIt && selIt.isCrafted) ? Math.min(5, Math.max(0, Number(selIt.enhanceLv != null ? selIt.enhanceLv : (hero.enhanceMap[selIt.id] || 0)))) : 0;
    const ccNow = getCraftCost();
    const rcNow = getClassRelicCraftCost();
    const csInfo = (typeof DD_CLASS_RELIC_BY_HERO !== 'undefined') ? DD_CLASS_RELIC_BY_HERO[hero.id] : null;

    function getUnlockedSetRegions() {
      const unlocked = new Set(['northern_frost']);
      if (G && G.exploredRegions && typeof G.exploredRegions === 'object') {
        Object.keys(G.exploredRegions).forEach(r => { if (G.exploredRegions[r]) unlocked.add(r); });
      }
      if (G && G.exp && G.exp.regionId) unlocked.add(G.exp.regionId);
      const checkItem = (idOrObj) => {
        const it = typeof idOrObj === 'string' ? DD_EQUIP_BY_ID[idOrObj] : idOrObj;
        if (it && it.region) unlocked.add(it.region);
      };
      if (G && Array.isArray(G.vault)) G.vault.forEach(checkItem);
      if (G && Array.isArray(G.roster)) {
        G.roster.forEach(h => {
          if (h && h.equipment) Object.values(h.equipment).forEach(checkItem);
        });
      }
      return unlocked;
    }
    const _unlockedRegs = getUnlockedSetRegions();
    const _buildRegionalSetOptions = (enFlag, includeAuto) => {
      const autoOpt = includeAuto ? `<option value="auto">${enFlag ? '🎲 Random Unlocked Set' : '🎲 随机已解锁区域套装'}</option>` : '';
      return autoOpt + DD_SETS.filter(s => !s.isClassSet).map(s => {
        const regId = s.region || '';
        const isOpen = _unlockedRegs.has(regId);
        const sNm = enFlag ? (s.en || s.name || s.zh) : s.zh;
        const rNm = enFlag ? (s.regionEn || regId) : (s.regionZh || regId);
        if (isOpen) return `<option value="${s.id}">${escapeHtml(sNm)} (${escapeHtml(rNm)})</option>`;
        return `<option value="${s.id}" disabled>🔒 ${escapeHtml(sNm)} (${enFlag ? 'Explore ' + escapeHtml(rNm) + ' to unlock' : '探索/通关「' + escapeHtml(rNm) + '」解锁'})</option>`;
      }).join('');
    };

    if (window._bsActiveTab === 'forge') {
      const _selSlotLabel = _bsSlotName(selSlotObj);
      const setsOpts = _buildRegionalSetOptions(_bsEn, true);
      const _ownAllRelic = Boolean(csInfo && Object.values(hero.equipment || {}).concat(G.vault || []).some(id => DD_EQUIP_BY_ID[id] && DD_EQUIP_BY_ID[id].isClassRelic && DD_EQUIP_BY_ID[id].heroRestrict === hero.id && DD_EQUIP_BY_ID[id].slot === 'acc_c') && Object.values(hero.equipment || {}).concat(G.vault || []).some(id => DD_EQUIP_BY_ID[id] && DD_EQUIP_BY_ID[id].isClassRelic && DD_EQUIP_BY_ID[id].heroRestrict === hero.id && DD_EQUIP_BY_ID[id].slot === csInfo.sigSlot));
      const canCraft = G.gold >= ccNow.gold && (G.forgeOre || 0) >= ccNow.ore && (G.heirlooms || 0) >= (ccNow.heirlooms || 1);
      const noviceBadgeHtml = ccNow.isNoviceDiscount
        ? `<div class="bs-novice-aid-badge" style="font-size:11.5px;font-weight:800;color:#6ee7b7;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.48);border-radius:8px;padding:5px 9px;margin-bottom:8px;">${_bsEn ? `🆓 Novice Forge Aid (${ccNow.remaining}/3 left · 90🪙+5⚒️+1🏺) — Gear up bare heroes fast!` : `🆓 新手首件锻造特惠（前3周余 ${ccNow.remaining}/3 次 · 仅需 90🪙+5⚒️+1🏺），快速配齐空槽英雄！`}</div>`
        : '';
      const canRelic = !_ownAllRelic && bsLv >= rcNow.reqBsLv && G.gold >= rcNow.gold && (G.forgeOre || 0) >= rcNow.ore && (G.heirlooms || 0) >= rcNow.heirlooms && (G.bossRelics || 0) >= rcNow.bossRelics;
      bodyEl.innerHTML = `
        ${noviceBadgeHtml}
        <div class="bs-flow-guide" style="font-size:11px;color:#bae6fd;background:rgba(14,116,144,0.22);border:1px solid rgba(56,189,248,0.4);border-radius:8px;padding:5px 9px;margin-bottom:8px;line-height:1.35;">${_bsEn ? '💡 <b>Quick Forge Flow</b>: Pick a slot → Forge unlocked regional set pieces (2/4/6pc mix-and-match) → Enhance or re-attune Boss drops freely.' : '💡 <b>工坊极速路线</b>：选英雄槽位 → 按已探索区域补件锻造（2/4/6件混搭质变）→ 强化 +3/+5 或给掉落装自由转套注魂'}</div>
        <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:6px;">${_bsEn ? `⚒️ Targeted Forge [${_selSlotLabel}] · Regional Set` : `⚒️ 定向锻造【${selSlotObj.zh}】· 区域蓝图套装`}</div>
        <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${_bsEn ? 'Blueprints unlock as you explore each region (Northern Frost unlocked by default). 2pc core stats · 4pc Core Proc · 6pc Ultimate.' : '探索/通关新区域即解锁该区 3 套蓝图（极北霜林默认开放）。2件属性 · 4件核心机制 · 6件终极质变，自由混搭。'}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
          <select id="bsCraftSetSelect" class="q-select" style="flex:1;min-width:180px;">${setsOpts}</select>
          <button class="q-btn q-btn-mint" id="btnBsCraftSlot" ${canCraft ? '' : 'disabled'}>${_bsEn ? `⚒️ ${!selIt ? 'Craft & Equip' : 'Forge'} [${_selSlotLabel}] (${ccNow.gold}🪙+${ccNow.ore}⚒️+${ccNow.heirlooms}🏺)` : `⚒️ ${!selIt ? '打造并直接穿戴' : '锻造'}【${selSlotObj.zh}】(${ccNow.gold}🪙+${ccNow.ore}⚒️+${ccNow.heirlooms}🏺)`}</button>
        </div>
        <div style="padding:10px 12px;border-radius:11px;background:rgba(124,45,18,0.28);border:1.5px solid rgba(245,158,11,0.55);">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${csInfo ? `<img src="${csInfo.icon}" style="width:42px;height:42px;border-radius:9px;border:1.5px solid #f59e0b;background:#160d26;" alt="${escapeHtml(_bsEn ? (_bsHeroName + ' Class Relic') : csInfo.zh)}">` : ''}
            <div style="flex:1;min-width:180px;">
              <div style="font-size:12.5px;font-weight:900;color:#fde047;">${_bsEn ? `👑 ${escapeHtml(_bsHeroName)} Class Relic` : `👑 ${escapeHtml(hero.zh_name)} 专属先祖圣物【${csInfo ? csInfo.zh : '职业圣物'}】`}</div>
              <div style="font-size:11px;color:#fed7aa;margin-top:2px;">${_bsEn ? '2-piece class relic unlocks signature high-risk, high-reward hero mechanics.' : (csInfo ? csInfo.desc : '2件套激活专属职业质变，含暗黑地牢式高风险高收益词条。')}</div>
            </div>
            <button class="q-btn q-btn-gold" id="btnBsCraftRelic" ${canRelic ? '' : 'disabled'}>
              ${_bsEn ? (bsLv < rcNow.reqBsLv ? `🔒 Needs Forge Lv.${rcNow.reqBsLv}` : _ownAllRelic ? '✅ 2/2 Relics Owned' : `👑 Forge Relic (${rcNow.gold}🪙+${rcNow.ore}⚒️+${rcNow.heirlooms}🏺+${rcNow.bossRelics}💎)`) : (bsLv < rcNow.reqBsLv ? `🔒 需铁匠铺 Lv.${rcNow.reqBsLv}` : _ownAllRelic ? '✅ 已集齐 2 件圣物' : `👑 锻造圣物 (${rcNow.gold}🪙+${rcNow.ore}⚒️+${rcNow.heirlooms}🏺+${rcNow.bossRelics}💎)`)}
            </button>
          </div>
        </div>
        <div style="margin-top:10px;padding:9px 12px;border-radius:10px;background:rgba(30,22,56,0.72);border:1px solid #4c3e7d;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div style="font-size:11px;color:#d8cef2;flex:1;min-width:190px;">${_bsEn ? '🏺 <b>Surplus Exchange</b>: Refine Heirlooms or liquidate surplus Heirlooms/Ore into Gold.' : '🏺 <b>工坊置换与变现</b>：精炼传家宝，或一键将溢出传家宝/精铁折现为金币。'}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button class="q-btn q-btn-mint" id="btnBsSellHeirlooms" style="min-height:44px;" ${(G.heirlooms || 0) >= 5 ? '' : 'disabled'}>${_bsEn ? '🏺 5 Heirlooms → 350🪙' : '🏺 5传家宝→350🪙'}</button>
            <button class="q-btn q-btn-mint" id="btnBsSellOre" style="min-height:44px;" ${(G.forgeOre || 0) >= 15 ? '' : 'disabled'}>${_bsEn ? '⚒️ 15 Ore → 300🪙' : '⚒️ 15精铁→300🪙'}</button>
            <button class="q-btn q-btn-gold" id="btnBsBuyOre" style="min-height:44px;" title="${_bsEn ? `Gold: ${G.gold || 0} · Forge Ore: ${G.forgeOre || 0}` : `当前金币: ${G.gold || 0} · 精铁: ${G.forgeOre || 0}`}" ${(G.gold || 0) >= 320 ? '' : 'disabled'}>${_bsEn ? '🪙 320G → +15 Ore' : '🪙 320金→+15精铁'}</button>
            <button class="q-btn q-btn-cream" id="btnBsTradeHeirloom" ${(G.forgeOre || 0) >= 25 && G.gold >= 1200 ? '' : 'disabled'}>${_bsEn ? '🏺 Refine +5 Heirlooms' : '🏺 精炼 +5 传家宝'}</button>
          </div>
        </div>`;
      const bCraft = document.getElementById('btnBsCraftSlot');
      if (bCraft) bCraft.onclick = () => {
        let chosenSet = document.getElementById('bsCraftSetSelect')?.value || 'auto';
        if (chosenSet === 'auto') {
          const _openSets = DD_SETS.filter(s => s && !s.isClassSet && _unlockedRegs.has(s.region));
          if (_openSets.length) chosenSet = _openSets[Math.floor(Math.random() * _openSets.length)].id;
        }
        eqSelectedSlotId = selSlotId;
        window._bsOverrideCraftSet = chosenSet;
        craftGearForSelectedSlot(hero);
        window._bsOverrideCraftSet = null;
        updateHamletHud(); renderBlacksmith();
      };
      const bRelic = document.getElementById('btnBsCraftRelic');
      if (bRelic) bRelic.onclick = () => { craftClassRelicForHero(hero); updateHamletHud(); renderBlacksmith(); };
      const bSellH = document.getElementById('btnBsSellHeirlooms');
      if (bSellH) bSellH.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeSurplusToGold !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeSurplusToGold(G, 'heirlooms', 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `🏺 Exchanged ${res.spent} Heirlooms → +${res.goldGained}🪙!` : `🏺 传家宝变现完成！消耗 ${res.spent}🏺，获得 +${res.goldGained}🪙！`);
      };
      const bSellO = document.getElementById('btnBsSellOre');
      if (bSellO) bSellO.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeSurplusToGold !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeSurplusToGold(G, 'forgeOre', 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `⚒️ Exchanged ${res.spent} Ore → +${res.goldGained}🪙!` : `⚒️ 精铁变现完成！消耗 ${res.spent}⚒️，获得 +${res.goldGained}🪙！`);
      };
      const bBuyO = document.getElementById('btnBsBuyOre');
      if (bBuyO) bBuyO.onclick = () => {
        if (!window.DDAbyssPrestige || typeof window.DDAbyssPrestige.exchangeGoldToOre !== 'function') return;
        const res = window.DDAbyssPrestige.exchangeGoldToOre(G, 1);
        if (!res.ok) return;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? `Bought +${res.oreGained} Forge Ore for ${res.spentGold}G!` : `精铁采购完成！消耗 ${res.spentGold} 金币，获得 +${res.oreGained} 精铁！`);
      };
      const bTrade = document.getElementById('btnBsTradeHeirloom');
      if (bTrade) bTrade.onclick = () => {
        if ((G.forgeOre || 0) < 25 || G.gold < 1200) return;
        G.forgeOre -= 25; G.gold -= 1200; G.heirlooms = (G.heirlooms || 0) + 5;
        persist(); updateHamletHud(); renderBlacksmith();
        showBanner(isEn() ? '🏺 Refined! Spent 25⚒️ + 1200🪙 for +5🏺 Heirlooms!' : '🏺 精炼完成！消耗 25⚒️ + 1200🪙，获得 +5🏺 传家宝！');
      };
    } else if (window._bsActiveTab === 'enhance') {
      const matCnt = countMonsterDropMaterials();
      const enhGold = 100 + selEnh * 85;
      const enhOreBase = selEnh >= 2 ? (selEnh - 1) * 4 : 0;
      const enhOreNeed = enhOreBase + (matCnt === 0 ? 8 : 0);
      if (!selIt || !selIt.isCrafted) {
        bodyEl.innerHTML = _bsEn ? `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 Current [${escapeHtml(_selSlotLabel)}] ${selIt ? `has monster-drop "${escapeHtml(selIt.nameEn || selIt.name)}" (infuse a set soul under Soul Infuse)` : 'is empty'}. Select an equipped <b>Town-Crafted</b> piece to temper +1→+5.</div>` : `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 当前【${selSlotObj.zh}】${selIt ? `穿戴的「${escapeHtml(selIt.name)}」为怪物掉落装备（可在「秘法注魂」中注入套装灵魂）` : '为空槽位'}。请先选择已穿戴的<b>城镇打造装备</b>进行 +1→+5 淬炼强化。</div>`;
      } else {
        const canEnh = selEnh < maxEnh && G.gold >= enhGold && (G.forgeOre || 0) >= enhOreNeed;
        const ms3 = getEnhanceMilestoneDesc(selIt.slot, 3);
        const ms5 = getEnhanceMilestoneDesc(selIt.slot, 5);
        bodyEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <img src="${selIt.icon}" style="width:44px;height:44px;border-radius:10px;border:1.5px solid var(--gold-hi);background:#120d26;" alt="${escapeHtml(isEn() ? (selIt.en_name || selIt.name) : selIt.name)}">
            <div>
              <div style="font-size:13px;font-weight:900;color:#fef08a;">${selIt.name} <span style="color:#7dd3fc;">+${selEnh} / +${maxEnh}</span></div>
              <div style="font-size:11px;color:#ffe599;margin-top:2px;">${formatStatsZh(getEffectiveItemStats(selIt, hero.enhanceMap))}</div>
            </div>
          </div>
          <div style="font-size:11px;color:#d8cef2;line-height:1.55;margin-bottom:10px;">
            <div>${selEnh >= 3 ? '✅' : '🔒'} <b>${isEn() ? '+3 Temper Milestone:' : '+3 淬火里程碑：'}</b> ${ms3}</div>
            <div>${selEnh >= 5 ? '✅' : '🔒'} <b>${isEn() ? '+5 Masterwork Milestone:' : '+5 宗师里程碑：'}</b> ${ms5.split('｜').pop() || ms5}</div>
          </div>
          <button class="q-btn q-btn-gold" id="btnBsEnhance" ${canEnh ? '' : 'disabled'}>
            ${selEnh >= maxEnh
              ? (selEnh >= 5 ? (isEn() ? '✅ Max Tier +5 Reached' : '✅ 已达满阶 +5') : (isEn() ? `🔒 Upgrade Blacksmith to Unlock +${selEnh + 1}` : `🔒 升级铁匠铺解锁 +${selEnh + 1}`))
              : (isEn()
                  ? `🔨 Temper +${selEnh}→+${selEnh + 1} (${enhGold}🪙${enhOreNeed > 0 ? `+${enhOreNeed}⚒️` : ''}${matCnt > 0 ? ` + 1 Drop Mat (${matCnt} owned)` : ' · Uses 8⚒️ if no mat'})`
                  : `🔨 淬炼强化 +${selEnh}→+${selEnh + 1} (${enhGold}🪙${enhOreNeed > 0 ? `+${enhOreNeed}⚒️` : ''}${matCnt > 0 ? ` + 1掉落素材(现${matCnt})` : ' · 无素材自动改用8⚒️'})`)}
          </button>`;
        const bEnh = document.getElementById('btnBsEnhance');
        if (bEnh) bEnh.onclick = () => { eqSelectedSlotId = selSlotId; enhanceSelectedSlot(hero); updateHamletHud(); renderBlacksmith(); };
      }
    } else if (window._bsActiveTab === 'reforge') {
      const _enRf = isEn();
      const _statDictRf = (_enRf && typeof STAT_EN !== 'undefined') ? STAT_EN : STAT_ZH;
      const _aspectDonors = selIt ? (G.vault || []).map((eid, vIdx) => ({ vIdx, eid, it: DD_EQUIP_BY_ID[eid] }))
        .filter(x => x.it && x.it.implicitId && x.it.slot === selIt.slot && x.it.id !== selIt.id) : [];
      const _canTransferAspect = Boolean(selIt && (selIt.rarity === 'legendary' || selIt.rarity === 'mythic') && _aspectDonors.length > 0 && G.gold >= 120 && (G.forgeOre || 0) >= 6 && typeof transferBossAspect === 'function');
      const _aspectBoxHtml = selIt ? `
        <div style="margin-top:10px;padding:10px;border-radius:10px;background:rgba(30,22,52,0.72);border:1px solid rgba(192,132,252,0.38);">
          <div style="font-size:12px;font-weight:900;color:#e9d5ff;margin-bottom:4px;">${_enRf ? '✨ Transfer Boss Aspect (Diablo 3 Style · 120🪙 + 6⚒️)' : '✨ 转移独特机制（暗黑3威能转移 · 120🪙 + 6⚒️）'}</div>
          <div style="font-size:11px;color:#c7bee6;margin-bottom:6px;">${_enRf ? 'Extract a Boss dark-trinket mechanism from a same-slot Vault item and imprint it losslessly onto this Legendary/Mythic item (consumes donor).' : '将仓库中淘汰的同槽位 Boss 暗黑独特机制无损转移至当前传说/神话装上（消耗原件，保留高白值与套装）。'}</div>
          ${(selIt.rarity === 'legendary' || selIt.rarity === 'mythic') ? (_aspectDonors.length ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <select id="bsAspectDonorSelect" class="q-select" style="flex:1;min-width:180px;">
                ${_aspectDonors.map(d => `<option value="${d.vIdx}">${escapeHtml(_enRf ? (d.it.en_name || d.it.name) : d.it.name)} · 👑${escapeHtml(_enRf ? (d.it.implicitEn || d.it.implicitZh || d.it.implicitId) : (d.it.implicitZh || d.it.implicitId))}</option>`).join('')}
              </select>
              <button class="q-btn q-btn-gold" id="btnBsTransferAspect" ${_canTransferAspect ? '' : 'disabled'}>✨ ${_enRf ? 'Transfer Aspect (120🪙+6⚒️)' : '转移独特机制 (120🪙+6⚒️)'}</button>
            </div>
          ` : `<div style="font-size:11px;color:#9d94bd;">${_enRf ? 'No same-slot Boss Aspect items in Vault yet.' : '仓库暂无同槽位带 Boss 独特机制的闲置装备。'}</div>`) : `<div style="font-size:11px;color:#9d94bd;">${_enRf ? 'Equip a Legendary or Mythic item to receive a transferred Boss Aspect.' : '请选中传说或神话品质装备作为威能接收载体。'}</div>`}
        </div>` : '';
      const _bindTransferAspect = () => {
        const bAsp = document.getElementById('btnBsTransferAspect');
        if (!bAsp) return;
        bAsp.onclick = () => {
          const selEl = document.getElementById('bsAspectDonorSelect');
          if (!selEl || !selIt || G.gold < 120 || (G.forgeOre || 0) < 6 || typeof transferBossAspect !== 'function') return;
          const vIdx = Number(selEl.value);
          const donorId = G.vault && G.vault[vIdx];
          const donorIt = donorId ? DD_EQUIP_BY_ID[donorId] : null;
          if (!donorIt) return;
          const res = transferBossAspect(donorIt, selIt);
          if (!res || res.error) { showBanner((res && res.error) || (_enRf ? '❌ Aspect transfer failed' : '❌ 机制转移失败'), true); return; }
          const outIt = res.item || selIt;
          if (outIt.id !== selIt.id) hero.equipment[selSlotId] = outIt.id;
          G.vault.splice(vIdx, 1);
          G.gold -= 120; G.forgeOre -= 6;
          if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
          const _ci = G.craftedItems.findIndex(x => x && x.id === outIt.id);
          if (_ci === -1) G.craftedItems.push(outIt); else G.craftedItems[_ci] = outIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.94 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(_enRf ? `✨ Transferred Boss Aspect [${res.aspectEn}] onto [${outIt.en_name || outIt.name}]!` : `✨ 成功将独特机制【${res.aspectZh}】转移至【${outIt.name}】！`);
        };
      };

      if (!selIt) {
        bodyEl.innerHTML = _enRf
          ? `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 Equip an item in this slot to <b>Reforge Sub-Affixes</b> or <b>Transfer a Boss Aspect</b>.</div>`
          : `<div style="padding:14px;color:#c7bee6;font-size:12px;">💡 请先在该槽位穿戴装备，即可进行<b>副词条重铸/负面缓解</b>或<b>Boss 独特机制转移</b>。</div>`;
      } else if (!selIt.isCrafted) {
        const _canSubRf = Boolean((selIt.rarity === 'rare' || selIt.rarity === 'epic' || selIt.rarity === 'legendary' || selIt.rarity === 'mythic') && G.gold >= 60 && (G.forgeOre || 0) >= 3 && typeof reforgeHighTierSubAffix === 'function');
        const _hasNeg = Object.entries(selIt.stats || {}).some(([k, v]) => typeof v === 'number' && v <= -3 && k !== 'stressTakenPct');
        bodyEl.innerHTML = `
          <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:4px;">${_enRf ? `🎲 Sub-Affix Reforge · ${selIt.en_name || selIt.name} (Reforged ${selIt.reforgeCount || 0}×)` : `🎲 副词条重铸 / 负面缓解 · ${selIt.name}（已重铸 ${selIt.reforgeCount || 0} 次）`}</div>
          <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${_hasNeg
            ? (_enRf ? 'This drop has a harsh drawback stat — Reforge will soften the worst drawback by ~45% (60🪙 + 3⚒️).' : '检测到较重负面词条——本次重铸将优先缓解最重负面词条约 45%（60🪙 + 3⚒️）。')
            : (_enRf ? 'Reroll or boost 1 secondary affix on Rare+ drops to finish near-perfect gear (60🪙 + 3⚒️).' : '重铸或强化 1 条副词条，拯救“90% 完美、差一条毕业”的高阶掉落装（60🪙 + 3⚒️）。')}</div>
          <button class="q-btn q-btn-mint" id="btnBsSubReforge" ${_canSubRf ? '' : 'disabled'}>🎲 ${_hasNeg ? (_enRf ? 'Mitigate Drawback (60🪙 + 3⚒️)' : '缓解负面词条 (60🪙 + 3⚒️)') : (_enRf ? 'Reforge Sub-Affix (60🪙 + 3⚒️)' : '重铸副词条 (60🪙 + 3⚒️)')}</button>
          ${_aspectBoxHtml}`;
        const bSub = document.getElementById('btnBsSubReforge');
        if (bSub) bSub.onclick = () => {
          if (G.gold < 60 || (G.forgeOre || 0) < 3 || typeof reforgeHighTierSubAffix !== 'function') return;
          const res = reforgeHighTierSubAffix(selIt);
          if (!res || res.error) { showBanner((res && res.error) || (_enRf ? '❌ Reforge failed' : '❌ 重铸失败'), true); return; }
          const outIt = res.item || selIt;
          if (outIt.id !== selIt.id) hero.equipment[selSlotId] = outIt.id;
          G.gold -= 60; G.forgeOre -= 3;
          if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
          const _ci = G.craftedItems.findIndex(x => x && x.id === outIt.id);
          if (_ci === -1) G.craftedItems.push(outIt); else G.craftedItems[_ci] = outIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          const stNm = _statDictRf[res.statKey] || res.statKey;
          showBanner(res.kind === 'mitigate_neg'
            ? (_enRf ? `🎲 Drawback softened! ${stNm}: ${res.beforeVal} → ${res.afterVal}` : `🎲 负面词条已缓解！${stNm}：${res.beforeVal} → ${res.afterVal}`)
            : (_enRf ? `🎲 Sub-affix reforged! ${stNm} → +${res.afterVal}` : `🎲 副词条重铸成功！${stNm} → +${res.afterVal}`));
        };
        _bindTransferAspect();
      } else {
        const _rawLk = window._bsLockStatKey || null;
        const lockKey = (_rawLk && selIt.stats && typeof selIt.stats[_rawLk] === 'number' && selIt.stats[_rawLk] > 0) ? _rawLk : null;
        if (_rawLk && !lockKey) window._bsLockStatKey = null;
        const rfGold = lockKey ? 110 : 70;
        const rfOre = lockKey ? 6 : 4;
        const canRf = G.gold >= rfGold && (G.forgeOre || 0) >= rfOre;
        const _statDict = (isEn() && typeof STAT_EN !== 'undefined') ? STAT_EN : STAT_ZH;
        const statEntries = Object.entries(selIt.stats || {}).filter(([k, v]) => typeof v === 'number' && v > 0 && k !== 'stressTakenPct');
        bodyEl.innerHTML = `
          <div style="font-size:12.5px;font-weight:900;color:#fef08a;margin-bottom:4px;">${isEn() ? `🎲 Affix Lock & Reforge · ${selIt.en_name || selIt.name} (Reforged ${selIt.reforgeCount || 0}×)` : `🎲 词条锁洗重铸 · ${selIt.name}（已重铸 ${selIt.reforgeCount || 0} 次）`}</div>
          <div style="font-size:11px;color:#c7bee6;">${isEn() ? 'Tap any affix below to <b>lock it</b> during reforge (+40🪙 +2⚒️ lock cost; drawback & core anchor stats are protected):' : '点击下方任意词条可<b>锁定该词条</b>不被洗掉（锁定额外消耗 +40🪙 +2⚒️；负面平衡词条与基础锚点受系统保护）：'}</div>
          <div class="bs-affix-pills">
            ${statEntries.map(([k, v]) => `<button type="button" class="bs-affix-pill ${lockKey === k ? 'locked' : ''}" data-lock-stat="${k}">${lockKey === k ? '🔒 ' : '🔓 '}${_statDict[k] || k} +${v}</button>`).join('')}
          </div>
          <button class="q-btn q-btn-mint" id="btnBsReforge" ${canRf ? '' : 'disabled'}>
            🎲 ${lockKey ? (isEn() ? `Lock [${_statDict[lockKey] || lockKey}] & Reforge` : `锁定【${STAT_ZH[lockKey] || lockKey}】重铸`) : (isEn() ? 'Free Reforge Affixes' : '自由重铸词条')} (${rfGold}🪙 + ${rfOre}⚒️)
          </button>${_aspectBoxHtml}`;
        bodyEl.querySelectorAll('[data-lock-stat]').forEach(p => {
          p.onclick = () => {
            window._bsLockStatKey = (window._bsLockStatKey === p.dataset.lockStat) ? null : p.dataset.lockStat;
            renderBlacksmith();
          };
        });
        const bRf = document.getElementById('btnBsReforge');
        if (bRf) bRf.onclick = () => {
          if (G.gold < rfGold || (G.forgeOre || 0) < rfOre || typeof reforgeCraftedEquipment !== 'function') return;
          const _rfBefore = (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.cloneNumericStats === 'function')
            ? window.DDBlacksmithReforgeDiff.cloneNumericStats(selIt.stats)
            : Object.assign({}, selIt.stats || {});
          const rfRes = reforgeCraftedEquipment(selIt, { lockStatKey: lockKey, blacksmithLv: bsLv });
          if (!rfRes || rfRes.error) { showBanner((rfRes && rfRes.error) || (isEn() ? '❌ Reforge failed; no resources spent' : '❌ 重铸失败，未扣除资源'), true); return; }
          if (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.recordReforgeResult === 'function') {
            window.DDBlacksmithReforgeDiff.recordReforgeResult(selIt.id, _rfBefore, selIt.stats, lockKey, _statDict);
          }
          G.gold -= rfGold; G.forgeOre -= rfOre;
          const _ciIdx = (G.craftedItems || []).findIndex(x => x && x.id === selIt.id);
          if (_ciIdx !== -1) G.craftedItems[_ciIdx] = selIt;
          clampHeroHp(hero);
          persist(); updateHamletHud(); renderBlacksmith();
          try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('equip', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
          showBanner(isEn() ? `🎲 Reforge complete! ${lockKey ? `Locked [${_statDict[lockKey] || lockKey}]` : 'Affixes rerolled'}` : `🎲 重铸完成！${lockKey ? `已锁定【${STAT_ZH[lockKey] || lockKey}】` : '词条已刷新'}`);
        };
        _bindTransferAspect();
        if (window.DDBlacksmithReforgeDiff && typeof window.DDBlacksmithReforgeDiff.enhanceReforgePanel === 'function') {
          window.DDBlacksmithReforgeDiff.enhanceReforgePanel(G, selIt, lockKey, _statDict);
        }
      }
    } else if (window._bsActiveTab === 'abyss') {
      const setsOpts = _buildRegionalSetOptions(isEn(), false);
      const corrList = (typeof DD_ABYSSAL_CORRUPTIONS !== 'undefined')
        ? (selIt ? DD_ABYSSAL_CORRUPTIONS.filter(c => c.slots.includes(selIt.slot)) : DD_ABYSSAL_CORRUPTIONS)
        : [];
      const canInfuse = Boolean(selIt && !selIt.isCrafted && (selIt.rarity === 'mythic' || selIt.rarity === 'legendary') && typeof infuseSetOnDrop === 'function' && G.gold >= 280 && (G.forgeOre || 0) >= 12 && (G.heirlooms || 0) >= 2);
      bodyEl.innerHTML = `
        <div style="font-size:12.5px;font-weight:900;color:#a5f3fc;margin-bottom:6px;">${isEn() ? '🔮 Arcane Set Re-Attune (Re-assign Legendary/Mythic drops to any unlocked regional set · No cap)' : '🔮 秘法注魂 · 精准转套保底（为传说/神话掉落重塑已解锁区域套装 · 无件数上限）'}</div>
        <div style="font-size:11px;color:#c7bee6;margin-bottom:8px;">${isEn() ? 'Re-attune any Legendary/Mythic drop (including Boss trinkets) into your desired unlocked regional set to complete 2/4/6-piece builds.' : '可将任意传说/神话掉落（含 Boss 暗黑饰品）精准转为目标已解锁区域套装，快速凑齐 2+2+4 或 6 件终极质变。'}</div>
        ${selIt && (selIt.implicitZh || selIt.implicitEn) ? `<div class="eq-implicit-line" style="margin-bottom:8px;"><b>👑 ${isEn() ? 'Current Implicit · ' + escapeHtml(selIt.implicitEn || selIt.implicitZh) : '当前固有机制·' + escapeHtml(selIt.implicitZh)}</b>${isEn() ? ': ' : '：'}${escapeHtml((isEn() ? (selIt.implicitDescEn || selIt.implicitDesc) : selIt.implicitDesc) || '')}</div>` : ''}
        ${selIt && (selIt.corruptionZh || selIt.corruptionEn) ? `<div class="eq-corrupt-line" style="margin-bottom:8px;"><b>🕯️ ${isEn() ? 'Legacy Affix · ' + escapeHtml(selIt.corruptionEn || selIt.corruptionZh) : '遗留词条·' + escapeHtml(selIt.corruptionZh)}</b>${isEn() ? ': ' : '：'}${escapeHtml((isEn() ? (selIt.corruptionDescEn || selIt.corruptionDesc) : selIt.corruptionDesc) || '')}</div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="bsInfuseSetSelect" class="q-select" style="flex:1;min-width:180px;">${setsOpts}</select>
          <button class="q-btn q-btn-mint" id="btnBsInfuseSet" ${canInfuse ? '' : 'disabled'}>
            ${!selIt ? (isEn() ? 'Equip an item first' : '请先穿戴装备') : (selIt.isCrafted ? (isEn() ? 'Crafted gear already has a set' : '镇锻装自带套装') : ((selIt.rarity !== 'mythic' && selIt.rarity !== 'legendary') ? (isEn() ? 'Legendary/Mythic drops only' : '仅限传说/神话掉落') : (isEn() ? '🔮 Infuse Set Soul (280🪙+12⚒️+2🏺)' : '🔮 注入套装灵魂 (280🪙+12⚒️+2🏺)')))}
          </button>
        </div>`;
      const bInf = document.getElementById('btnBsInfuseSet');
      if (bInf) bInf.onclick = () => {
        const setId = document.getElementById('bsInfuseSetSelect')?.value;
        if (!selIt || !setId || G.gold < 280 || (G.forgeOre || 0) < 12 || (G.heirlooms || 0) < 2) return;
        const res = infuseSetOnDrop(selIt, setId);
        if (!res || res.error) { showBanner((res && res.error) || (isEn() ? '❌ Soul Infusion failed' : '❌ 注魂失败'), true); return; }
        const targetIt = res.item || selIt;
        if (targetIt.id !== selIt.id) hero.equipment[selSlotId] = targetIt.id;
        G.gold -= 280; G.forgeOre -= 12; G.heirlooms -= 2;
        if (!Array.isArray(G.craftedItems)) G.craftedItems = [];
        const _ci = G.craftedItems.findIndex(x => x && x.id === targetIt.id);
        if (_ci === -1) G.craftedItems.push(targetIt); else G.craftedItems[_ci] = targetIt;
        persist(); updateHamletHud(); renderBlacksmith();
        try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('relic_drop', { gainScale: 0.94 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
        showBanner(isEn() ? `🔮 Soul Infusion succeeded! [${targetIt.en_name || targetIt.name}] infused with [${targetIt.infusedSetEn || targetIt.infusedSetZh}] set soul!` : `🔮 秘法注魂成功！【${targetIt.name}】已注入【${targetIt.infusedSetZh}】套装灵魂！`);
      };
    }

    if (window.DDVaultBatchSalvage && typeof window.DDVaultBatchSalvage.renderVaultSalvageBar === 'function') {
      window.DDVaultBatchSalvage.renderVaultSalvageBar(G, {
        eqById: DD_EQUIP_BY_ID,
        onSalvaged: (res) => {
          if (res && res.count > 0) {
            persist(); updateHamletHud(); renderBlacksmith();
            try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.88 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
            showBanner(isEn() ? `♻️ Batch salvage complete! Salvaged ${res.count} spare item(s) for +${res.goldGain}G · +${res.oreGain} Ore!` : `♻️ 批量分解完成！共分解 ${res.count} 件闲置装备，获得 +${res.goldGain}G · +${res.oreGain} 精铁！`);
          }
        },
      });
    }
    // Bottom Warehouse quick-equip
    const rf = document.getElementById('vaultRegionFilter').value;
    const sf = document.getElementById('vaultSlotFilter').value;
    const srcf = document.getElementById('vaultSourceFilter').value;
    const items = G.vault.map((id, idx) => ({ idx, it: DD_EQUIP_BY_ID[id] })).filter(x => x.it).filter(({ it }) => {
      if (rf !== 'all' && it.region !== rf) return false;
      if (sf !== 'all' && it.slot !== sf) return false;
      if (srcf !== 'all' && (srcf === 'crafted' ? !(it.dropSource === 'crafted' || it.isCrafted) : it.dropSource !== srcf)) return false;
      return true;
    });
    const _bsRarEn = { mythic: 'Mythic', legendary: 'Legendary', epic: 'Epic', rare: 'Rare', uncommon: 'Uncommon', common: 'Common' };
    document.getElementById('vaultGrid').innerHTML = items.slice(0, 80).map(({ idx, it }) => {
      const _itName = _bsEn ? (it.nameEn || it.en_name || it.name) : it.name;
      const _rarLbl = _bsEn ? (_bsRarEn[it.rarity] || it.rarity || 'Common') : (it.rarityZh || it.rarity || '');
      const _slMeta = DD_SLOT_BY_ID[it.slot] || {};
      const _slLbl = _bsEn ? (it.slotEn || _slMeta.en || _slMeta.zh || it.slotZh || '') : (it.slotZh || _slMeta.zh || '');
      const _setLbl = _bsEn ? (it.setEn || it.setZh || '') : (it.setZh || '');
      const _infLbl = _bsEn ? (it.infusedSetEn || it.infusedSetZh || '') : (it.infusedSetZh || '');
      const _corrLbl = _bsEn ? (it.corruptionEn || it.corruptionZh || '') : (it.corruptionZh || '');
      const _srcSetLbl = it.isCrafted
        ? escapeHtml(_setLbl || (_bsEn ? 'Forged Set' : '城镇套装'))
        : (_infLbl
            ? ((_bsEn ? '🔮 Infused · ' : '🔮注灵·') + escapeHtml(_infLbl))
            : (_setLbl
                ? ((_bsEn ? '🎁 ' : '🎁') + escapeHtml(_setLbl))
                : (_bsEn ? 'Drop · No Set' : '怪物掉落·无套装')));
      const _compat = (typeof getCompatibleSlots === 'function') ? getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id)) : [it.slot];
      const _cmpSlot = _compat.find(s => !hero.equipment[s]) || _compat[0] || it.slot;
      const _deltaHtml = (window.DDGearCompareDelta && typeof window.DDGearCompareDelta.renderDeltaBarHtml === 'function')
        ? window.DDGearCompareDelta.renderDeltaBarHtml(hero, it, _cmpSlot, { en: _bsEn, eqById: DD_EQUIP_BY_ID })
        : '';
      return `
      <div class="story-card">
        <div class="card-head">
          <img src="${escapeHtml(it.icon || '')}" class="eq-ico" loading="lazy" decoding="async" alt="${escapeHtml(_itName)}">
          <div style="min-width:0">
            <div style="font-size:12.5px;font-weight:800">${escapeHtml(_itName)}</div>
            <span class="q-tag qt-${escapeHtml(it.rarity)}">${escapeHtml(_rarLbl)}</span> <span class="c-sub">${escapeHtml(_slLbl)} · ${_srcSetLbl}</span>
            ${_infLbl ? ` <span class="eq-infuse-badge">🔮 ${escapeHtml(_infLbl)}</span>` : ''}${_corrLbl ? ` <span class="eq-corrupt-line" style="display:inline-block;padding:1px 5px;font-size:9.5px;">${escapeHtml(_corrLbl)}</span>` : ''}
          </div>
        </div>
        <div class="c-sub">${formatStatsZh(getEffectiveItemStats(it))}</div>
        ${_deltaHtml}
        <button class="q-btn q-btn-gold" data-equip-idx="${idx}">${t.equipTo(_bsHeroName)}</button>
      </div>`;
    }).join('') || `<div class="story-card"><div class="c-sub">${t.noVaultItems}</div></div>`;
    document.getElementById('vaultGrid').querySelectorAll('[data-equip-idx]').forEach(b => {
      b.onclick = () => {
        const idx = Number(b.dataset.equipIdx);
        const eqId = G.vault[idx];
        const it = DD_EQUIP_BY_ID[eqId];
        const compatSlots = getCompatibleSlots(it).filter(s => canEquipInSlot(it, s, hero.id));
        const targetSlot = compatSlots.find(s => !hero.equipment[s]) || compatSlots[0];
        if (!it || !targetSlot) { showBanner(isEn() ? '⛔ This item is restricted to its signature hero!' : '⛔ 该装备仅限专属英雄穿戴！', true); return; }
        G.vault.splice(idx, 1);
        if (hero.equipment[targetSlot]) G.vault.push(hero.equipment[targetSlot]);
        hero.equipment[targetSlot] = eqId;
        window._bsLockStatKey = null;
        clampHeroHp(hero);
        persist(); updateHamletHud(); renderBlacksmith();
      };
    });
  }

  // ===== PRE-EXPEDITION PAID PROVISIONING SHOP (Darkest Dungeon Style) =====
  const DD_PROVISION_CATALOG = [
    { key: 'torch',     icon: '🔥', zh: '火把', en: 'Torch',      price: 15, max: 16 },
    { key: 'food',      icon: '🍖', zh: '食物', en: 'Food',       price: 15, max: 16 },
    { key: 'shovel',    icon: '⛏️', zh: '铁铲', en: 'Shovel',     price: 25, max: 6  },
    { key: 'bandage',   icon: '🩹', zh: '绷带', en: 'Bandage',    price: 20, max: 6  },
    { key: 'antivenom', icon: '🧪', zh: '解毒', en: 'Antivenom',  price: 20, max: 6  },
    { key: 'holywater', icon: '💧', zh: '圣水', en: 'Holy Water', price: 20, max: 6  },
    { key: 'herbs',     icon: '🌿', zh: '药草', en: 'Herbs',      price: 20, max: 6  },
    { key: 'key',       icon: '🗝️', zh: '钥匙', en: 'Key',        price: 25, max: 6  },
  ];

  function ensureProvisionCart() {
    if (!G.provisionCart || typeof G.provisionCart !== 'object') {
      G.provisionCart = { torch: 0, food: 0, shovel: 0, bandage: 0, antivenom: 0, holywater: 0, herbs: 0, key: 0 };
    }
    DD_PROVISION_CATALOG.forEach(item => {
      const v = Number(G.provisionCart[item.key] || 0);
      G.provisionCart[item.key] = Number.isFinite(v) ? Math.max(0, Math.min(item.max, Math.floor(v))) : 0;
    });
    return G.provisionCart;
  }

  function getProvisionCartCost(cart) {
    const c = cart || ensureProvisionCart();
    return DD_PROVISION_CATALOG.reduce((sum, item) => sum + (Number(c[item.key] || 0) * item.price), 0);
  }

  function adjustProvisionItem(key, delta) {
    const item = DD_PROVISION_CATALOG.find(x => x.key === key);
    if (!item || !delta) return false;
    const cart = ensureProvisionCart();
    const cur = cart[key] || 0;
    if (delta > 0) {
      if (cur >= item.max) return false;
      if ((G.gold || 0) < item.price) {
        showBanner(isEn() ? `🪙 Need ${item.price}G to buy ${item.en}!` : `🪙 金币不足（需 ${item.price}G）无法继续加购${item.zh}！`, true);
        return false;
      }
      G.gold -= item.price;
      cart[key] = cur + 1;
    } else {
      if (cur <= 0) return false;
      cart[key] = cur - 1;
      G.gold = (G.gold || 0) + item.price;
    }
    persist();
    updateHamletHud();
    renderProvisionShop();
    try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: delta > 0 ? 0.80 : 0.62 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return true;
  }

  function refundProvisionCart() {
    const cart = ensureProvisionCart();
    const refund = getProvisionCartCost(cart);
    if (refund > 0) {
      G.gold = (G.gold || 0) + refund;
    }
    DD_PROVISION_CATALOG.forEach(item => { cart[item.key] = 0; });
    persist();
    updateHamletHud();
    renderProvisionShop();
    return refund;
  }

  function getProvisionPresetTarget(presetId) {
    const floors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 1);
    const mul = floors === 3 ? 1.5 : (floors === 2 ? 1.25 : 1);
    if (presetId === 'basic') {
      return {
        torch: Math.round(4 * mul), food: Math.round(3 * mul),
        shovel: 1, bandage: 1, antivenom: 0, holywater: 0, herbs: 0, key: 0,
      };
    }
    return {
      torch: Math.round(6 * mul), food: Math.round(5 * mul),
      shovel: Math.round(2 * mul), bandage: Math.round(2 * mul),
      antivenom: 1, holywater: 1, herbs: 1, key: 1,
    };
  }

  function computePresetCost(target) {
    return DD_PROVISION_CATALOG.reduce((sum, item) => sum + ((target[item.key] || 0) * item.price), 0);
  }

  function applyProvisionPreset(presetId) {
    // Refund current cart first so presets are idempotent & predictable
    refundProvisionCart();
    const cart = ensureProvisionCart();
    const target = getProvisionPresetTarget(presetId);
    let spent = 0;
    let boughtItems = 0;
    // Buy in priority order (torch & food first, then shovel/bandage, etc.) up to affordable G.gold
    for (let i = 0; i < DD_PROVISION_CATALOG.length; i++) {
      const item = DD_PROVISION_CATALOG[i];
      const want = Math.min(item.max, Number(target[item.key] || 0));
      for (let q = 0; q < want; q++) {
        if ((G.gold || 0) >= item.price) {
          G.gold -= item.price;
          cart[item.key] = (cart[item.key] || 0) + 1;
          spent += item.price;
          boughtItems++;
        } else {
          break;
        }
      }
    }
    persist();
    updateHamletHud();
    renderProvisionShop();
    const label = presetId === 'basic'
      ? (isEn() ? 'Basic Kit' : '基础补给')
      : (isEn() ? 'Standard Kit' : '标准补给');
    if (boughtItems === 0) {
      showBanner(isEn() ? '🪙 Low Gold — you can still embark with 0 supplies!' : '🪙 金币不足，未能购入补给（仍可零补给轻装出征）！', true);
    } else {
      try { if (window.DDAudioSfx && typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('chest_coin', { gainScale: 0.92 }); } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
      showBanner(isEn() ? `🎒 ${label} packed (${boughtItems} items · -${spent}G)` : `🎒 已一键购齐【${label}】（共 ${boughtItems} 件 · 花费 ${spent}G）`);
    }
  }

  window.DDApplyProvisionPreset = applyProvisionPreset;

  function renderProvisionShop() {
    const box = document.getElementById('ddProvisionShopBox');
    if (!box) return;
    const cart = ensureProvisionCart();
    const totalSpent = getProvisionCartCost(cart);
    const totalCount = DD_PROVISION_CATALOG.reduce((s, x) => s + (cart[x.key] || 0), 0);
    const floors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 1);
    const basicCost = computePresetCost(getProvisionPresetTarget('basic'));
    const stdCost = computePresetCost(getProvisionPresetTarget('standard'));
    const en = isEn();

    box.innerHTML = `
      <div class="dd-prov-head">
        <div class="dd-prov-title">
          <b>🎒 ${en ? 'Pre-Expedition Provisioning' : '行前补给采购'}</b>
          <span class="dd-prov-meta">${en ? `Gold: <b>${G.gold || 0}G</b> · Packed: <b>${totalCount}</b> (${totalSpent}G) · 🔥 Firewood ×${floors} Free` : `当前余额 <b>${G.gold || 0}G</b> · 已购 <b>${totalCount}</b> 件（花费 ${totalSpent}G）· 营地柴火 ×${floors} 免费`}</span>
        </div>
        <div class="dd-prov-presets">
          <button type="button" class="q-btn dd-prov-preset-btn" data-prov-preset="basic">🎒 ${en ? `Basic (${basicCost}G)` : `基础补给 (${basicCost}G)`}</button>
          <button type="button" class="q-btn dd-prov-preset-btn dd-prov-preset-std" data-prov-preset="standard">⚔️ ${en ? `Standard (${stdCost}G)` : `标准补给 (${stdCost}G)`}</button>
          ${totalSpent > 0 ? `<button type="button" class="q-btn dd-prov-preset-btn dd-prov-preset-refund" data-prov-refund="1">↩️ ${en ? `Refund (${totalSpent}G)` : `清空退回 (${totalSpent}G)`}</button>` : ''}
        </div>
      </div>
      <div class="dd-prov-grid">
        ${DD_PROVISION_CATALOG.map(item => {
          const qty = cart[item.key] || 0;
          return `
            <div class="dd-prov-item${qty > 0 ? ' has-qty' : ''}">
              <div class="dd-prov-item-top">
                <span class="dd-prov-item-name">${item.icon} ${en ? item.en : item.zh}</span>
                <span class="dd-prov-item-price">${item.price}G</span>
              </div>
              <div class="dd-prov-ctrl">
                <button type="button" class="dd-prov-step" data-prov-key="${item.key}" data-prov-delta="-1" ${qty <= 0 ? 'disabled' : ''}>−</button>
                <span class="dd-prov-qty">${qty}</span>
                <button type="button" class="dd-prov-step" data-prov-key="${item.key}" data-prov-delta="1" ${qty >= item.max || (G.gold || 0) < item.price ? 'disabled' : ''}>+</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    box.querySelectorAll('[data-prov-preset]').forEach(btn => {
      btn.onclick = () => applyProvisionPreset(btn.dataset.provPreset);
    });
    const refBtn = box.querySelector('[data-prov-refund]');
    if (refBtn) refBtn.onclick = () => {
      const r = refundProvisionCart();
      if (r > 0) showBanner(en ? `↩️ Refunded ${r}G from provisions.` : `↩️ 已清空补给并原价退回 ${r}G。`);
    };
    box.querySelectorAll('[data-prov-key]').forEach(btn => {
      btn.onclick = () => adjustProvisionItem(btn.dataset.provKey, Number(btn.dataset.provDelta || 0));
    });
  }

  function renderExpeditionSelect() {
    renderProvisionShop();
    const _mlSel = document.getElementById('mapLengthSelect'); if (_mlSel && !_mlSel.dataset.provBound) { _mlSel.dataset.provBound = '1'; _mlSel.addEventListener('change', () => renderProvisionShop()); }
    if (window.DDSquadPowerGear && typeof window.DDSquadPowerGear.renderExpeditionPowerBar === 'function') {
      window.DDSquadPowerGear.renderExpeditionPowerBar(G, {
        eqById: DD_EQUIP_BY_ID, slots: DD_EQUIP_SLOTS, canEquipFn: canEquipInSlot,
        onApplied: (res) => {
          (G.partyUids || []).forEach(u => { const h = G.roster.find(x => x.uid === u); if (h) clampHeroHp(h); });
          persist(); updateHamletHud();
          if (res && res.slotsChanged > 0) showBanner(isEn() ? `Squad Auto-Equip complete! Updated ${res.slotsChanged} item(s) across ${res.heroesUpdated} hero(es), Power +${res.powerDelta} (${res.powerBefore} → ${res.powerAfter})` : `一键全队配装完成！更新 ${res.heroesUpdated} 人 ${res.slotsChanged} 件装备，小队战力 +${res.powerDelta}（${res.powerBefore} → ${res.powerAfter}）`);
          else showBanner(isEn() ? 'Active party is already wearing the best gear in Vault!' : '当前出战小队已穿戴仓库最优装备！');
        },
      });
    }
    if (window.DDExpeditionReadinessGuard && typeof window.DDExpeditionReadinessGuard.renderReadinessGuardBar === 'function') {
      window.DDExpeditionReadinessGuard.renderReadinessGuardBar(G, { getMaxHpFn: getHeroMaxHp, onSwitchTab: switchHamletTab });
    }
    if (window.DDExpeditionIntelBar && typeof window.DDExpeditionIntelBar.renderExpeditionIntelBar === 'function') {
      window.DDExpeditionIntelBar.renderExpeditionIntelBar(G, { difficulties: DD_DIFFICULTIES });
    }
    if (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.mountExpeditionDailyHub === 'function') {
      window.DDDailySeedAndShare.mountExpeditionDailyHub();
    }
    const t = T();
    document.getElementById('regionMapGrid').innerHTML = DD_REGIONS.map(r => `
      <div class="story-card" style="border-top:5px solid ${r.themeColor};justify-content:space-between;">
        <div>
          <div style="font-size:15px;font-weight:900;color:#fff5de">${r.order}. ${isEn() ? (r.en_name || r.zh_name) : r.zh_name}</div>
          <div class="c-sub" style="margin:3px 0">${isEn() ? `${r.factions.join(' + ')} · ${r.counts.total} Monsters (${r.counts.boss} Boss) · 50 Gear` : `${r.factions.map(f => ({norse:'北欧',slavic:'斯拉夫',celtic:'凯尔特',greek:'希腊',egyptian:'古埃及',mesopotamian:'两河',sumerian:'苏美尔',indian:'古印度',hindu:'印度',japanese:'东瀛百鬼',aztec:'阿兹特克',cthulhu:'克苏鲁'}[f] || f)).join(' · ')} · ${r.counts.total} 怪物 (${r.counts.boss} 首领) · 50 装备`}</div>
          <div style="font-size:12px;color:#d7cbb4;line-height:1.45">${isEn() ? (r.loreEn || r.lore) : r.lore}</div>
          <div style="margin-top:6px;padding:6px 8px;background:rgba(44,35,66,0.92);border:1px solid #6f5838;border-radius:9px;font-size:11.5px;color:#efe5cf">
            <b>⚡ ${isEn() ? (r.mechanic.en_name || r.mechanic.zh_name) : r.mechanic.zh_name}: </b>${isEn() ? (r.mechanic.descEn || r.mechanic.desc) : r.mechanic.desc}
          </div>
        </div>
        <button class="q-btn q-btn-coral" data-launch="${r.id}">${t.launchRegion}</button>
      </div>
    `).join('');
    document.getElementById('regionMapGrid').querySelectorAll('[data-launch]').forEach(b => {
      b.onclick = () => launchExpedition(b.dataset.launch);
    });
    if (window.DDRegionCardIntel && typeof window.DDRegionCardIntel.enhanceRegionCards === 'function') {
      window.DDRegionCardIntel.enhanceRegionCards(G, { regions: DD_REGIONS, sets: DD_SETS, equipById: DD_EQUIP_BY_ID });
    }
  }

  // ===== EXPEDITION & COMBAT =====
  window.__DD_QUICK_LAUNCH__ = function() {
    try {
      const firstReg = (typeof DD_REGIONS !== 'undefined' && Array.isArray(DD_REGIONS) && DD_REGIONS[0] && DD_REGIONS[0].id)
        ? DD_REGIONS[0].id : 'nordic_forest';
      return launchExpedition(firstReg);
    } catch (_) { return false; }
  };
  function launchExpedition(regionId) {
    if (regionId) { if (!G.exploredRegions || typeof G.exploredRegions !== 'object') G.exploredRegions = {}; G.exploredRegions[regionId] = true; }
    try { const _ts = document.getElementById('ddTurnTacticalStrip'); if (_ts) { _ts.innerHTML = ''; _ts.style.display = 'none'; } } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    // Anti-softlock: auto-fill party if empty; if roster is completely wiped, issue free emergency recruits
    if (!Array.isArray(G.partyUids) || G.partyUids.length === 0) {
      if (!Array.isArray(G.roster) || G.roster.length === 0) {
        G.roster = ['gpt_dragon', 'mistral_baguette', 'claude_flame', 'minimax_conch'].map((id) => {
          const inst = recruitHeroInstance(id, () => 0.99);
          inst.uid = 'r_' + (G.nextUid++);
          inst.hp = inst.stats.maxHp; inst.stress = 0;
          return inst;
        });
      }
      const restingSet = new Set(G.restingUids || []);
      const avail = G.roster.filter(h => !restingSet.has(h.uid));
      const pickList = avail.length ? avail : G.roster;
      G.partyUids = pickList.slice(0, 4).map(h => h.uid);
    }
    if (G.partyUids.length === 0) return;
    resetDungeonRuntimeTimers();
    const diffId = document.getElementById('mapDiffSelect').value || 'apprentice';
    const totalFloors = Number((document.getElementById('mapLengthSelect') && document.getElementById('mapLengthSelect').value) || 3);
    const reg = DD_REGION_BY_ID[regionId];
    // Pre-expedition paid provisioning: carry exact supplies purchased in G.provisionCart (0-supply barebones allowed).
    const _cart = ensureProvisionCart();
    const _boughtCount = DD_PROVISION_CATALOG.reduce((s, item) => s + (_cart[item.key] || 0), 0);
    const _barebones = _boughtCount === 0;
    const _torchesSpent = (G.torches || 0) >= 2 ? 2 : 0;
    if (_torchesSpent > 0) G.torches -= _torchesSpent;
    const _supplies = {
      torch: _cart.torch || 0,
      food: _cart.food || 0,
      bandage: _cart.bandage || 0,
      antivenom: _cart.antivenom || 0,
      holywater: _cart.holywater || 0,
      shovel: _cart.shovel || 0,
      herbs: _cart.herbs || 0,
      key: _cart.key || 0,
      firewood: totalFloors,
    };
    // Lock & reset pre-expedition cart on embark
    DD_PROVISION_CATALOG.forEach(item => { _cart[item.key] = 0; });
    const _dailySeed = (window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.consumePendingDailySeed === 'function') ? window.DDDailySeedAndShare.consumePendingDailySeed() : null;
    G.exp = {
      regionId, diffId, floor: 1, totalFloors, dailySeed: _dailySeed, torch: (window.DDSanctuaryUX && window.DDSanctuaryUX.getSavedSupplyPresetId && window.DDSanctuaryUX.getSavedSupplyPresetId() === 'dark_loot') ? 70 : 100,
      torchesSpent: _torchesSpent, hasLeftEntry: false,
      map: createDungeonMap(regionId, 1, totalFloors, _dailySeed),
      supplies: _supplies,
      pendingHeirlooms: 0, campBuffs: [], activeCamp: null,
      battlesWon: 0, roomsExplored: 0,
      lootGold: 0, lootItems: [], creditedGold: 0, creditedOre: 0, creditedItems: [],
      log: [{ zh: `[远征] 踏入【${reg.zh_name}】第 1/${totalFloors} 层${_barebones ? '（零补给轻装出征）' : `（携带已购补给 ${_boughtCount} 件）`}，金币与装备掉落将实时入账！`, en: `[Expedition] Entered ${reg.en_name || reg.zh_name} Floor 1/${totalFloors} (${_barebones ? '0-supply barebones run' : `${_boughtCount} supplies packed`}). Gold & loot credit live!` }],
    };
    combat = null; inspectHeroUid = G.partyUids[0]; selectedSkillId = null; bgScrollPx = 0;
    persist();
    updateHamletHud();
    showDungeon();
    try {
      if (window.DDAudioSfx) {
        if (typeof window.DDAudioSfx.playSfx === 'function') window.DDAudioSfx.playSfx('door_open', { gainScale: 0.92 });
        if (typeof window.DDAudioSfx.setBgmMode === 'function') window.DDAudioSfx.setBgmMode('explore', 1.2);
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    showBanner(_barebones
      ? (isEn() ? `🎒 Barebones run (0 supplies) — entered ${reg.en_name || reg.zh_name} F1/${totalFloors}!` : `🎒 零补给轻装踏入【${reg.zh_name}】第 1/${totalFloors} 层！`)
      : (isEn() ? `Entered ${reg.en_name || reg.zh_name} · Floor 1/${totalFloors} (${_boughtCount} supplies packed)!` : `踏入【${reg.zh_name}】第 1/${totalFloors} 层（携带 ${_boughtCount} 件补给）！`));
  }

  function addExpLog(msg, zhAlt, enAlt) {
    if (!G.exp) return;
    const entry = (zhAlt && enAlt) ? { zh: zhAlt, en: enAlt } : msg;
    G.exp.log.push(entry);
    if (G.exp.log.length > 80) G.exp.log.shift();
    if (window.DDEvents) DDEvents.emit('log:add', { msg: typeof entry === 'object' ? (isEn() ? entry.en : entry.zh) : entry });
  }

  function startStageCombat(encounterType, onWin, opts) {
    opts = opts || {};
    const exp = G.exp;
    const reg = DD_REGION_BY_ID[exp.regionId];
    const validPartyUids = G.partyUids.filter(uid => G.roster.some(x => x.uid === uid));
    G.partyUids = validPartyUids;
    const party = validPartyUids.map((uid, idx) => {
      const h = G.roster.find(x => x.uid === uid);
      ensureHeroRpgFields(h);
      const copy = JSON.parse(JSON.stringify(h));
      copy.rank = idx + 1;
      const lvBonus = Math.min(6, Math.max(0, h.level || 0));
      const skBonus = Math.max(0, (h.skillLv || 1) - 1);
      const sMult = 1 + skBonus * 0.10 + lvBonus * 0.05;
      const affix = exp.map && exp.map.affix;
      copy.stats = Object.assign({}, copy.stats);
      const rawMaxHp = (copy.stats.maxHp || 30) + lvBonus * 5 + (h.trainHp || 0);
      copy.stats.maxHp = rawMaxHp;
      copy.stats.spd = (copy.stats.spd || 5) + Math.floor(lvBonus / 2) + (h.trainSpd || 0) + (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'gale_tempo' ? 2 : 0);
      if (affix && affix.id === 'fog') copy.stats.critMod = (copy.stats.critMod || 0) + 18;
      if (affix && affix.id === 'rift') copy.stats.reactDmgPct = (copy.stats.reactDmgPct || 0) + 35;
      if (affix && affix.id === 'bloodmoon') copy.stats.dmgPct = (copy.stats.dmgPct || 0) + 15;
      copy.stats.dodge = (copy.stats.dodge || 10) + Math.floor(lvBonus * 1.5);
      copy.stats.accMod = (copy.stats.accMod || 0) + lvBonus * 3;
      copy.stats.critMod = (copy.stats.critMod || 0) + lvBonus;
      if (Array.isArray(copy.skills)) {
        copy.skills.forEach(sk => {
          if (typeof sk.dmgMin === 'number' && sk.dmgMin > 0) sk.dmgMin = Math.round(sk.dmgMin * sMult);
          if (typeof sk.dmgMax === 'number' && sk.dmgMax > 0) sk.dmgMax = Math.round(sk.dmgMax * sMult);
          if (typeof sk.acc === 'number') sk.acc += skBonus * 3 + lvBonus * 2;
          if (typeof sk.crit === 'number') sk.crit += lvBonus;
          if (Array.isArray(sk.effects)) {
            sk.effects.forEach(ef => {
              if (ef && (ef.type === 'heal' || ef.type === 'stressHeal')) {
                if (typeof ef.min === 'number') ef.min = Math.round(ef.min * sMult);
                if (typeof ef.max === 'number') ef.max = Math.round(ef.max * sMult);
                if (typeof ef.val === 'number') ef.val = Math.round(ef.val * sMult);
              }
            });
          }
        });
        copy._skillsScaled = true;
      }
      if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.applyBonusesToHeroCopy === 'function') {
        window.DDAbyssPrestige.applyBonusesToHeroCopy(copy, G);
      }
      return copy;
    });
    const floorNum = exp.floor || 1;
    const affix = exp.map && exp.map.affix;
    const floorScale = (floorNum === 1 ? 1.0 : (floorNum === 2 ? 1.28 : 1.60)) * (affix && affix.id === 'greed' ? 1.15 : 1.0);
    const _dailyEncRng = (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.createSeededRng === 'function') ? window.DDDailySeedAndShare.createSeededRng(exp.dailySeed.seedCode + ':ENC:F' + floorNum + ':R' + (exp.map ? exp.map.roomId : 0) + ':' + (exp.battlesWon || 0) + ':' + encounterType) : Math.random;
    const enemies = DDCombat.generateRegionEncounter({
      regionId: exp.regionId, encounterType,
      monstersByRegion: DD_MONSTERS_BY_REGION, monsterById: DD_MONSTER_BY_ID, rng: _dailyEncRng,
    }).map(m => {
      const mc = JSON.parse(JSON.stringify(m));
      if (mc.stats) {
        mc.stats.hp = Math.round((mc.stats.hp || 20) * floorScale);
        mc.stats.dmgPct = (mc.stats.dmgPct || 0) + Math.round((floorScale - 1) * 70);
        if (affix && affix.id === 'rift') mc.stats.spd = (mc.stats.spd || 4) + 2;
        if (affix && affix.id === 'bloodmoon') mc.stats.dmgPct = (mc.stats.dmgPct || 0) + 15; if (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'gale_tempo') mc.stats.critMod = (mc.stats.critMod || 0) + 8; if (exp.dailySeed && exp.dailySeed.mutator && exp.dailySeed.mutator.id === 'void_tide') mc.stats.dmgPct = (mc.stats.dmgPct || 0) + 12;
      }
      return mc;
    });
    combat = DDCombat.createCombatState({
      region: reg, difficultyObj: DD_DIFFICULTIES[exp.diffId], torchBrackets: DD_TORCH_BRACKETS,
      heroesCfg: party, enemyTemplates: enemies, reactionsByKey: DD_RX_BY_KEY,
      computeEquipmentBonuses, torch: exp.torch, dailySeed: exp.dailySeed || null, seed: (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.seedStrToUint32 === 'function') ? window.DDDailySeedAndShare.seedStrToUint32(exp.dailySeed.seedCode + ':CMB:F' + floorNum + ':R' + (exp.map ? exp.map.roomId : 0) + ':' + (exp.battlesWon || 0)) : (Date.now() & 0xfffffff),
      bonds: G.bonds || {}, campBuffs: exp.campBuffs || [],
      ambush: !!opts.forceAmbush, isBoss: encounterType === 'boss', bountyId: G.activeBountyId || null,
      settings: getModSettings(),
      gameWeek: G.week || 1,
    });
    if (window.DDAbyssPrestige && typeof window.DDAbyssPrestige.applyBonusesOnCombatStart === 'function') {
      window.DDAbyssPrestige.applyBonusesOnCombatStart(combat, G);
    }
    if (window.DDChangelogFunnel && typeof window.DDChangelogFunnel.recordEvent === 'function') window.DDChangelogFunnel.recordEvent('battle_start');
    if (encounterType === 'boss' && window.DDAudioKeyboardUX && typeof window.DDAudioKeyboardUX.playCombatCue === 'function') window.DDAudioKeyboardUX.playCombatCue('boss_phase');
    combat._encType = encounterType; if (exp.dailySeed && window.DDDailySeedAndShare && typeof window.DDDailySeedAndShare.applyDailyMutatorInit === 'function') window.DDDailySeedAndShare.applyDailyMutatorInit(combat, exp.dailySeed);
    combat._isAmbush = !!opts.forceAmbush;
    combat._onWin = onWin || null;
    animBusy = false; window.__ddAnimBusy = false; window._ddStepSeq = (window._ddStepSeq || 0) + 1; if (window.DDRigEngine && DDRigEngine.clearClashSpotlight) DDRigEngine.clearClashSpotlight(true);
    window._pendingCombatStart = false;
    if (window._animWatchdog) { clearTimeout(window._animWatchdog); window._animWatchdog = null; }
    selectedSkillId = null;
    armedAoeSkillId = null;
    setMobileHudCol('hudLeftCol');
    const surpMsg = combat.surprisedEnemies
      ? (isEn() ? 'Surprise Strike! Party acts first with +12 ACC on Round 1!' : '先制突袭！我方首轮全员先攻 +12 精准！')
      : (combat.ambushed ? (isEn() ? 'Ambushed! Party formation shuffled and enemies act first!' : '遭遇伏击夜袭！队形被打乱、敌方先攻！') : null);
    showBanner(surpMsg || (isEn()
      ? (encounterType === 'boss' ? 'Region Boss Appeared!' : 'Battle Start!')
      : (encounterType === 'boss' ? '区域首领现身！迎战最终之敌！' : '遭遇战！准备迎敌！')), true);
    persist();
    renderDungeonAll();
    scheduleSafe(() => runUntilHeroTurnAnimated(), 340);
  }

  const STATUS_VFX_MAP = {
    boss_charge: { icon: '⚡', zh: '高危蓄力', en: 'Charging', descZh: '首领正在蓄力终结技！手动使用【眩晕】或【标记】打断可触发12%破防反噬并施加2回合易伤。', descEn: 'Boss is charging a finisher! Manually interrupt with Stun or Mark for 12% Max HP break damage & 2-turn Vulnerable.', mode: 'crest', tone: 'neg', prio: 99 },
    deaths_door: { vfx: 'vfx_status_deaths_door', zh: '死门濒死', en: "Death's Door", mode: 'crest', tone: 'neg', prio: 100 },
    virtue:      { vfx: 'vfx_virtue',             zh: '美德觉醒', en: 'Virtue',       mode: 'crest', tone: 'pos', prio: 95 },
    affliction:  { vfx: 'vfx_affliction',         zh: '精神折磨', en: 'Affliction',   mode: 'crest', tone: 'neg', prio: 94 },
    stun:        { vfx: 'vfx_stun',               zh: '眩晕',     en: 'Stunned',      mode: 'crest', tone: 'ctrl', prio: 90 },
    charm:       { vfx: 'vfx_charm',              zh: '魅惑',     en: 'Charmed',      mode: 'crest', tone: 'ctrl', prio: 88 },
    stealth:     { vfx: 'vfx_status_stealth',     zh: '潜行隐匿', en: 'Stealth',      mode: 'mist', tone: 'pos', prio: 85 },
    riposte:     { vfx: 'vfx_status_riposte',     zh: '反击架势', en: 'Riposte',      mode: 'crest', tone: 'pos', prio: 82 },
    guard:       { vfx: 'vfx_guard',              zh: '援护守护', en: 'Guarded',      mode: 'shield', tone: 'pos', prio: 80 },
    mark:        { vfx: 'vfx_status_mark',        zh: '猎杀标记', en: 'Marked',       mode: 'crest', tone: 'neg', prio: 78 },
    burn:        { vfx: 'vfx_status_burn',        zh: '灼烧',     en: 'Burn',         mode: 'ring', tone: 'neg', prio: 74 },
    bleed:       { vfx: 'vfx_status_bleed',       zh: '流血',     en: 'Bleed',        mode: 'ring', tone: 'neg', prio: 73 },
    blight:      { vfx: 'vfx_status_blight',      zh: '瘟疫剧毒', en: 'Blight',       mode: 'ring', tone: 'neg', prio: 72 },
    freeze:      { vfx: 'vfx_status_freeze',      zh: '冰霜冻结', en: 'Freeze',       mode: 'ring', tone: 'ctrl', prio: 71 },
    shock:       { vfx: 'vfx_status_shock',       zh: '感电麻痹', en: 'Shock',        mode: 'ring', tone: 'ctrl', prio: 70 },
    sunder:      { vfx: 'vfx_status_sunder',      zh: '破甲碎盾', en: 'Sunder',       mode: 'crest', tone: 'neg', prio: 68 },
    void:        { vfx: 'vfx_void_rift',          zh: '虚空侵蚀', en: 'Void',         mode: 'ring', tone: 'neg', prio: 66 },
    curse:       { vfx: 'vfx_curse',              zh: '诅咒厄运', en: 'Curse',        mode: 'crest', tone: 'neg', prio: 65 },
    buff:        { vfx: 'vfx_status_buff',        zh: '增益强化', en: 'Buffed',       mode: 'crest', tone: 'pos', prio: 55 },
    debuff:      { vfx: 'vfx_status_debuff',      zh: '减益削弱', en: 'Debuffed',     mode: 'crest', tone: 'neg', prio: 54 },
    clone:       { vfx: 'vfx_clone_slash',        zh: '影分身',   en: 'Clone Echo',   mode: 'ring', tone: 'pos', prio: 52 },
    summon:      { vfx: 'vfx_summon',             zh: '召唤物',   en: 'Summons',      mode: 'ring', tone: 'pos', prio: 50 },
  };

  function collectUnitStatuses(u) {
    const list = [];
    if (!u || u.dead || u.isCorpse) return list;
    const add = (key, cnt) => {
      const cfg = STATUS_VFX_MAP[key];
      if (!cfg) return;
      const ex = list.find(x => x.key === key);
      if (ex) { ex.cnt = Math.max(ex.cnt || 0, cnt || 0); return; }
      list.push(Object.assign({ key, cnt: cnt || 0 }, cfg));
    };
    if (u.bossChargeArmed) add('boss_charge', 0);
    if (u.deathsDoor) add('deaths_door', 0);
    if (u.resolveState && u.resolveState.type === 'virtue') add('virtue', 0);
    if (u.resolveState && u.resolveState.type === 'affliction') add('affliction', 0);
    if (u.stunned) add('stun', 0);
    if (u.charmed > 0) add('charm', u.charmed);
    if (u.stealth > 0) add('stealth', u.stealth);
    if (u.riposte && u.riposte.dur > 0) add('riposte', u.riposte.dur);
    if (u.guardedByUid || u.guardingUid) add('guard', 0);
    if (u.marked > 0) add('mark', u.marked);
    const dotCounts = {};
    (u.dots || []).forEach(d => { dotCounts[d.type] = (dotCounts[d.type] || 0) + (d.dmg || 1); });
    if (dotCounts.burn > 0 || (u.elements && u.elements.burn > 0)) add('burn', dotCounts.burn || (u.elements && u.elements.burn) || 1);
    if (dotCounts.bleed > 0 || (u.elements && u.elements.bleed > 0)) add('bleed', dotCounts.bleed || (u.elements && u.elements.bleed) || 1);
    if (dotCounts.blight > 0 || (u.elements && (u.elements.poison > 0 || u.elements.blight > 0))) add('blight', dotCounts.blight || (u.elements && (u.elements.poison || u.elements.blight)) || 1);
    if (u.elements && u.elements.freeze > 0) add('freeze', u.elements.freeze);
    if (u.elements && u.elements.shock > 0) add('shock', u.elements.shock);
    if (u.elements && u.elements.sunder > 0) add('sunder', u.elements.sunder);
    if (u.elements && u.elements.void > 0) add('void', u.elements.void);
    if (u.elements && u.elements.curse > 0) add('curse', u.elements.curse);
    const posMods = (u.mods || []).filter(m => m.val > 0);
    const negMods = (u.mods || []).filter(m => m.val < 0);
    if (posMods.length > 0) add('buff', posMods.length);
    if (negMods.length > 0) add('debuff', negMods.length);
    if (u.cloneEcho) add('clone', 0);
    if (u.summons && u.summons.length) add('summon', u.summons.length);
    if (window.DDCombatTooltip && DDCombatTooltip.appendTacticalStatuses) DDCombatTooltip.appendTacticalStatuses(u, list);
    list.sort((a, b) => b.prio - a.prio);
    return list;
  }

  function snapshotUnits(st) {
    const snap = {};
    [...st.heroes, ...st.enemies].forEach(u => {
      const dots = { burn: 0, bleed: 0, blight: 0 };
      (u.dots || []).forEach(d => { if (dots[d.type] !== undefined) dots[d.type] += 1; });
      const elems = Object.assign({}, u.elements || {});
      const posMods = (u.mods || []).filter(m => m.val > 0).length;
      const negMods = (u.mods || []).filter(m => m.val < 0).length;
      snap[u.uid] = {
        hp: u.hp, stress: u.stress || 0, rank: u.rank, phase: u.phase || 1,
        dead: !!u.dead, isCorpse: !!u.isCorpse,
        stunned: !!u.stunned, charmed: u.charmed || 0,
        marked: u.marked || 0, stealth: u.stealth || 0,
        riposte: !!(u.riposte && u.riposte.dur > 0),
        guarded: !!(u.guardedByUid || u.guardingUid),
        deathsDoor: !!u.deathsDoor,
        resolveType: u.resolveState ? u.resolveState.type : null,
        tempShield: (u.tempShield || 0) + (u.shield || 0),
        hotCount: Array.isArray(u.hots) ? u.hots.reduce((acc, h) => acc + (h && h.dur > 0 ? (h.stacks || 1) : 0), 0) : 0,
        dots, elems, posMods, negMods,
      };
    });
    return snap;
  }
