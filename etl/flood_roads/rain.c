/* Pour an hour of rain on the ground and follow the water for three hours.

   The local inertial form of the shallow water equations (Bates, Horritt and Fewtrell, Journal of Hydrology 387, 2010) on a
   square grid. Rain falls evenly for an hour. What runs off comes from each cell's curve number; water standing on open ground
   keeps soaking in at the least rate for its soil. Water leaves only at the edge, and no cell gives away more than it holds, so
   none is made or lost: the last line prints the balance. There are no drains, pipes or culverts in it.

   rain <rows> <cols> <cell, metres> <rain, metres> <folder>
   reads height, store, rough, soak and active (.f32, one 4-byte number a cell) from the folder; writes deepest.f32 */
#include <math.h>
#include <omp.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define G 9.81f
#define HOURS 3

static float *load(const char *dir, const char *name, size_t n) {
  char path[500]; snprintf(path, sizeof path, "%s/%s.f32", dir, name);
  float *a = malloc(n * sizeof *a); FILE *f = fopen(path, "rb");
  if (!a || !f || fread(a, sizeof *a, n, f) != n) { fprintf(stderr, "cannot read %s\n", path); exit(2); }
  fclose(f); return a;
}

/* x to the power -7/3: Newton steps on the inverse cube root, which the compiler can do for sixteen cells at once. Right to 2 parts in a million. */
static inline float minus_seven_thirds(float x) {
  union { float f; int i; } u = { .f = x };
  u.i = 0x54a2fa8c - (int)((float)u.i * 0.33333333f);
  float y = u.f;
  y = y * (4.f - x * y * y * y) * 0.33333333f; y = y * (4.f - x * y * y * y) * 0.33333333f; y = y * (4.f - x * y * y * y) * 0.33333333f;
  float y2 = y * y; return y2 * y2 * y2 * y;
}

/* the flow q through each face between a row of cells and its neighbours (z height, h water, n roughness, a active) */
static void faces(float *restrict q, const float *restrict z, const float *restrict h, const float *restrict n, const float *restrict a, const float *restrict z2, const float *restrict h2, const float *restrict n2, const float *restrict a2, int from, int to, float gdt, float gdt_dx) {
#pragma omp simd
  for (int j = from; j < to; j++) {
    float e = z[j] + h[j], f = z2[j] + h2[j], deep = fmaxf(e, f) - fmaxf(z[j], z2[j]), wet = deep > 1e-4f ? 1.f : 0.f; deep = fmaxf(deep, 1e-4f);
    float on = fminf(a[j] + a2[j], 1.f), m = .5f * (n[j] + n2[j]), most = deep * sqrtf(G * deep);
    float v = (q[j] - gdt_dx * deep * (f - e)) / (1.f + gdt * m * m * fabsf(q[j]) * minus_seven_thirds(deep));
    q[j] = fminf(fmaxf(v, -most), most) * wet * on;
  }
}

int main(int argc, char **argv) {
  if (argc != 6) { fprintf(stderr, "rain rows cols cell rain folder\n"); return 2; }
  const int H = atoi(argv[1]), W = atoi(argv[2]); const float dx = atof(argv[3]), rain = atof(argv[4]); const char *dir = argv[5]; const size_t N = (size_t)H * W;
  float *z = load(dir, "height", N), *S = load(dir, "store", N), *n = load(dir, "rough", N), *soak = load(dir, "soak", N), *act = load(dir, "active", N);
  float *h = calloc(N, 4), *deepest = calloc(N, 4), *qx = calloc(N, 4), *qy = calloc(N, 4), *keep = malloc(N * 4);
  int *a = malloc(H * sizeof *a), *b = malloc(H * sizeof *b); /* the active stretch of each row, one cell wider than it and the row above */
  for (int i = 0; i < H; i++) { a[i] = W; b[i] = 0; for (int j = 0; j < W; j++) if (act[(size_t)i * W + j] > 0) { if (j < a[i]) a[i] = j; b[i] = j + 1; } }
  for (int i = H - 1; i >= 0; i--) {
    int lo = a[i], hi = b[i]; if (i && a[i - 1] < lo) lo = a[i - 1]; if (i && b[i - 1] > hi) hi = b[i - 1];
    if (lo > hi) lo = hi; a[i] = lo - 1 < 1 ? 1 : lo - 1; b[i] = hi + 1 > W - 2 ? W - 2 : hi + 1;
  }
  const double end = HOURS * 3600.; const float shower = 3600; double t = 0, fell = 0, sank = 0, left = 0, start = omp_get_wtime(); float top = .01f; long steps = 0;
  while (t < end) {
    float dt = fminf(0.7f * dx / sqrtf(G * fmaxf(top, .05f)), 5); if (t + dt > end) dt = end - t; if (t < shower && t + dt > shower) dt = shower - t;
    const float p0 = rain * fminf(t / shower, 1), p1 = rain * fminf((t + dt) / shower, 1), r = dt / dx; float m = 0; double f1 = 0, s1 = 0, l1 = 0;
#pragma omp parallel
    {
#pragma omp for schedule(dynamic, 32)
      for (int i = 1; i < H - 1; i++) { const size_t o = (size_t)i * W;
        faces(qx + o, z + o, h + o, n + o, act + o, z + o + 1, h + o + 1, n + o + 1, act + o + 1, a[i], b[i], G * dt, G * dt / dx);
        faces(qy + o, z + o, h + o, n + o, act + o, z + o + W, h + o + W, n + o + W, act + o + W, a[i], b[i], G * dt, G * dt / dx); }
#pragma omp for schedule(dynamic, 32)
      for (int i = 1; i < H - 1; i++) { const size_t o = (size_t)i * W; const float *x = qx + o, *y = qy + o, *up = y - W, *w = h + o; float *k = keep + o;
#pragma omp simd
        for (int j = a[i]; j <= b[i]; j++) { float out = r * (fmaxf(x[j], 0) + fmaxf(-x[j - 1], 0) + fmaxf(y[j], 0) + fmaxf(-up[j], 0)); k[j] = out > w[j] ? w[j] / (out + 1e-12f) : 1.f; } }
#pragma omp for schedule(dynamic, 32)
      for (int i = 1; i < H - 2; i++) { const size_t o = (size_t)i * W; float *x = qx + o, *y = qy + o; const float *k = keep + o, *down = k + W;
#pragma omp simd
        for (int j = a[i]; j < b[i]; j++) { x[j] *= x[j] > 0 ? k[j] : k[j + 1]; y[j] *= y[j] > 0 ? k[j] : down[j]; } }
#pragma omp for schedule(dynamic, 32) reduction(max : m) reduction(+ : f1, s1, l1)
      for (int i = 1; i < H - 1; i++) { const size_t o = (size_t)i * W; const float *x = qx + o, *y = qy + o, *up = y - W, *s = S + o, *sk = soak + o, *on = act + o; float *w = h + o, *d = deepest + o, rm = 0; double rf = 0, rs = 0, rl = 0;
#pragma omp simd reduction(max : rm) reduction(+ : rf, rs, rl)
        for (int j = a[i]; j <= b[i]; j++) {
          float v = fmaxf(w[j] + r * (x[j - 1] - x[j] + up[j] - y[j]), 0), ia = .2f * s[j], e1 = fmaxf(p1 - ia, 0), e0 = fmaxf(p0 - ia, 0);
          float add = (e1 * e1 / (p1 + .8f * s[j] + 1e-9f) - e0 * e0 / (p0 + .8f * s[j] + 1e-9f)) * on[j]; v += add;
          float lost = v > .003f ? fminf(sk[j] * dt, v) : 0.f; v -= lost;
          rl += (1 - on[j]) * v; v *= on[j]; rf += add; rs += lost * on[j]; w[j] = v; d[j] = fmaxf(d[j], v); rm = fmaxf(rm, v); }
        m = fmaxf(m, rm); f1 += rf; s1 += rs; l1 += rl; }
    }
    top = m; fell += f1; sank += s1; left += l1; t += dt; steps++;
  }
  double still = 0; for (size_t i = 0; i < N; i++) still += h[i];
  const double acre_feet = dx * dx / 1233.48;
  printf("acre-feet: %.1f ran off, %.1f soaked in, %.1f left, %.1f still there, %.3f unexplained; %ld steps, %.0f seconds\n", fell * acre_feet, sank * acre_feet, left * acre_feet, still * acre_feet, (fell - sank - left - still) * acre_feet, steps, omp_get_wtime() - start);
  char path[500]; snprintf(path, sizeof path, "%s/deepest.f32", dir); FILE *f = fopen(path, "wb");
  if (!f || fwrite(deepest, 4, N, f) != N) { fprintf(stderr, "cannot write %s\n", path); return 2; }
  fclose(f); return 0;
}
