# DevOps ETE (MCA523-5) - Cats vs Dogs

Name: Jinisha | Register No: 2547122

| Question | Folder |
|----------|--------|
| 1.a Kubernetes Deployment, Service, scaling, rolling update | `Q1a-kubernetes/` |
| 1.b Job, CronJob, ConfigMap, Secret, Helm chart | `Q1b-jobs-config-helm/` |
| 2.a CI/CD pipeline (GitHub Actions) | `.github/workflows/q2a-cicd.yml`, `Q2a-cicd/` |
| 2.b Prometheus, Alertmanager, Grafana | `Q2b-monitoring/` |
| 3 Node.js + MongoDB with Git, GitHub Actions and Docker Compose | `Q3-node-mongo-compose/`, `.github/workflows/q3-node-ci.yml` |

Cats vs Dogs application source: `app/catsvsdogs/`
Command outputs and screenshots: `evidence/`

Docker Hub images:
- https://hub.docker.com/r/jinishar/catsvsdogs
- https://hub.docker.com/r/jinishar/node-mongo-app

## Running

```powershell
# Q1a
kubectl apply -f Q1a-kubernetes/deployment.yaml -f Q1a-kubernetes/service.yaml

# Q1b
kubectl apply -f Q1b-jobs-config-helm/configmap.yaml -f Q1b-jobs-config-helm/secret.yaml
kubectl apply -f Q1b-jobs-config-helm/deployment-with-config.yaml
kubectl apply -f Q1b-jobs-config-helm/job.yaml -f Q1b-jobs-config-helm/cronjob.yaml
helm install cvd-release Q1b-jobs-config-helm/helm/catsvsdogs -n catsvsdogs-helm --create-namespace

# Q3
docker compose -f Q3-node-mongo-compose/docker-compose.yml up -d
```

Setup for Q2b is described in `Q2b-monitoring/README.md`.
