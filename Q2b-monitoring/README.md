# Q2b - Monitoring with Prometheus, Alertmanager and Grafana

## Setup

```powershell
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install monitoring prometheus-community/kube-prometheus-stack -n monitoring --create-namespace -f Q2b-monitoring/kube-prometheus-values.yaml --wait
kubectl apply -f Q2b-monitoring/servicemonitor.yaml -f Q2b-monitoring/alert-rules.yaml -f Q2b-monitoring/alert-webhook-receiver.yaml
kubectl create configmap catsvsdogs-dashboard -n monitoring --from-file=Q2b-monitoring/grafana-dashboard.json
kubectl label configmap catsvsdogs-dashboard -n monitoring grafana_dashboard=1
```

| File | Purpose |
|------|---------|
| `kube-prometheus-values.yaml` | Helm values: Prometheus, Alertmanager routing (ops-team webhook), Grafana |
| `prometheus.yml` | Prometheus configuration exported from the cluster (scrape jobs incl. Cats vs Dogs) |
| `servicemonitor.yaml` | Scrapes the app's `/metrics` endpoint (prom-client exporter inside the app) |
| `alert-rules.yaml` | Alert rules: app down, replicas unavailable, CPU > 80% of limit, memory > 80% of limit |
| `alertmanager.yml` | Alertmanager configuration exported from the cluster |
| `alert-webhook-receiver.yaml` | Operations team notification endpoint (logs every notification) |
| `grafana-dashboard.json` | Dashboard: pods available, CPU, memory, request rate, pod availability, votes |
| `simulate/` | Normal traffic generator and the traffic-spike load test |
| `show-notifications.ps1` | Prints the notifications received by the ops-team receiver |

Exporters used: the application exposes its own metrics with **prom-client** (`http_requests_total`,
`catsvsdogs_votes_total`, Node.js process metrics); **kube-state-metrics** provides deployment/pod
state; **cAdvisor (kubelet)** provides container CPU and memory; **node-exporter** provides node metrics.

## Simulation and observed behaviour

**1. Traffic spike (resource issue).** A load test (`simulate/cpu-stress-job.yaml`, 80 concurrent
connections for 4 minutes) was started. Request rate on the dashboard rose from about 4 req/s to
roughly 2,500 req/s. CPU usage of every pod climbed to about 0.23 cores, which is over 90% of the
250m CPU limit, so the pods were being throttled. After one minute above 80%,
`CatsVsDogsHighCPU` went from *pending* to *firing* and Alertmanager sent the notification to the
ops-team receiver. Memory grew only slightly (about 20 MiB to 31 MiB per pod), so the memory alert
stayed inactive. When the load test ended, CPU dropped back to near zero and a *resolved*
notification was sent.

**2. Application failure (availability).** The deployment was scaled to 0 replicas to simulate an
outage. The service had no endpoints and requests to the app failed. Prometheus could no longer
scrape any pod, so `CatsVsDogsDown` (critical) fired after about 45 seconds and the ops team was
notified. The dashboard showed Available Pods = 0, App Targets UP = 0 and Firing Alerts = 1.
After scaling back to 4 replicas the pods became ready within a few seconds, the alert cleared
and a *resolved* notification was delivered.

**Conclusions.**
- The 250m CPU limit is too low for high traffic. Under load all four pods ran at their limit,
  so a HorizontalPodAutoscaler (or a higher limit) would help during peak periods.
- Memory usage is low and stable, so the 128Mi limit is adequate.
- Votes are held in memory per pod, so different pods show different counts. A shared database
  would be needed for consistent results (this is addressed with MongoDB in Q3).
- The `CatsVsDogsDown` alert at 08:50 in the notification history happened while monitoring was
  first being set up (before Prometheus loaded the new scrape job), and it resolved on its own.
