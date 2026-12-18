// Komorebi — diffuse light transport for the static rest pose.
// Cosine-weighted visibility links on the actual triangles, plus explicit area
// lights. Independent source distributions let sun, moon and lanterns change
// without tracing paths while the player is walking. No external ray tracer.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <thread>
#include <vector>
using namespace std;
using u32 = uint32_t;
using byte8 = uint8_t;
constexpr float pi = 3.14159265358979f;
struct V {
  float x = 0, y = 0, z = 0;
  V() = default;
  V(float a, float b, float c) : x(a), y(b), z(c) {}
  explicit V(float a) : x(a), y(a), z(a) {}
  float operator[](int i) const { return i == 0 ? x : (i == 1 ? y : z); }
  V operator+(V a) const { return {x + a.x, y + a.y, z + a.z}; }
  V operator-(V a) const { return {x - a.x, y - a.y, z - a.z}; }
  V operator*(V a) const { return {x * a.x, y * a.y, z * a.z}; }
  V operator*(float a) const { return {x * a, y * a, z * a}; }
  V operator/(float a) const { return (*this) * (1 / a); }
  V &operator+=(V a) {
    x += a.x;
    y += a.y;
    z += a.z;
    return *this;
  }
};
float dot(V a, V b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
V cross(V a, V b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
V norm(V a) {
  float l = dot(a, a);
  return l > 1.e-14f ? a / sqrtf(l) : V(0, 1, 0);
}
float length(V a) {
  return sqrtf(dot(a, a));
}
V vmin(V a, V b) {
  return {min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)};
}
V vmax(V a, V b) {
  return {max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)};
}
V reciprocal(V a) {
  auto f = [](float x) { return abs(x) < 1.e-12f ? 1.e12f : 1.f / x; };
  return {f(a.x), f(a.y), f(a.z)};
}
float largest(V p) {
  return max(p.x, max(p.y, p.z));
}
float smallest(V p) {
  return min(p.x, min(p.y, p.z));
}
struct Box {
  V lo = V(1.e20f), hi = V(-1.e20f);
  void add(V p) {
    lo = vmin(lo, p);
    hi = vmax(hi, p);
  }
  void add(Box b) {
    lo = vmin(lo, b.lo);
    hi = vmax(hi, b.hi);
  }
  float area() const {
    V s = hi - lo;
    return max(0.f, s.x * s.y + s.y * s.z + s.z * s.x);
  }
  float enter(V p, V inv, float stop) const {
    V a = (lo - p) * inv, b = (hi - p) * inv;
    float t = max(0.f, largest(vmin(a, b)));
    return t <= smallest(vmax(a, b)) && t < stop ? t : 1.e15f;
  }
};
struct Vertex {
  V p, n, rho;
  float kind;
};
struct Light {
  V p;
  float r;
  V color;
  float power;
  V axis;
  float circuit;
};
struct Face {
  u32 a, b, c;
};
static_assert(sizeof(Vertex) == 40 && sizeof(Light) == 48 && sizeof(Face) == 12 && sizeof(int) == 4);
struct Tri {
  V a, e, f;
  u32 face;
};
struct Branch {
  Box box;
  u32 start = 0, n = 0;
};
vector<Vertex> vertices;
vector<Light> lights;
vector<Face> faces;
vector<Tri> triangles;
vector<V> centers;
vector<Branch> nodes;
u32 used = 1;
int workers = 6;
auto epoch = chrono::steady_clock::now();
float seconds() {
  return chrono::duration<float>(chrono::steady_clock::now() - epoch).count();
}
template <class F> void parallel(int n, const F &fn, int tile = 128) {
  atomic<int> cursor{0};
  vector<thread> threads;
  for (int i = 0; i < workers; i++)
    threads.emplace_back([&]() {
      for (;;) {
        int lo = cursor.fetch_add(tile, memory_order_relaxed);
        if (lo >= n)
          break;
        for (int j = lo; j < min(lo + tile, n); j++)
          fn(j);
      }
    });
  for (auto &t : threads)
    t.join();
}
Box bounds(const Tri &t) {
  Box b;
  b.add(t.a);
  b.add(t.a + t.e);
  b.add(t.a + t.f);
  return b;
}
void split(u32 id, u32 start, u32 end, int depth = 0) {
  Branch &b = nodes[id];
  Box cb;
  for (u32 i = start; i < end; i++) {
    b.box.add(bounds(triangles[i]));
    cb.add(centers[triangles[i].face]);
  }
  b.start = start;
  b.n = end - start;
  if (end - start <= 5 || depth >= 50)
    return;
  V s = cb.hi - cb.lo;
  int axis = (s.x > s.y ? 0 : 1);
  if (s.z > s[axis])
    axis = 2;
  if (s[axis] < .000001f)
    return;
  // Binned area heuristic.
  constexpr int B = 12;
  Box bins[B];
  int count[B] = {};
  float inv = B / s[axis];
  auto place = [&](const Tri &t) {
    return min(B - 1, max(0, int((centers[t.face][axis] - cb.lo[axis]) * inv)));
  };
  for (u32 i = start; i < end; i++) {
    int k = place(triangles[i]);
    bins[k].add(bounds(triangles[i]));
    count[k]++;
  }
  float cost[B] = {};
  Box a, c;
  int na = 0, nc = 0;
  for (int i = 0; i < B - 1; i++) {
    a.add(bins[i]);
    na += count[i];
    cost[i] += (na ? a.area() * na : 0.f);
    c.add(bins[B - 1 - i]);
    nc += count[B - 1 - i];
    cost[B - 2 - i] += (nc ? c.area() * nc : 0.f);
  }
  int pivot = int(min_element(cost, cost + B - 1) - cost);
  if (cost[pivot] > b.box.area() * (end - start - .5f) && end - start <= 10)
    return;
  auto it = partition(triangles.begin() + start, triangles.begin() + end,
                      [&](const Tri &t) { return place(t) <= pivot; });
  u32 mid = u32(it - triangles.begin());
  if (mid == start || mid == end)
    mid = (start + end) / 2;
  b.start = used;
  used += 2;
  b.n = 0;
  split(b.start, start, mid, depth + 1);
  split(b.start + 1, mid, end, depth + 1);
}
struct Hit {
  float t, u = 0, v = 0;
  u32 id = 0;
};
template <bool any = false> inline Hit trace(V p, V d, float maxt = 100.f) {
  V inv = reciprocal(d);
  Hit hit{maxt};
  u32 stack[60], top = 0, id = 0;
  for (;;) {
    const Branch &node = nodes[id];
    if (!node.n) {
      float a = nodes[node.start].box.enter(p, inv, hit.t),
            b = nodes[node.start + 1].box.enter(p, inv, hit.t);
      if (min(a, b) < hit.t) {
        if (max(a, b) < hit.t)
          stack[top++] = node.start + (a < b);
        id = node.start + (b <= a);
        continue;
      }
    } else {
      for (u32 i = node.start; i < node.start + node.n; i++) {
        const Tri &t = triangles[i];
        V h = cross(d, t.f);
        float det = dot(t.e, h);
        if (abs(det) < 1.e-11f)
          continue;
        float q = 1 / det;
        V v = p - t.a;
        float u = dot(v, h) * q;
        if (u < 0 || u > 1)
          continue;
        V k = cross(v, t.e);
        float w = dot(d, k) * q;
        if (w < 0 || w + u > 1)
          continue;
        float range = dot(t.f, k) * q;
        if (range <= .000068f || range >= hit.t)
          continue;
        hit = {range, u, w, t.face + 1};
        if (any)
          return hit;
      }
    }
    if (!top)
      return hit;
    id = stack[--top];
  }
  return hit;
}
inline u32 hash32(u32 n) {
  n ^= n >> 16;
  n *= 0x7feb352dU;
  n ^= n >> 15;
  n *= 0x846ca68bU;
  n ^= n >> 16;
  return n;
}
inline float randf(u32 i) {
  return float(hash32(i) >> 8) / 16777216.f;
}
void axes(V n, V &x, V &y) {
  x = norm(cross(abs(n.y) < .93f ? V(0, 1, 0) : V(1, 0, 0), n));
  y = cross(n, x);
}
struct Basis {
  V sky, bulbs, east, mid, west, garden, dawn, dusk, moon, globe;
  Basis operator*(V rho) const {
    return {sky * rho,    bulbs * rho, east * rho, mid * rho,  west * rho,
            garden * rho, dawn * rho,  dusk * rho, moon * rho, globe * rho};
  }
  void add(const Basis &a) {
    sky += a.sky;
    bulbs += a.bulbs;
    east += a.east;
    mid += a.mid;
    west += a.west;
    garden += a.garden;
    dawn += a.dawn;
    dusk += a.dusk;
    moon += a.moon;
    globe += a.globe;
  }
};
struct Sample {
  V d;
  float t;
};
// A destination needs only 24 bits in this model. Keep the visibility
// graph reasonably small during the high-sample bake.
struct Link {
  byte8 lo, mid, hi;
  void set(u32 id) {
    lo = byte8(id);
    mid = byte8(id >> 8);
    hi = byte8(id >> 16);
  }
  u32 read() const { return lo | (u32(mid) << 8) | (u32(hi) << 16); }
};
static_assert(sizeof(Link) == 3);
int main(int argc, char **argv) {
  if (argc < 4) {
    fprintf(stderr, "transport <input> <output> <rays> [workers] [bounces]\n");
    return 2;
  }
  FILE *in = fopen(argv[1], "rb");
  if (!in)
    return 3;
  int header[4] = {};
  if (fread(header, sizeof(header), 1, in) != 1 || header[3] != 3)
    return 4;
  int nv = header[0], nf = header[1], nl = header[2];
  if (nv < 1 || nv > 0x1000000 || nf < 1 || nl < 0)
    return 8;
  int rays = clamp(atoi(argv[3]), 4, 1024), passes = argc >= 6 ? clamp(atoi(argv[5]), 1, 8) : 4;
  workers = argc >= 5 ? clamp(atoi(argv[4]), 1, 12) : 6;
  vertices.resize(nv);
  faces.resize(nf);
  lights.resize(nl);
  if (fread(vertices.data(), sizeof(Vertex), nv, in) != size_t(nv) ||
      fread(faces.data(), sizeof(Face), nf, in) != size_t(nf) ||
      fread(lights.data(), sizeof(Light), nl, in) != size_t(nl))
    return 5;
  fclose(in);
  for (auto &v : vertices)
    v.n = norm(v.n);
  centers.resize(nf);
  triangles.reserve(nf);
  for (u32 i = 0; i < (u32)nf; i++) {
    auto f = faces[i];
    if (f.a >= u32(nv) || f.b >= u32(nv) || f.c >= u32(nv))
      return 9;
    V a = vertices[f.a].p, b = vertices[f.b].p, c = vertices[f.c].p;
    if (length(cross(b - a, c - a)) < .000000002f)
      continue;
    triangles.push_back({a, b - a, c - a, i});
    centers[i] = (a + b + c) / 3;
  }
  nodes.resize(2 * triangles.size() + 1);
  split(0, 0, u32(triangles.size()));
  vector<V>().swap(centers);
  printf("%d vertices, %d triangles, %d light sources, %u spatial cells (%.2fs)\n", nv, nf, nl, used,
         seconds());
  fflush(stdout);
  vector<Link> links(size_t(nv) * rays);
  vector<u32> degree(nv, 0);
  vector<Basis> radiance(nv), total(nv);
  struct Local {
    V sky, bulbs, garden, globe;
    Local operator*(float w) const { return {sky * w, bulbs * w, garden * w, globe * w}; }
    void add(const Local &b) {
      sky += b.sky;
      bulbs += b.bulbs;
      garden += b.garden;
      globe += b.globe;
    }
  };
  vector<Local> direct(nv);
  vector<float> ao(nv, 1);
  // Basis directions correspond to hour angles 45, 90, 135, 9, 171
  // degrees and the night sky. Only the indirect contribution is tabulated.
  auto atHour = [](float f) {
    const float h = sinf(pi * f);
    return norm({-cosf(pi * f), h, .146f + .175f * h + .297f * h * h});
  };
  const V sun[] = {atHour(.25f), atHour(.5f),  atHour(.75f),
                   atHour(.05f), atHour(.95f), norm({.649f, .744f, -.647f})};
  constexpr int stations = 6;
  V sx[stations], sy[stations];
  for (int i = 0; i < stations; i++)
    axes(sun[i], sx[i], sy[i]);
  vector<Sample> hemi(rays);
  for (int i = 0; i < rays; i++) {
    float t = (i + .5f) / rays, phi = i * 2.39996323f;
    hemi[i] = {{sqrtf(t) * cosf(phi), sqrtf(t) * sinf(phi), sqrtf(1 - t)}, randf(i + 455)};
  }
  const int ns = clamp(rays / 12, 2, 18);
  atomic<int> done{0};
  parallel(nv, [&](int i) {
    auto v = vertices[i];
    V n = v.n, a, b;
    axes(n, a, b);
    const V p = v.p + n * .00064f;
    // A bright strip of open horizon at each real opening, from the luminous
    // garden beyond the studio. Only unoccluded sky rays can receive its light.
    const bool room =
        (p.y > .045f && p.y < 2.35f && p.x > .13f && p.x < 3.52f && p.z < -.074f && p.z > -3.31f) ||
        (p.y > 2.69f && p.y < 4.31f && p.x > .15f && p.x < 3.5f && p.z < -1.84f && p.z > -3.3f);
    const u32 seed = hash32(i * 2311);
    const float phi = randf(seed) * pi * 2, co = cosf(phi), si = sinf(phi);
    V tangent = a * co + b * si, bitan = b * co - a * si;
    V sky, domeOnly;
    float occluded = 0;
    u32 count = 0;
    Link *out = &links[size_t(i) * rays];
    for (auto &h : hemi) {
      const V d = tangent * h.d.x + bitan * h.d.y + n * h.d.z;
      const Hit hit = trace(p, d);
      if (hit.id) {
        const Face &f = faces[hit.id - 1];
        // Stochastic barycentric selection is unbiased. One index per light path.
        float choose = h.t + randf(seed + 1741);
        if (choose > 1)
          choose -= 1;
        out[count++].set((choose < hit.u) ? f.b : ((choose < hit.u + hit.v) ? f.c : f.a));
        occluded += 1.f / (1 + hit.t * 5 + hit.t * hit.t * 22);
      } else if (d.y > 0) {
        float dome = .64f + .48f * d.y;
        if (room)
          dome += (d.x > .3f ? 4.24f : 2.4f) * (.73f + .27f * d.y);
        sky += V(dome);
        domeOnly += V(dome);
      } else {
        // Outside the model is the sage studio cyclorama. Near shadowed
        // ground contributes less than the illuminated sweep near the horizon.
        float t = max(.01f, -(p.y + .175f) / d.y);
        sky += V(.298f, .329f, .215f) * (room ? 2.66f : 1.f) * (.58f + .42f * min(1.f, t * .52f));
      }
    }
    degree[i] = count;
    ao[i] = 1 - occluded / rays;
    V emission, garden, globe;
    for (auto &l : lights) {
      V delta = l.p - p;
      float d2 = dot(delta, delta), distance = sqrtf(d2);
      if (distance < .0001f || dot(delta, n) < -l.r)
        continue;
      V dir = delta / distance;
      float beam = dot(l.axis, l.axis) < .1f ? 1.f : clamp(.08f - dot(dir, l.axis), 0.f, 1.f);
      if (beam <= 0)
        continue;
      float strength = l.power * beam / (d2 + l.r * l.r);
      if (strength < .0022f)
        continue;
      V u, w;
      axes(dir, u, w);
      float exposed = 0;
      const int samples = strength > .07f ? ns * 2 : strength > .015f ? ns : 1;
      for (int j = 0; j < samples; j++) {
        float angle = phi + 2.39996323f * j;
        float r = l.r * sqrtf((j + .5f) / samples);
        V link = delta + (u * cosf(angle) + w * sinf(angle)) * r;
        float dl = length(link);
        link = link / dl;
        const float cosine = max(0.f, dot(n, link));
        if (cosine > 0 && !trace<true>(p, link, max(0.f, dl - l.r * 1.09f - .001f)).id)
          exposed += cosine;
      }
      (l.circuit == 1   ? garden
       : l.circuit == 2 ? globe
                        : emission) += l.color * (strength * exposed / samples);
    }
    V solar[stations];
    for (int k = 0; k < stations; k++) {
      if (dot(sun[k], n) < -.24f)
        continue;
      float lit = 0;
      for (int j = 0; j < ns; j++) {
        float ang = phi + 2.39996323f * j;
        float r = (k == 3 || k == 4 ? .118f : .213f) * sqrtf((j + .5f) / ns);
        V dir = norm(sun[k] + (sx[k] * cosf(ang) + sy[k] * sinf(ang)) * r);
        float cosine = dot(n, dir);
        if (cosine > 0 && !trace<true>(p, dir).id)
          lit += cosine;
      }
      solar[k] = V(lit / ns);
    }
    Basis source{sky / float(rays), emission, solar[0], solar[1], solar[2], garden,
                 solar[3],          solar[4], solar[5], globe};
    direct[i] = {domeOnly / float(rays), emission, garden, globe};
    total[i].garden = garden;
    total[i].globe = globe;
    total[i].sky = source.sky;
    total[i].bulbs = source.bulbs;
    // Only indirect solar energy goes into the cache. Direct light and all
    // view-dependent terms are evaluated in real time with the moving sun.
    radiance[i] = source * (v.rho * .94f);
    if (done.fetch_add(1, memory_order_relaxed) % (max(1, nv / 5)) == nv / 5 - 1) {
      printf("hemisphere integration %.0f%% (%.2fs)\n", 100. * done.load() / nv, seconds());
      fflush(stdout);
    }
  });
  vector<Branch>().swap(nodes);
  vector<Tri>().swap(triangles);
  vector<Basis> next(nv);
  for (int iteration = 0; iteration < passes; iteration++) {
    parallel(nv, [&](int i) {
      const Link *list = &links[size_t(i) * rays];
      Basis flux{};
      for (u32 j = 0; j < degree[i]; j++)
        flux.add(radiance[list[j].read()]);
      flux = flux * V(1.f / rays);
      total[i].add(flux);
      next[i] = flux * (vertices[i].rho * .94f);
    });
    radiance.swap(next);
    printf("bounce %d (%.2fs)\n", iteration + 1, seconds());
    fflush(stdout);
  }
  vector<Link>().swap(links);
  vector<Basis>().swap(radiance);
  // A normal-aware one-ring filter suppresses high frequency integration noise
  // without averaging a bright wall onto the underside of its windowsill.
  vector<Local> filtered(nv);
  vector<float> weight(nv), occ(nv);
  for (int pass = 0; pass < (rays < 48 ? 3 : 2); pass++) {
    for (int i = 0; i < nv; i++) {
      float w = pass == 0 ? 3.f : 6.f;
      weight[i] = w;
      next[i] = total[i] * V(w);
      occ[i] = ao[i] * w;
      filtered[i] = direct[i] * w;
    }
    auto connect = [&](u32 i, u32 j) {
      V d = vertices[i].p - vertices[j].p;
      float w = clamp((dot(vertices[i].n, vertices[j].n) - .49f) * 2.f, 0.f, 1.f);
      w *= .57f / (1 + dot(d, d) * 685.f + abs(ao[i] - ao[j]) * 5);
      if (w < .014f)
        return;
      weight[i] += w;
      weight[j] += w;
      next[i].add(total[j] * V(w));
      next[j].add(total[i] * V(w));
      filtered[i].add(direct[j] * w);
      filtered[j].add(direct[i] * w);
      occ[i] += w * ao[j];
      occ[j] += w * ao[i];
    };
    for (auto &f : faces) {
      connect(f.a, f.b);
      connect(f.b, f.c);
      connect(f.c, f.a);
    }
    for (int i = 0; i < nv; i++) {
      total[i] = next[i] * V(1 / weight[i]);
      ao[i] = occ[i] / weight[i];
      direct[i] = filtered[i] * (1 / weight[i]);
    }
  }
  // Ten 4-channel attributes in square-root encoding. Black gets the finest steps.
  vector<byte8> bytes(size_t(nv) * 40);
  parallel(nv, [&](int i) {
    auto b = total[i];
    V field[5] = {b.sky / 1.5f, b.bulbs / 8.f, b.east, b.mid, b.west};
    int o = 40 * i;
    for (int j = 0; j < 5; j++)
      for (int c = 0; c < 3; c++)
        bytes[o++] = byte8(.5f + 255 * sqrtf(clamp(field[j][c], 0.f, 1.f)));
    bytes[o++] = byte8(.5f + 255 * clamp(ao[i], 0.f, 1.f));
    // Retain direct-only transport as a separate field. Dialling the
    // bounce gain to zero leaves the direct lamp and sky terms intact.
    // The uncoloured direct sky and identical paper lights only need
    // one scalar each. All their colour transfer is kept in RGB.
    V aux[8] = {{direct[i].sky.x / 1.5f, direct[i].globe.x / 8.f, 0},
                direct[i].bulbs / 8.f,
                b.garden / 4.f,
                direct[i].garden / 4.f,
                b.dawn,
                b.dusk,
                b.moon,
                b.globe / 8.f};
    for (V f : aux)
      for (int c = 0; c < 3; c++)
        bytes[o++] = byte8(.5f + 255 * sqrtf(clamp(f[c], 0.f, 1.f)));
  });
  FILE *output = fopen(argv[2], "wb");
  if (!output)
    return 6;
  if (fwrite(bytes.data(), 1, bytes.size(), output) != bytes.size())
    return 7;
  fclose(output);
  printf("%d rays, %d bounces. Done in %.2fs.\n", rays, passes, seconds());
}
