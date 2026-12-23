<script lang="ts">
  import * as m from "#lib/paraglide/messages.js";
  import { setPageTitle } from "@zedensix/ui/page-title";
  import { Card } from "@zedensix/ui/card";
  import { CardContent } from "@zedensix/ui/card";
  import { CardHeader } from "@zedensix/ui/card";
  import { CardTitle } from "@zedensix/ui/card";
  import { Button } from "@zedensix/ui/button";
  import { Input } from "@zedensix/ui/input";
  import { Label } from "@zedensix/ui/label";
  import TimeSeriesChart from "@zedensix/ui/blocks/time-series-chart";
  import {
    ActivityIcon,
    DownloadIcon,
    UploadIcon,
    WifiIcon,
    SettingsIcon,
  } from "@lucide/svelte";

  setPageTitle(m.speed_test());

  const CHART_MESSAGES = {
    empty: m.no_measurement_yet(),
    noValue: m.no_value(),
    date: m.time(),
    peak: m.peak(),
    average: m.average(),
    showTable: m.show_the_table(),
    hideTable: m.hide_the_table(),
    keyboardHint: m.left_and_right_arrows_to_browse_the(),
    summary: (title: string, start: string, end: string) => m.chart_summary({ title, start, end }),
    seriesSummary: (name: string, low: string, high: string, latest: string) =>
      m.chart_series_summary({ name, low, high, latest }),
  };

  const milliseconds = (value: number) => `${value.toFixed(0)} ms`;
  const megabits = (value: number) => `${value.toFixed(1)} Mbps`;

  type SpeedDataPoint = {
    timestamp: Date;
    value: number;
  };

  let testState = $state<"idle" | "testing" | "done">("idle");
  let downloadSpeed = $state<string>("0");
  let uploadSpeed = $state<string>("0");
  let latency = $state<string>("0");
  let jitter = $state<string>("0");
  let progress = $state<number>(0);
  let abortController: AbortController | null = null;
  let showSettings = $state(false);
  let errorMessage = $state<string>("");
  let downloadHistory = $state<SpeedDataPoint[]>([]);
  let uploadHistory = $state<SpeedDataPoint[]>([]);
  let latencyHistory = $state<SpeedDataPoint[]>([]);
  let jitterHistory = $state<SpeedDataPoint[]>([]);
  let currentPhase = $state<"latency" | "download" | "upload" | null>(null);

  const charts = $derived([
    { title: m.latency(), history: latencyHistory, format: milliseconds },
    { title: "Jitter", history: jitterHistory, format: milliseconds },
    { title: m.download(), history: downloadHistory, format: megabits },
    { title: m.speed_upload(), history: uploadHistory, format: megabits },
  ]);

  // Load custom endpoint from localStorage or use default
  let customEndpoint = $state(
    typeof window !== "undefined"
      ? localStorage.getItem("speedtest_endpoint") || ""
      : "",
  );

  // Use custom endpoint if provided, otherwise use self-hosted
  $effect(() => {
    if (typeof window !== "undefined" && customEndpoint) {
      localStorage.setItem("speedtest_endpoint", customEndpoint);
    }
  });

  function getBaseUrl(): string {
    if (customEndpoint.trim()) {
      return customEndpoint.trim();
    }
    return window.location.origin;
  }

  function getTestUrls() {
    const base = getBaseUrl();
    const isCustom = customEndpoint.trim().length > 0;

    if (isCustom) {
      // Assume Cloudflare Worker format
      return {
        download: `${base}/__down`,
        upload: `${base}/__up`,
        ping: `${base}/__down`,
      };
    } else {
      // Self-hosted API format
      return {
        download: `${base}/api/speedtest/download`,
        upload: `${base}/api/speedtest/upload`,
        ping: `${base}/api/speedtest/download`,
      };
    }
  }

  async function measureLatency(): Promise<{
    latency: number;
    jitter: number;
  }> {
    const measurements: number[] = [];
    const { ping } = getTestUrls();
    const testStartTime = Date.now();

    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      const response = await fetch(`${ping}?bytes=1000`, {
        method: "GET",
        signal: abortController?.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const end = performance.now();
      const measurement = end - start;
      measurements.push(measurement);

      // Add to history
      const avg = measurements.reduce((a, b) => a + b, 0) / measurements.length;
      latencyHistory.push({
        timestamp: new Date(testStartTime + (i + 1) * 200),
        value: avg,
      });
    }

    const avg = measurements.reduce((a, b) => a + b, 0) / measurements.length;
    const variance =
      measurements.map((x) => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) /
      measurements.length;
    const jitter = Math.sqrt(variance);

    // Add final jitter to history
    jitterHistory.push({
      timestamp: new Date(testStartTime + 1000),
      value: jitter,
    });

    return { latency: avg, jitter };
  }

  async function measureDownload(): Promise<number> {
    let totalBytes = 0;
    const startTime = performance.now();
    const testStartTime = Date.now();
    const duration = 10000; // 10 seconds
    const { download } = getTestUrls();

    // Test with increasing file sizes, looping if needed
    const testSizes = [10000000, 25000000, 50000000]; // 10MB, 25MB, 50MB
    let sizeIndex = 0;
    let lastUpdate = 0;

    while (performance.now() - startTime < duration) {
      const size = testSizes[sizeIndex % testSizes.length];
      sizeIndex++;

      try {
        const response = await fetch(`${download}?bytes=${size}`, {
          signal: abortController?.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const reader = response.body?.getReader();
        if (!reader) continue;

        while (true) {
          const { done, value } = await reader.read();
          if (done || performance.now() - startTime >= duration) {
            if (value) totalBytes += value.length;
            break;
          }
          totalBytes += value?.length || 0;

          // Update speed in real-time (every 100ms)
          const now = performance.now();
          if (now - lastUpdate > 100) {
            const elapsed = (now - startTime) / 1000;
            const mbps = (totalBytes * 8) / elapsed / 1000000;
            downloadSpeed = mbps.toFixed(2);

            // Add data point to history
            downloadHistory.push({
              timestamp: new Date(testStartTime + elapsed * 1000),
              value: mbps,
            });
            lastUpdate = now;
          }
        }

        if (performance.now() - startTime >= duration) break;
      } catch (e) {
        if ((e as Error).name === "AbortError") throw e;
        break;
      }
    }

    const totalSeconds = (performance.now() - startTime) / 1000;
    return (totalBytes * 8) / totalSeconds / 1000000; // Mbps
  }

  async function measureUpload(): Promise<number> {
    const chunkSize = 1024 * 1024; // 1MB chunks
    const uploadData = new Uint8Array(chunkSize);
    let totalBytes = 0;
    const startTime = performance.now();
    const testStartTime = Date.now();
    const duration = 10000; // 10 seconds
    const { upload } = getTestUrls();
    let lastUpdate = 0;

    // Fill with random data in 64KB chunks (crypto.getRandomValues limit)
    const maxRandomBytes = 65536; // 64KB limit for getRandomValues
    for (let offset = 0; offset < chunkSize; offset += maxRandomBytes) {
      const size = Math.min(maxRandomBytes, chunkSize - offset);
      crypto.getRandomValues(uploadData.subarray(offset, offset + size));
    }

    // Send multiple requests in parallel for better throughput
    const parallelRequests = 4;

    while (performance.now() - startTime < duration) {
      const uploadPromises = [];

      for (let i = 0; i < parallelRequests; i++) {
        if (performance.now() - startTime >= duration) break;

        uploadPromises.push(
          fetch(upload, {
            method: "POST",
            body: uploadData,
            signal: abortController?.signal,
          }).then((response) => {
            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status}: ${response.statusText}`,
              );
            }
            return chunkSize;
          }),
        );
      }

      try {
        const results = await Promise.all(uploadPromises);
        totalBytes += results.reduce((sum, bytes) => sum + bytes, 0);

        // Update speed in real-time (every 100ms)
        const now = performance.now();
        if (now - lastUpdate > 100) {
          const elapsed = (now - startTime) / 1000;
          const mbps = (totalBytes * 8) / elapsed / 1000000;
          uploadSpeed = mbps.toFixed(2);

          // Add data point to history
          uploadHistory.push({
            timestamp: new Date(testStartTime + elapsed * 1000),
            value: mbps,
          });
          lastUpdate = now;
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") throw e;
        break;
      }
    }

    const totalSeconds = (performance.now() - startTime) / 1000;
    return (totalBytes * 8) / totalSeconds / 1000000; // Mbps
  }

  async function startTest() {
    testState = "testing";
    progress = 0;
    downloadSpeed = "0";
    uploadSpeed = "0";
    latency = "0";
    jitter = "0";
    errorMessage = "";
    downloadHistory = [];
    uploadHistory = [];
    latencyHistory = [];
    jitterHistory = [];
    currentPhase = null;
    abortController = new AbortController();

    try {
      // Step 1: Measure latency and jitter (20% progress)
      progress = 10;
      currentPhase = "latency";
      const { latency: lat, jitter: jit } = await measureLatency();
      latency = lat.toFixed(1);
      jitter = jit.toFixed(1);
      progress = 20;

      // Step 2: Measure download speed (50% progress)
      currentPhase = "download";
      const dlSpeed = await measureDownload();
      downloadSpeed = dlSpeed.toFixed(2);
      progress = 70;

      // Step 3: Measure upload speed (30% progress)
      currentPhase = "upload";
      const ulSpeed = await measureUpload();
      uploadSpeed = ulSpeed.toFixed(2);
      progress = 100;

      testState = "done";
      currentPhase = null;
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        console.error("Speed test error:", error);

        // Check for common error patterns
        const errorMsg = (error as Error).message || String(error);
        if (
          errorMsg.includes("429") ||
          errorMsg.includes("quota") ||
          errorMsg.includes("rate limit")
        ) {
          errorMessage =
            m.quota_or_rate_limit_reached_set_up();
        } else if (
          errorMsg.includes("Failed to fetch") ||
          errorMsg.includes("NetworkError")
        ) {
          errorMessage = m.network_error_check_your_internet_connection();
        } else {
          errorMessage = m.speed_test_error({ error: errorMsg });
        }
      }
      testState = "idle";
    } finally {
      abortController = null;
    }
  }

  function stopTest() {
    abortController?.abort();
    abortController = null;
    testState = "idle";
    progress = 0;
    errorMessage = "";
    currentPhase = null;
  }

  function clearCustomEndpoint() {
    customEndpoint = "";
    localStorage.removeItem("speedtest_endpoint");
  }
</script>

<div class="grid gap-6">
  <!-- Speed Test Card -->
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <WifiIcon class="w-6 h-6" />
        {m.internet_speed_test()}
      </CardTitle>
    </CardHeader>
    <CardContent class="grid gap-6">
      <!-- Error Alert -->
      {#if errorMessage}
        <div
          class="p-4 bg-destructive/10 border border-destructive/20 rounded-lg"
        >
          <p class="text-sm text-destructive font-medium">
            {errorMessage}
          </p>
        </div>
      {/if}

      <div class="text-center space-y-4">
        {#if testState === "idle"}
          <p class="text-muted-foreground">
            {m.speed_test_intro()}
          </p>
          <Button onclick={startTest} size="lg" class="w-full md:w-auto">
            <ActivityIcon class="w-4 h-4 mr-2" />
            {m.start_the_test()}
          </Button>
        {:else if testState === "testing"}
          <div class="space-y-4">
            <p class="text-muted-foreground">{m.testing()}</p>
            <div class="w-full bg-secondary rounded-full h-2.5">
              <div
                class="bg-primary h-2.5 rounded-full transition-all duration-300"
                style="width: {progress}%"
              ></div>
            </div>
            <Button
              onclick={stopTest}
              variant="destructive"
              class="w-full md:w-auto"
            >
              {m.stop_the_test()}
            </Button>
          </div>
        {:else}
          <p class="text-muted-foreground">{m.test_finished()}</p>
          <Button onclick={startTest} size="lg" class="w-full md:w-auto">
            <ActivityIcon class="w-4 h-4 mr-2" />
            {m.run_the_test_again()}
          </Button>
        {/if}
      </div>

      <!-- Real-time Charts -->
      {#if charts.some((chart) => chart.history.length > 0)}
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        {#each charts as chart (chart.title)}
          {#if chart.history.length > 0}
            <TimeSeriesChart
              title={chart.title}
              kind="area"
              height={160}
              format={chart.format}
              series={[{ name: chart.title, points: chart.history.map(({ timestamp, value }) => ({ at: timestamp, value })) }]}
              messages={CHART_MESSAGES}
            />
          {/if}
        {/each}
      </div>
      {/if}

      <!-- Results Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Download Speed -->
        <Card class="bg-card/50">
          <CardContent class="pt-6">
            <div class="flex flex-col items-center text-center space-y-2">
              <DownloadIcon class="w-8 h-8 text-primary" />
              <div class="text-3xl font-bold">
                {downloadSpeed}
              </div>
              <div class="text-sm text-muted-foreground">Mbps</div>
              <div class="text-xs font-medium">{m.download()}</div>
            </div>
          </CardContent>
        </Card>

        <!-- Upload Speed -->
        <Card class="bg-card/50">
          <CardContent class="pt-6">
            <div class="flex flex-col items-center text-center space-y-2">
              <UploadIcon class="w-8 h-8 text-primary" />
              <div class="text-3xl font-bold">
                {uploadSpeed}
              </div>
              <div class="text-sm text-muted-foreground">Mbps</div>
              <div class="text-xs font-medium">{m.speed_upload()}</div>
            </div>
          </CardContent>
        </Card>

        <!-- Latency -->
        <Card class="bg-card/50">
          <CardContent class="pt-6">
            <div class="flex flex-col items-center text-center space-y-2">
              <ActivityIcon class="w-8 h-8 text-primary" />
              <div class="text-3xl font-bold">
                {latency}
              </div>
              <div class="text-sm text-muted-foreground">ms</div>
              <div class="text-xs font-medium">{m.latency()}</div>
            </div>
          </CardContent>
        </Card>

        <!-- Jitter -->
        <Card class="bg-card/50">
          <CardContent class="pt-6">
            <div class="flex flex-col items-center text-center space-y-2">
              <WifiIcon class="w-8 h-8 text-primary" />
              <div class="text-3xl font-bold">
                {jitter}
              </div>
              <div class="text-sm text-muted-foreground">ms</div>
              <div class="text-xs font-medium">Jitter</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div class="mt-6 p-4 bg-muted rounded-lg">
        <p class="text-sm text-muted-foreground">
          <strong>Note:</strong>
          {#if customEndpoint.trim()}
            {m.uses_your_own_endpoint_for_the_speed()}
          {:else}
            {m.uses_the_self_hosted_server_to_measure()}
          {/if}
        </p>
      </div>
    </CardContent>
  </Card>

  <!-- Settings Card -->
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <SettingsIcon class="w-5 h-5" />
          {m.speed_test_settings()}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onclick={() => (showSettings = !showSettings)}
        >
          {showSettings ? m.hide() : m.show()}
        </Button>
      </CardTitle>
    </CardHeader>
    {#if showSettings}
      <CardContent class="space-y-4">
        <div class="space-y-2">
          <Label for="endpoint">{m.custom_endpoint_optional()}</Label>
          <div class="flex gap-2">
            <Input
              id="endpoint"
              type="url"
              bind:value={customEndpoint}
              placeholder="https://your-worker.workers.dev"
              class="flex-1"
            />
            {#if customEndpoint}
              <Button variant="outline" onclick={clearCustomEndpoint}>
                {m.reset()}
              </Button>
            {/if}
          </div>
          <p class="text-xs text-muted-foreground">
            {m.by_default_the_test_uses_the_self()}
          </p>
        </div>

        <!-- Cloudflare Worker Instructions -->
        <div class="space-y-2">
          <h4 class="text-sm font-semibold">
            {m.deploy_your_own_cloudflare_worker()}
          </h4>
          <div class="text-xs text-muted-foreground space-y-2">
            <p>
              {m.for_unlimited_tests_deploy_a_free_cloudflare()}
            </p>
            <ol class="list-decimal list-inside space-y-1 ml-2">
              <li>
                {m.create_an_account_on()} <a
                  href="https://dash.cloudflare.com"
                  target="_blank"
                  rel="noopener"
                  class="text-primary hover:underline">dash.cloudflare.com</a
                >
              </li>
              <li>{m.create_a_new_worker_with_this_code()}</li>
            </ol>
            <pre
              class="bg-muted-foreground/10 p-2 rounded text-[10px] overflow-x-auto"><code
                >{`export default {
  async fetch(request) {
    const url = new URL(request.url);

    // Download test
    if (url.pathname === '/__down') {
      const bytes = parseInt(url.searchParams.get('bytes') || '10000000');
      const data = new Uint8Array(bytes);
      crypto.getRandomValues(data);
      return new Response(data, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Type': 'application/octet-stream',
        },
      });
    }

    // Upload test
    if (url.pathname === '/__up' && request.method === 'POST') {
      await request.arrayBuffer();
      return new Response(null, {
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    }

    return new Response('Not found', { status: 404 });
  },
};`}</code
              ></pre>
            <ol class="list-decimal list-inside space-y-1 ml-2" start="3">
              <li>
                {m.deploy_the_worker_and_copy_its_url()}
              </li>
              <li>{m.paste_the_url_above_into_custom_endpoint()}</li>
            </ol>
          </div>
        </div>
      </CardContent>
    {/if}
  </Card>
</div>
