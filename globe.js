(function () {
  var cv = document.getElementById("globe");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var D2R = Math.PI / 180, W = 0, H = 0, R = 0, dpr = 1;

  function ll(lat, lon) {
    lat *= D2R; lon *= D2R;
    return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  }

  // rough continent outlines [lat, lon]
  var LAND = [
    [[71,-156],[70,-128],[68,-95],[73,-80],[62,-64],[52,-56],[45,-61],[43,-70],[35,-76],[30,-81],[25,-80],[30,-85],[29,-95],[22,-98],[18,-95],[15,-88],[9,-79],[8,-83],[15,-93],[20,-105],[31,-114],[34,-120],[40,-124],[48,-125],[55,-133],[60,-146],[58,-153],[60,-165],[66,-168]],
    [[83,-35],[76,-70],[70,-55],[60,-44],[66,-35],[72,-22],[80,-15]],
    [[12,-72],[10,-62],[5,-52],[-5,-35],[-13,-38],[-23,-42],[-34,-53],[-40,-62],[-52,-68],[-55,-70],[-46,-75],[-30,-71],[-18,-70],[-5,-81],[2,-79],[8,-77]],
    [[71,25],[70,30],[60,30],[55,28],[46,30],[45,37],[41,28],[40,23],[37,22],[40,19],[45,13],[40,16],[38,15],[44,9],[43,4],[40,0],[36,-5],[37,-9],[43,-9],[44,-1],[48,-4],[51,2],[53,5],[55,8],[57,10],[59,5],[63,8],[68,15]],
    [[58,-5],[58,-2],[53,0],[51,1],[50,-5],[54,-5]], [[55,-8],[54,-6],[52,-6],[52,-10]],
    [[37,10],[33,11],[31,20],[32,32],[22,37],[12,43],[11,51],[2,45],[-4,40],[-11,40],[-25,35],[-34,26],[-34,18],[-23,14],[-12,13],[-5,12],[4,9],[5,-4],[4,-8],[8,-13],[15,-17],[21,-17],[28,-12],[35,-6]],
    [[-12,49],[-25,47],[-25,44],[-16,44]],
    [[70,30],[77,105],[73,140],[69,180],[60,163],[52,157],[60,150],[54,137],[43,132],[39,122],[30,122],[22,113],[21,106],[10,106],[1,104],[8,98],[16,95],[22,90],[21,87],[16,82],[8,77],[20,73],[25,67],[25,57],[30,48],[27,56],[22,59],[13,45],[29,33],[36,36],[41,28],[45,37],[46,30],[55,28],[60,30]],
    [[45,142],[41,141],[35,140],[33,131],[35,133],[40,140]],
    [[5,95],[-6,106],[-8,115],[-8,125],[-3,135],[-9,141],[-1,131],[2,118],[7,117],[1,109],[-3,104]],
    [[-11,132],[-12,137],[-16,139],[-11,142],[-20,148],[-28,153],[-37,150],[-39,146],[-35,138],[-32,133],[-35,117],[-31,115],[-22,114],[-17,122],[-14,127]]
  ];
  function onLand(lat, lon) {
    for (var p = 0; p < LAND.length; p++) {
      var poly = LAND[p], inside = false;
      for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        var ya = poly[a][0], xa = poly[a][1], yb = poly[b][0], xb = poly[b][1];
        if ((ya > lat) !== (yb > lat) && lon < (xb - xa) * (lat - ya) / (yb - ya) + xa) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }

  // dots on the sphere (fibonacci): land bright, ocean sparse
  var M = 5200, pts = [], land = [], g = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < M; i++) {
    var y = 1 - (i / (M - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i;
    var p3 = [Math.cos(th) * r, y, Math.sin(th) * r];
    var isLand = onLand(Math.asin(y) / D2R, Math.atan2(p3[0], p3[2]) / D2R);
    if (isLand || i % 4 === 0) { pts.push(p3); land.push(isLand); }
  }
  var N = pts.length;

  var cities = {
    lis: ll(38.7, -9.1), opo: ll(41.15, -8.6), mad: ll(40.4, -3.7), par: ll(48.85, 2.35),
    lon: ll(51.5, -0.1), lux: ll(49.6, 6.1), ber: ll(52.5, 13.4), nyc: ll(40.7, -74),
    sao: ll(-23.5, -46.6), rio: ll(-22.9, -43.2), lua: ll(-8.8, 13.2), dxb: ll(25.2, 55.3)
  };
  var links = [["lis", "sao"], ["lis", "lux"], ["lis", "nyc"], ["opo", "lon"], ["mad", "par"],
    ["lux", "ber"], ["lis", "lua"], ["par", "dxb"], ["rio", "nyc"], ["lon", "nyc"], ["mad", "sao"], ["ber", "dxb"]];

  function slerp(a, b, t) {
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], om = Math.acos(Math.min(1, Math.max(-1, d)));
    var s = Math.sin(om) || 1, k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
    var lift = 1 + Math.sin(Math.PI * t) * (0.12 + om * 0.12);
    return [(a[0] * k1 + b[0] * k2) * lift, (a[1] * k1 + b[1] * k2) * lift, (a[2] * k1 + b[2] * k2) * lift];
  }
  var arcs = links.map(function (l, i) {
    var a = cities[l[0]], b = cities[l[1]], seg = [];
    for (var s = 0; s <= 48; s++) seg.push(slerp(a, b, s / 48));
    return { seg: seg, off: i * 0.37, spd: 0.12 + (i % 4) * 0.025 };
  });

  var rotY = 0.15, tiltX = 0.38, tx = 0, ty = 0, px = 0, py = 0;

  function proj(p) {
    var ca = Math.cos(rotY), sa = Math.sin(rotY), x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca;
    var b = tiltX + py, cb = Math.cos(b), sb = Math.sin(b), y = p[1] * cb - z * sb, z2 = p[1] * sb + z * cb;
    return [W / 2 + x * R, H / 2 - y * R, z2];
  }

  function size() {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height; R = Math.min(W, H) * 0.38;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2, cy = H / 2;

    // halo + body
    var halo = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.28);
    halo.addColorStop(0, "rgba(220,226,235,.14)"); halo.addColorStop(1, "rgba(220,226,235,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.28, 0, 7); ctx.fill();
    var body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, "#3a3f47"); body.addColorStop(0.6, "#1c1f24"); body.addColorStop(1, "#111316");
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();

    // dots
    for (var i = 0; i < N; i++) {
      var q = proj(pts[i]);
      if (q[2] < -0.05) continue;
      var a = land[i] ? 0.2 + q[2] * 0.8 : 0.05 + q[2] * 0.18;
      ctx.fillStyle = "rgba(236,239,243," + a.toFixed(3) + ")";
      var s = land[i] ? 1 + q[2] * 1.3 : 0.6 + q[2] * 0.6;
      ctx.fillRect(q[0] - s / 2, q[1] - s / 2, s, s);
    }

    // rim
    var rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    rim.addColorStop(0, "rgba(255,255,255,.75)"); rim.addColorStop(0.5, "rgba(255,255,255,.08)"); rim.addColorStop(1, "rgba(255,255,255,.45)");
    ctx.strokeStyle = rim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();

    // arcs with travelling pulse
    ctx.lineCap = "round";
    arcs.forEach(function (arc) {
      var P = arc.seg.map(proj), n = P.length - 1;
      ctx.lineWidth = 1;
      for (var k = 0; k < n; k++) {
        var z = (P[k][2] + P[k + 1][2]) / 2;
        if (z < 0) continue;
        ctx.strokeStyle = "rgba(210,216,224," + (0.12 + z * 0.22).toFixed(3) + ")";
        ctx.beginPath(); ctx.moveTo(P[k][0], P[k][1]); ctx.lineTo(P[k + 1][0], P[k + 1][1]); ctx.stroke();
      }
      var head = ((t * arc.spd + arc.off) % 1.4) / 1.2;
      if (head > 1.15) return;
      ctx.lineWidth = 2;
      for (var j = 0; j < n; j++) {
        var u = j / n, d = head - u;
        if (d < 0 || d > 0.3) continue;
        var zz = (P[j][2] + P[j + 1][2]) / 2;
        if (zz < 0) continue;
        ctx.strokeStyle = "rgba(255,255,255," + ((1 - d / 0.3) * (0.4 + zz * 0.6)).toFixed(3) + ")";
        ctx.beginPath(); ctx.moveTo(P[j][0], P[j][1]); ctx.lineTo(P[j + 1][0], P[j + 1][1]); ctx.stroke();
      }
    });

    // city nodes
    for (var key in cities) {
      var c = proj(cities[key]);
      if (c[2] < 0.02) continue;
      var pulse = (t * 0.6 + c[0] * 0.01) % 1;
      ctx.strokeStyle = "rgba(255,255,255," + ((1 - pulse) * 0.5 * c[2]).toFixed(3) + ")";
      ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c[0], c[1], 3 + pulse * 10, 0, 7); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255," + (0.5 + c[2] * 0.5).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(c[0], c[1], 2.4, 0, 7); ctx.fill();
    }

    // specular highlight
    var sp = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.5, 0, cx - R * 0.45, cy - R * 0.5, R * 0.9);
    sp.addColorStop(0, "rgba(255,255,255,.10)"); sp.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  }

  var visible = true, last = 0, clock = 0;
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (visible) {
      clock += dt; rotY += dt * 0.12;
      px += (tx - px) * 0.05; py += (ty - py) * 0.05; rotY += (tx - px) * 0.02;
      draw(clock);
    }
    requestAnimationFrame(loop);
  }

  size();
  window.addEventListener("resize", size);
  if (still) { draw(2); return; }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 0.6;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.3;
    }, { passive: true });
  }
  requestAnimationFrame(loop);
})();
