# Deploy ShortLink on AWS (EKS + GitHub Actions)

This guide deploys the URL shortener to **Amazon EKS** with images in **ECR**, Postgres on **RDS**, Redis on **ElastiCache**, and traffic via **ALB Ingress Controller**.

## Architecture

| Component | AWS service |
|-----------|-------------|
| API + redirects (`short.example.com`) | EKS Deployment + ALB |
| Web UI (`app.example.com`) | EKS Deployment + ALB |
| Click analytics worker | EKS Deployment |
| PostgreSQL | RDS |
| Redis / BullMQ | ElastiCache |
| Images | ECR (3 repos: api, worker, web) |
| CI/CD | GitHub Actions |

## 1. AWS prerequisites

1. **EKS cluster** (1.29+) with managed node group
2. **AWS Load Balancer Controller** installed on the cluster
3. **RDS PostgreSQL 16** (database `url_shortener`)
4. **ElastiCache Redis 7** (same VPC as EKS)
5. **Three ECR repositories**: `url-shortener-api`, `url-shortener-worker`, `url-shortener-web`
6. **ACM certificate** for `app.example.com` and `short.example.com`
7. Route53 (or DNS) **CNAME** records pointing to the ALB

## 2. GitHub OIDC (no long-lived AWS keys)

```bash
# Create OIDC provider (once per account)
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com \
  --thumbprint-list 6938fd4d98bab03faadb97b34396831e3780aea1

# Create role from deploy/aws/github-oidc-trust-policy.json (edit ACCOUNT_ID + repo)
# Attach ECR + EKS read policy from deploy/aws/deploy-role-policy.json
# Attach AWS managed policy AmazonEKSClusterPolicy is NOT enough — add kubectl access via EKS access entry:

aws eks create-access-entry \
  --cluster-name YOUR_CLUSTER \
  --principal-arn arn:aws:iam::ACCOUNT:role/github-deploy-role \
  --type STANDARD

aws eks associate-access-policy \
  --cluster-name YOUR_CLUSTER \
  --principal-arn arn:aws:iam::ACCOUNT:role/github-deploy-role \
  --policy-arn arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy \
  --access-scope type=cluster
```

## 3. Kubernetes secrets (one-time)

```bash
kubectl apply -f deploy/k8s/base/namespace.yaml

kubectl create secret generic url-shortener-secrets \
  --namespace url-shortener \
  --from-literal=DATABASE_URL='postgresql://user:pass@your-rds.amazonaws.com:5432/url_shortener' \
  --from-literal=JWT_SECRET='generate-a-long-random-string'
```

## 4. Configure production overlay

Edit `deploy/k8s/overlays/production/`:

- `patch-configmap.yaml` — `FRONTEND_URL`, `APP_BASE_URL`, `REDIS_HOST` (ElastiCache endpoint)
- `patch-ingress.yaml` — real hostnames + ACM certificate ARN

## 5. GitHub repository configuration

### Secrets

| Secret | Description |
|--------|-------------|
| `AWS_DEPLOY_ROLE_ARN` | IAM role ARN for OIDC (`arn:aws:iam::...:role/github-deploy-role`) |

### Variables (Settings → Secrets and variables → Actions → Variables)

| Variable | Example |
|----------|---------|
| `AWS_REGION` | `us-east-1` |
| `EKS_CLUSTER_NAME` | `url-shortener-prod` |
| `ECR_API_REPOSITORY` | `url-shortener-api` |
| `ECR_WORKER_REPOSITORY` | `url-shortener-worker` |
| `ECR_WEB_REPOSITORY` | `url-shortener-web` |
| `NEXT_PUBLIC_API_URL` | `https://short.example.com/api` |
| `NEXT_PUBLIC_APP_BASE_URL` | `https://short.example.com` |

### Environment

Create a **production** environment in GitHub and optionally require approval before deploy.

## 6. Deploy

Push to `main` or run **Deploy to EKS** workflow manually.

The pipeline will:

1. Build & push 3 images to ECR
2. Run `prisma migrate deploy` as a Kubernetes Job
3. Apply Kustomize overlay to EKS
4. Wait for rollouts

## 7. Local Docker test

```bash
docker compose up -d   # postgres + redis

docker build -f api/Dockerfile -t url-shortener-api ./api
docker run --rm -p 4000:4000 \
  -e DATABASE_URL=postgresql://local_dev:local_dev@host.docker.internal:5432/url_shortener \
  -e JWT_SECRET=dev \
  -e REDIS_HOST=host.docker.internal \
  url-shortener-api
```

## Files reference

```
url-shortener/
├── api/Dockerfile              # API image
├── api/Dockerfile.worker       # BullMQ worker
├── web/Dockerfile              # Next.js (build-time public URLs)
├── deploy/k8s/base/            # Kustomize base manifests
├── deploy/k8s/overlays/production/
├── .github/workflows/ci.yml    # PR / main CI
└── .github/workflows/deploy.yml
```
