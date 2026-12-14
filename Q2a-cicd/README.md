# Q2a - CI/CD pipeline (GitHub Actions)

Pipeline file: [`.github/workflows/q2a-cicd.yml`](../.github/workflows/q2a-cicd.yml)

| Stage | Runs on | What it does |
|-------|---------|--------------|
| Trigger | - | Every push to `main` that changes `app/catsvsdogs/**` (or the workflow), plus manual run |
| Build | ubuntu-latest | `npm ci`, builds the Docker image `jinishar/catsvsdogs:1.0.<run number>` |
| Test | ubuntu-latest | `npm test` (API tests) and a smoke test of the built container (`/health` returns the new version) |
| Publish | ubuntu-latest | Logs in to Docker Hub with repository secrets and pushes `1.0.<run number>` and `latest` |
| Deploy | self-hosted (Windows PC running Minikube) | `kubectl set image` on `deployment/catsvsdogs`, waits for the rolling update and prints the pods |

Each stage only runs if the previous one succeeded (`needs:`).

Required repository secrets: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`.

The deploy job uses a self-hosted runner because the Kubernetes cluster (Minikube) runs locally and
cannot be reached from GitHub's hosted runners.
